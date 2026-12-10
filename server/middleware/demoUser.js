// Identifies the selected demo user from the X-Demo-User-Id header.
// This is for the academic demo only. It is NOT real authentication.
import User from '../models/User.js';
import HttpError from '../utils/HttpError.js';
import { isObjectId } from '../utils/validation.js';

export default async function requireDemoUser(req, res, next) {
  const id = req.get('X-Demo-User-Id');
  const user = isObjectId(id) ? await User.findById(id) : null;

  if (!user) throw new HttpError(401, 'Select a valid demo user');

  req.user = user;
  next();
}
