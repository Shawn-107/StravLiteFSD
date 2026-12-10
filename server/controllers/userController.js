// Demo users, the active profile, saved routes and emergency contacts.
import User from '../models/User.js';
import Route from '../models/Route.js';
import Report from '../models/Report.js';
import HttpError from '../utils/HttpError.js';
import { isObjectId, validateContact } from '../utils/validation.js';
import { timeOfDay } from '../utils/query.js';
import { addHazardsAndRisk } from '../services/routeData.js';

const CONTACT_FIELDS = ['name', 'relationship', 'phone', 'email'];

// GET /api/users - the demo users for the user switcher.
// Only public details: no emergency contacts.
export async function listUsers(req, res) {
  const users = await User.find({}, 'name avatar preferredActivity').sort({ name: 1 });
  res.json({ success: true, data: users });
}

// GET /api/users/me?time=
export async function getMe(req, res) {
  const time = timeOfDay(req.query);
  const { user } = req;
  const routes = await Route.find({ _id: { $in: user.savedRoutes } })
    .sort({ name: 1 })
    .lean();

  const savedRoutes = (await addHazardsAndRisk(routes, time)).map(({ hazards, ...route }) => {
    // Hazards are newest first.
    const latest = hazards.find(
      (hazard) => hazard.affectsRisk && !['resolved', 'outdated'].includes(hazard.status)
    );
    return {
      ...route,
      latestHazard: latest
        ? { hazardType: latest.hazardType, status: latest.status, createdAt: latest.createdAt }
        : null,
    };
  });

  res.json({
    success: true,
    data: {
      _id: user._id,
      name: user.name,
      avatar: user.avatar,
      preferredActivity: user.preferredActivity,
      groupId: user.groupId,
      savedRoutes,
      emergencyContacts: user.emergencyContacts,
      counts: {
        savedRoutes: savedRoutes.length,
        reports: await Report.countDocuments({ createdBy: user._id }),
      },
    },
  });
}

// PUT and DELETE /api/users/me/saved-routes/:routeId
async function changeSavedRoute(req, res, change) {
  const { routeId } = req.params;
  if (!isObjectId(routeId)) throw new HttpError(400, 'Invalid route ID');
  if (!(await Route.exists({ _id: routeId }))) throw new HttpError(404, 'Route not found');

  const user = await User.findByIdAndUpdate(
    req.user._id,
    { [change]: { savedRoutes: routeId } },
    { returnDocument: 'after' }
  );
  res.json({ success: true, data: { savedRouteIds: user.savedRoutes } });
}

// $addToSet adds only if missing; $pull removes.
export const saveRoute = (req, res) => changeSavedRoute(req, res, '$addToSet');
export const unsaveRoute = (req, res) => changeSavedRoute(req, res, '$pull');

function checkContact(input) {
  const { values, fields } = validateContact(input);
  if (Object.keys(fields).length > 0) {
    throw new HttpError(400, 'Please check the highlighted fields', fields);
  }
  return values;
}

function findContact(req) {
  if (!isObjectId(req.params.id)) throw new HttpError(400, 'Invalid contact ID');
  // Only searches the current user's own contacts.
  const contact = req.user.emergencyContacts.id(req.params.id);
  if (!contact) throw new HttpError(404, 'Contact not found');
  return contact;
}

const sendContacts = (res, user, status = 200) =>
  res.status(status).json({ success: true, data: user.emergencyContacts });

// POST /api/users/me/contacts
export async function addContact(req, res) {
  req.user.emergencyContacts.push(checkContact(req.body ?? {}));
  await req.user.save();
  sendContacts(res, req.user, 201);
}

// PATCH /api/users/me/contacts/:id
export async function updateContact(req, res) {
  const contact = findContact(req);
  const merged = Object.fromEntries(
    CONTACT_FIELDS.map((name) => [
      name,
      req.body?.[name] !== undefined ? req.body[name] : contact[name],
    ])
  );

  contact.set(checkContact(merged));
  await req.user.save();
  sendContacts(res, req.user);
}

// DELETE /api/users/me/contacts/:id
export async function deleteContact(req, res) {
  findContact(req).deleteOne();
  await req.user.save();
  sendContacts(res, req.user);
}
