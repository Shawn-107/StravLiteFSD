// The SIMULATED SOS. It only creates in-app notifications for demo users.
// No SMS, email or phone call is ever made.
import Group from '../models/Group.js';
import Alert from '../models/Alert.js';

// The other members of the user's group, if the group really contains them.
export async function findGroupRecipients(user) {
  if (!user.groupId) return [];
  const group = await Group.findById(user.groupId).lean();
  if (!group?.memberIds.some((id) => id.equals(user._id))) return [];
  return group.memberIds.filter((id) => !id.equals(user._id));
}

// "upsert" with $setOnInsert creates a missing alert and never a second one.
export async function sendSimulatedAlerts(incident, senderName) {
  const [longitude, latitude] = incident.location.coordinates;

  for (const recipientId of incident.groupRecipientIds) {
    await Alert.updateOne(
      { recipientId, incidentId: incident._id, type: 'emergency' },
      {
        $setOnInsert: {
          routeIds: incident.routeId ? [incident.routeId] : [],
          title: `SIMULATED SOS from ${senderName}`,
          message:
            `Demo only: no real message was sent and no emergency service was contacted. ` +
            `${senderName} did not respond to a simulated crash. ` +
            `Sample location: latitude ${latitude}, longitude ${longitude}.`,
        },
      },
      { upsert: true }
    );
  }
}
