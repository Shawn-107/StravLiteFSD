// A simple demo safety group. Each user belongs to at most one.
import Group from '../models/Group.js';
import User from '../models/User.js';
import HttpError from '../utils/HttpError.js';
import { isObjectId } from '../utils/validation.js';

async function sendGroup(res, group, status = 200) {
  const members = await User.find({ _id: { $in: group.memberIds } }, 'name avatar')
    .sort({ name: 1 })
    .lean();

  res.status(status).json({
    success: true,
    data: { _id: group._id, name: group.name, createdBy: group.createdBy, members },
  });
}

async function findGroup(id) {
  if (!isObjectId(id)) throw new HttpError(400, 'Invalid group ID');
  const group = await Group.findById(id);
  if (!group) throw new HttpError(404, 'Group not found');
  return group;
}

// Checks the name and member IDs. An edit checks only what was sent.
function validateGroup({ name, memberIds }, { isNew }) {
  const values = {};
  const fields = {};

  if (isNew || name !== undefined) {
    const text = typeof name === 'string' ? name.trim() : '';
    if (text && text.length <= 60) values.name = text;
    else fields.name = 'Enter a group name of up to 60 characters';
  }
  if (isNew || memberIds !== undefined) {
    const ids = memberIds ?? [];
    if (Array.isArray(ids) && ids.every(isObjectId)) values.memberIds = ids;
    else fields.memberIds = 'Choose members from the demo users';
  }

  if (Object.keys(fields).length > 0) {
    throw new HttpError(400, 'Please check the highlighted fields', fields);
  }
  return values;
}

// The creator plus the chosen users, each once. Nobody may be in another group.
async function checkMembers(creatorId, chosenIds, groupId) {
  const ids = [...new Set([String(creatorId), ...chosenIds.map((id) => id.toLowerCase())])];
  const users = await User.find({ _id: { $in: ids } }, 'name groupId');

  if (users.length !== ids.length) {
    throw new HttpError(400, 'Please check the highlighted fields', {
      memberIds: 'Choose members from the demo users',
    });
  }
  const taken = users.find((user) => user.groupId && String(user.groupId) !== String(groupId));
  if (taken) throw new HttpError(409, `${taken.name} already belongs to a group`);

  return ids;
}

// GET /api/groups/:id
export async function getGroup(req, res) {
  const group = await findGroup(req.params.id);
  if (!group.memberIds.some((id) => id.equals(req.user._id))) {
    throw new HttpError(403, 'Only members can see this group');
  }
  await sendGroup(res, group);
}

// POST /api/groups
export async function createGroup(req, res) {
  const { name, memberIds } = validateGroup(req.body ?? {}, { isNew: true });
  const ids = await checkMembers(req.user._id, memberIds);

  const group = await Group.create({ name, createdBy: req.user._id, memberIds: ids });
  await User.updateMany({ _id: { $in: ids } }, { groupId: group._id });

  await sendGroup(res, group, 201);
}

// PATCH /api/groups/:id
export async function updateGroup(req, res) {
  const group = await findGroup(req.params.id);
  if (!group.createdBy.equals(req.user._id)) {
    throw new HttpError(403, 'Only the person who created the group can change it');
  }

  const values = validateGroup(req.body ?? {}, { isNew: false });
  if (Object.keys(values).length === 0) throw new HttpError(400, 'Nothing to update');

  let ids;
  if (values.memberIds) {
    ids = await checkMembers(group.createdBy, values.memberIds, group._id);
    values.memberIds = ids;
  }
  group.set(values);
  await group.save();

  if (ids) {
    // People who were removed no longer have this group.
    await User.updateMany({ groupId: group._id, _id: { $nin: ids } }, { groupId: null });
    await User.updateMany({ _id: { $in: ids } }, { groupId: group._id });
  }

  await sendGroup(res, group);
}
