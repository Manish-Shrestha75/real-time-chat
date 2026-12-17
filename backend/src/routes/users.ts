import bcrypt from 'bcryptjs';
import { Response, Router } from 'express';
import mongoose from 'mongoose';
import { authorize, AuthRequest, protect } from '../middleware/auth';
import { User, UserRole } from '../models/User';
import { emitStats } from '../socket';

const router = Router();

// All user CRUD routes require authentication
router.use(protect);

router.param('id', (_req, res, next, id: string) => {
  if (!mongoose.isValidObjectId(id)) {
    res.status(400).json({ message: 'Invalid user ID' });
    return;
  }
  next();
});

// READ all users
router.get('/', async (_req: AuthRequest, res: Response): Promise<void> => {
  const users = await User.find().select('-password').sort({ createdAt: -1 });
  res.json(users);
});

// READ single user
router.get('/:id', async (req: AuthRequest, res: Response): Promise<void> => {
  const user = await User.findById(req.params.id).select('-password');
  if (!user) {
    res.status(404).json({ message: 'User not found' });
    return;
  }
  res.json(user);
});

// CREATE user (admin only)
router.post('/', authorize('admin'), async (req: AuthRequest, res: Response): Promise<void> => {
  const { name, email, password, role } = req.body as {
    name?: string;
    email?: string;
    password?: string;
    role?: UserRole;
  };

  if (!name || !email || !password) {
    res.status(400).json({ message: 'Name, email, and password are required' });
    return;
  }

  if (password.length < 6) {
    res.status(400).json({ message: 'Password must be at least 6 characters' });
    return;
  }

  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    res.status(409).json({ message: 'Email already exists' });
    return;
  }

  const hashedPassword = await bcrypt.hash(password, 10);
  const user = await User.create({
    name: name.trim(),
    email: email.toLowerCase().trim(),
    password: hashedPassword,
    role: role === 'admin' ? 'admin' : 'user',
  });

  await emitStats();
  res.status(201).json({
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
  });
});

// UPDATE user (self or admin)
router.put('/:id', async (req: AuthRequest, res: Response): Promise<void> => {
  const isSelf = req.user?.id === req.params.id;
  const isAdmin = req.user?.role === 'admin';

  if (!isSelf && !isAdmin) {
    res.status(403).json({ message: 'Forbidden: you can only update your own account' });
    return;
  }

  const { name, email, password, role } = req.body as {
    name?: string;
    email?: string;
    password?: string;
    role?: UserRole;
  };

  const updates: Partial<{ name: string; email: string; password: string; role: UserRole }> = {};
  if (name) updates.name = name.trim();
  if (email) updates.email = email.toLowerCase().trim();
  if (password) {
    if (password.length < 6) {
      res.status(400).json({ message: 'Password must be at least 6 characters' });
      return;
    }
    updates.password = await bcrypt.hash(password, 10);
  }
  if (role && isAdmin) updates.role = role;

  const updated = await User.findByIdAndUpdate(req.params.id, updates, {
    new: true,
    runValidators: true,
  }).select('-password');

  if (!updated) {
    res.status(404).json({ message: 'User not found' });
    return;
  }

  res.json(updated);
});

// DELETE user (self or admin)
router.delete('/:id', async (req: AuthRequest, res: Response): Promise<void> => {
  const isSelf = req.user?.id === req.params.id;
  const isAdmin = req.user?.role === 'admin';

  if (!isSelf && !isAdmin) {
    res.status(403).json({ message: 'Forbidden: you can only delete your own account' });
    return;
  }

  const deleted = await User.findByIdAndDelete(req.params.id);
  if (!deleted) {
    res.status(404).json({ message: 'User not found' });
    return;
  }

  await emitStats();
  res.json({ message: 'User deleted' });
});

export default router;
