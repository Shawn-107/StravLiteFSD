// The simulated crash: start a countdown, then cancel it or let it "send".
import Incident from '../models/Incident.js';
import Route from '../models/Route.js';
import User from '../models/User.js';
import HttpError from '../utils/HttpError.js';
import { isObjectId, isValidCoordinates } from '../utils/validation.js';
import { findGroupRecipients, sendSimulatedAlerts } from '../services/sos.js';
import { COUNTDOWN_SECONDS, CANCEL_GRACE_SECONDS } from '../config/safety.js';

// Used when there is no route: a point in Cubbon Park.
const SAMPLE_LOCATION = [77.5929, 12.9763];

// What the browser receives.
async function describe(incident) {
  const members = await User.find({ _id: { $in: incident.groupRecipientIds } }, 'name')
    .sort({ name: 1 })
    .lean();

  return {
    _id: incident._id,
    userId: incident.userId,
    routeId: incident.routeId ?? null,
    location: incident.location,
    status: incident.status,
    triggeredAt: incident.triggeredAt,
    countdownEndsAt: incident.countdownEndsAt,
    remainingMs: Math.max(0, incident.countdownEndsAt - Date.now()),
    cancelledAt: incident.cancelledAt ?? null,
    simulatedSentAt: incident.simulatedSentAt ?? null,
    contactRecipients: incident.contactRecipients,
    groupRecipients: members,
    isSimulated: incident.isSimulated,
  };
}

const send = async (res, incident, status = 200) =>
  res.status(status).json({ success: true, data: await describe(incident) });

async function findOwnIncident(req) {
  if (!isObjectId(req.params.id)) throw new HttpError(400, 'Invalid incident ID');

  const incident = await Incident.findById(req.params.id);
  if (!incident) throw new HttpError(404, 'Incident not found');
  if (!incident.userId.equals(req.user._id)) {
    throw new HttpError(403, 'This incident is not yours');
  }
  return incident;
}

// POST /api/incidents
export async function createIncident(req, res) {
  const { routeId, location } = req.body ?? {};

  let route = null;
  if (routeId) {
    if (!isObjectId(routeId)) throw new HttpError(400, 'Invalid route ID');
    route = await Route.findById(routeId).lean();
    if (!route) throw new HttpError(404, 'Route not found');
  }
  if (location && !(location.type === 'Point' && isValidCoordinates(location.coordinates))) {
    throw new HttpError(400, 'Please check the highlighted fields', {
      location: 'Choose a valid location (longitude, latitude)',
    });
  }

  // A second press while a countdown is running keeps the first one.
  const now = new Date();
  const running = await Incident.findOne({
    userId: req.user._id,
    status: 'pending',
    countdownEndsAt: { $gt: now },
  });
  if (running) return send(res, running);

  const coordinates =
    location?.coordinates ?? route?.geometry.coordinates[0] ?? SAMPLE_LOCATION;
  const incident = await Incident.create({
    userId: req.user._id,
    routeId: route?._id,
    location: { type: 'Point', coordinates },
    triggeredAt: now,
    countdownEndsAt: new Date(now.getTime() + COUNTDOWN_SECONDS * 1000),
  });

  return send(res, incident, 201);
}

// GET /api/incidents/:id
export async function getIncident(req, res) {
  await send(res, await findOwnIncident(req));
}

// PATCH /api/incidents/:id  { status: 'cancelled' | 'sos_sent' }
export async function updateIncident(req, res) {
  const incident = await findOwnIncident(req);
  const status = req.body?.status;
  if (status !== 'cancelled' && status !== 'sos_sent') {
    throw new HttpError(400, 'Status must be "cancelled" or "sos_sent"');
  }

  const now = new Date();
  // When each change is allowed, and what it records.
  const rule =
    status === 'cancelled'
      ? {
          deadline: { $gte: new Date(now.getTime() - CANCEL_GRACE_SECONDS * 1000) },
          values: { cancelledAt: now },
          tooSoonOrLate: 'The countdown has ended, so it can no longer be cancelled',
        }
      : {
          deadline: { $lte: now },
          values: {
            simulatedSentAt: now,
            // A copy, so later contact changes do not rewrite history.
            contactRecipients: req.user.emergencyContacts.map(
              ({ name, relationship, phone, email }) => ({ name, relationship, phone, email })
            ),
            groupRecipientIds: await findGroupRecipients(req.user),
          },
          tooSoonOrLate: 'The countdown has not ended yet',
        };

  // One database step that only matches a pending incident, so a cancel and
  // a send arriving together can never both succeed.
  let updated = await Incident.findOneAndUpdate(
    { _id: incident._id, status: 'pending', countdownEndsAt: rule.deadline },
    { status, ...rule.values },
    { returnDocument: 'after' }
  );

  if (!updated) {
    updated = await Incident.findById(incident._id);
    if (updated.status === 'pending') throw new HttpError(409, rule.tooSoonOrLate);
    if (updated.status !== status) {
      throw new HttpError(409, `This incident is already ${updated.status.replace('_', ' ')}`);
    }
    // Otherwise it is a repeat of the same request: answer as before.
  }

  // Safe to repeat: it only fills in alerts that are missing.
  if (updated.status === 'sos_sent') await sendSimulatedAlerts(updated, req.user.name);

  await send(res, updated);
}
