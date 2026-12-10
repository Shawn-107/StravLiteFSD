// In-app notifications for people who saved a route near a hazard.
import User from '../models/User.js';
import Alert from '../models/Alert.js';
import { HAZARD_TYPES } from '../config/hazards.js';

// Gives each affected person exactly one alert for this report, and removes
// alerts from people whose saved routes are no longer near it.
export async function syncHazardAlerts(report, nearbyRoutes) {
  const users = await User.find(
    {
      savedRoutes: { $in: nearbyRoutes.map((route) => route._id) },
      _id: { $ne: report.createdBy }, // never notify the reporter
    },
    'savedRoutes'
  );

  await Alert.deleteMany({
    reportId: report._id,
    type: 'hazard',
    recipientId: { $nin: users.map((user) => user._id) },
  });

  for (const user of users) {
    const mine = nearbyRoutes.filter((route) =>
      user.savedRoutes.some((id) => id.equals(route._id))
    );
    // "upsert" updates the existing alert or creates it, never a second one.
    await Alert.updateOne(
      { recipientId: user._id, reportId: report._id, type: 'hazard' },
      {
        $set: {
          routeIds: mine.map((route) => route._id),
          title: `New hazard near ${mine.map((route) => route.name).join(', ')}`,
          message: `${HAZARD_TYPES[report.hazardType].label} reported near a route you saved.`,
        },
      },
      { upsert: true }
    );
  }
}
