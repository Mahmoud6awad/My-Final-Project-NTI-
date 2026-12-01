import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import Manager from '../models/Manager.js';

function issueManagerToken(manager) {
  return jwt.sign(
    { sub: manager.id, tokenVersion: manager.tokenVersion ?? 0 },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '8h' }
  );
}

export async function login(req, res) {
  const { email, password } = req.body ?? {};
  if (typeof email !== 'string' || typeof password !== 'string' || !email.trim() || !password) {
    return res.status(400).json({ message: 'Enter a valid email address and password.' });
  }
  const manager = await Manager.findOne({ email: email.trim().toLowerCase() }).select('+passwordHash');
  if (!manager || !(await bcrypt.compare(password, manager.passwordHash))) {
    return res.status(401).json({ message: 'Invalid email or password.' });
  }
  const token = issueManagerToken(manager);
  res.json({ token, manager: { id: manager.id, email: manager.email } });
}

export function me(req, res) {
  res.json({ manager: { id: req.manager.id, email: req.manager.email } });
}

export async function changePassword(req, res) {
  const { currentPassword, newPassword, confirmPassword } = req.body ?? {};
  if (typeof currentPassword !== 'string' || !currentPassword) {
    return res.status(400).json({ message: 'Current password is required.' });
  }
  if (typeof newPassword !== 'string' || newPassword.length < 8 || newPassword.length > 128) {
    return res.status(400).json({ message: 'New password must be between 8 and 128 characters.' });
  }
  if (confirmPassword !== undefined && newPassword !== confirmPassword) {
    return res.status(400).json({ message: 'New password and confirmation do not match.' });
  }
  if (currentPassword === newPassword) {
    return res.status(400).json({ message: 'New password must be different from your current password.' });
  }

  const manager = await Manager.findById(req.manager._id).select('+passwordHash');
  if (!manager || !(await bcrypt.compare(currentPassword, manager.passwordHash))) {
    return res.status(401).json({ message: 'Current password is incorrect.' });
  }

  const passwordHash = await bcrypt.hash(newPassword, 12);
  const updated = await Manager.findByIdAndUpdate(
    manager._id,
    { $set: { passwordHash }, $inc: { tokenVersion: 1 } },
    { new: true }
  );
  const token = issueManagerToken(updated);
  res.json({
    message: 'Password updated successfully.',
    token,
    manager: { id: updated.id, email: updated.email }
  });
}
