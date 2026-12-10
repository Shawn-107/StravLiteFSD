// The current demo user's notifications.
import Alert from '../models/Alert.js';
import HttpError from '../utils/HttpError.js';
import { isObjectId } from '../utils/validation.js';

async function findOwnAlert(req) {
  if (!isObjectId(req.params.id)) throw new HttpError(400, 'Invalid notification ID');

  const alert = await Alert.findById(req.params.id);
  if (!alert) throw new HttpError(404, 'Notification not found');
  if (!alert.recipientId.equals(req.user._id)) {
    throw new HttpError(403, 'This notification is not yours');
  }
  return alert;
}

// GET /api/alerts
export async function listAlerts(req, res) {
  const alerts = await Alert.find({ recipientId: req.user._id })
    .sort({ createdAt: -1, _id: -1 })
    .populate('routeIds', 'name');

  res.json({ success: true, data: alerts });
}

// PATCH /api/alerts/:id
export async function updateAlert(req, res) {
  const alert = await findOwnAlert(req);
  if (typeof req.body?.isRead !== 'boolean') {
    throw new HttpError(400, 'isRead must be true or false');
  }

  alert.isRead = req.body.isRead;
  await alert.save();
  res.json({ success: true, data: alert });
}

// DELETE /api/alerts/:id
export async function deleteAlert(req, res) {
  const alert = await findOwnAlert(req);
  await alert.deleteOne();
  res.json({ success: true, data: { _id: alert._id } });
}
