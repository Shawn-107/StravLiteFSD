// Works out a report's status from its checks. No database code here,
// so these functions are easy to test.
import { HAZARD_TYPES } from '../config/hazards.js';

export function validityMs(hazardType) {
  return HAZARD_TYPES[hazardType].validityHours * 3600000;
}

// IDs can arrive as an ObjectId, a string or a filled-in user object.
const idOf = (value) => String(value?._id ?? value);

// The newest still-valid check from each user, never counting the author.
export function latestChecksPerUser(report, checks) {
  const latest = new Map();

  for (const check of checks) {
    const userId = idOf(check.userId);
    if (check.invalidated || userId === idOf(report.createdBy)) continue;

    const previous = latest.get(userId);
    if (!previous || check.createdAt > previous.createdAt) latest.set(userId, check);
  }

  return [...latest.values()];
}

// Order matters: resolved, outdated, disputed, active, unverified.
export function getReportStatus(report, checks, now = new Date()) {
  const counted = latestChecksPerUser(report, checks);

  // Resolved: two users said "cleared" after the latest "still there".
  const lastStillThere = Math.max(
    0,
    ...counted.filter((c) => c.checkType === 'still_there').map((c) => c.createdAt.getTime())
  );
  const clearedSince = counted.filter(
    (c) => c.checkType === 'cleared' && c.createdAt.getTime() > lastStillThere
  );
  if (clearedSince.length >= 2) return 'resolved';

  const limit = validityMs(report.hazardType);
  if (now - report.validityStartedAt > limit) return 'outdated';

  // Expired checks no longer count towards disputed or active.
  const recent = counted.filter((c) => now - c.createdAt <= limit);
  const stillThere = recent.some((c) => c.checkType === 'still_there');
  const cleared = recent.some((c) => c.checkType === 'cleared');

  if (stillThere && cleared) return 'disputed';
  if (stillThere) return 'active';
  return 'unverified';
}

// True when a user is only repeating themselves: same answer, still recent,
// and nobody else has said anything since.
export function isRepeatCheck(report, checks, userId, checkType, now = new Date()) {
  const counted = latestChecksPerUser(report, checks);
  const mine = counted.find((c) => idOf(c.userId) === String(userId));

  if (!mine || mine.checkType !== checkType) return false;
  if (now - mine.createdAt > validityMs(report.hazardType)) return false;
  return !counted.some((c) => c !== mine && c.createdAt > mine.createdAt);
}
