// Create, Read, Update and Delete for hazard reports, plus verification checks.
import Report from '../models/Report.js';
import Route from '../models/Route.js';
import Check from '../models/Check.js';
import Alert from '../models/Alert.js';
import HttpError from '../utils/HttpError.js';
import { isObjectId, validateReport } from '../utils/validation.js';
import { loadReports, findNearbyRoutes } from '../services/routeData.js';
import { isRepeatCheck } from '../services/hazardStatus.js';
import { syncHazardAlerts } from '../services/alerts.js';
import { isNearRoute } from '../services/proximity.js';

function assertNoErrors(fields) {
  if (Object.keys(fields).length > 0) {
    throw new HttpError(400, 'Please check the highlighted fields', fields);
  }
}

async function findReport(id) {
  if (!isObjectId(id)) throw new HttpError(400, 'Invalid report ID');

  const report = await Report.findById(id);
  if (!report) throw new HttpError(404, 'Report not found');
  return report;
}

// Loads a report and makes sure the current demo user wrote it.
async function findOwnReport(req) {
  const report = await findReport(req.params.id);

  if (!report.createdBy.equals(req.user._id)) {
    throw new HttpError(403, 'You can only change your own reports');
  }
  return report;
}

// GET /api/reports?userId=&reportId=&routeId=
export async function listReports(req, res) {
  const filter = {};

  for (const [parameter, field] of [['reportId', '_id'], ['userId', 'createdBy']]) {
    const value = req.query[parameter];
    if (value === undefined) continue;
    if (!isObjectId(value)) throw new HttpError(400, `Invalid ${parameter}`);
    filter[field] = value;
  }

  let reports = await loadReports(filter);

  const { routeId } = req.query;
  if (routeId !== undefined) {
    if (!isObjectId(routeId)) throw new HttpError(400, 'Invalid routeId');
    const route = await Route.findById(routeId).lean();
    if (!route) throw new HttpError(404, 'Route not found');
    reports = reports.filter((report) =>
      isNearRoute(report.location.coordinates, route.geometry.coordinates)
    );
  }

  res.json({ success: true, data: reports });
}

// The saved report with its status and the routes it is near.
async function describeSaved(report) {
  const [described] = await loadReports({ _id: report._id });
  const affectedRoutes = await findNearbyRoutes(described.location.coordinates);
  return { ...described, affectedRoutes };
}

// A failed notification must not lose a report that is already saved.
async function notify(report, nearbyRoutes) {
  try {
    await syncHazardAlerts(report, nearbyRoutes);
  } catch (error) {
    console.error('Could not create notifications:', error);
  }
}

// POST /api/reports
export async function createReport(req, res) {
  const { values, fields } = validateReport(req.body ?? {}, { isNew: true });
  assertNoErrors(fields);

  const report = await Report.create({ ...values, createdBy: req.user._id });

  const saved = await describeSaved(report);
  await notify(report, saved.affectedRoutes);

  res.status(201).json({ success: true, data: saved });
}

// PATCH /api/reports/:id
export async function updateReport(req, res) {
  const report = await findOwnReport(req);
  const { values, fields } = validateReport(req.body ?? {}, { isNew: false });
  assertNoErrors(fields);

  if (Object.keys(values).length === 0) throw new HttpError(400, 'Nothing to update');

  const typeChanged = values.hazardType !== undefined && values.hazardType !== report.hazardType;
  const locationChanged =
    values.location !== undefined &&
    values.location.coordinates.some((number, i) => number !== report.location.coordinates[i]);

  report.set(values);

  // A different hazard or place is effectively a new observation:
  // the validity period restarts and old checks stop counting.
  if (typeChanged || locationChanged) {
    report.validityStartedAt = new Date();
    await report.save();
    await Check.updateMany({ reportId: report._id }, { invalidated: true });
  } else {
    await report.save();
  }

  const saved = await describeSaved(report);
  if (typeChanged || locationChanged) await notify(report, saved.affectedRoutes);

  res.json({ success: true, data: saved });
}

// DELETE /api/reports/:id
export async function deleteReport(req, res) {
  const report = await findOwnReport(req);

  // Remove what depends on the report first, then the report itself.
  await Check.deleteMany({ reportId: report._id });
  await Alert.deleteMany({ reportId: report._id });
  await report.deleteOne();

  res.json({ success: true, data: { _id: report._id } });
}

// POST /api/reports/:id/checks  - "Still there" or "Cleared"
export async function addReportCheck(req, res) {
  const report = await findReport(req.params.id);
  const checkType = req.body?.checkType;

  if (report.createdBy.equals(req.user._id)) {
    throw new HttpError(403, 'You cannot verify your own report');
  }
  if (checkType !== 'still_there' && checkType !== 'cleared') {
    throw new HttpError(400, 'Choose "still_there" or "cleared"');
  }

  const checks = await Check.find({ reportId: report._id, invalidated: false }).lean();
  if (isRepeatCheck(report, checks, req.user._id, checkType)) {
    throw new HttpError(409, 'You have already sent this answer');
  }

  const check = await Check.create({ userId: req.user._id, reportId: report._id, checkType });

  // Only "still there" restarts the validity period.
  if (checkType === 'still_there') {
    report.validityStartedAt = check.createdAt;
    await report.save();
  }

  res.status(201).json({ success: true, data: await describeSaved(report) });
}
