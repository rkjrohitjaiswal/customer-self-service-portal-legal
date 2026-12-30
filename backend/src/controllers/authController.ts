import { Response, NextFunction } from 'express';
import { z } from 'zod';
import { User } from '../models/User';
import { AuthenticatedRequest } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';
import { signAuthToken } from '../utils/jwt';

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Full name must be at least 2 characters.').max(120),
  email: z.string().trim().email('Please provide a valid email address.').toLowerCase(),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters.')
    .max(100),
  company: z.string().trim().max(160).optional(),
  phone: z.string().trim().max(40).optional()
});

const loginSchema = z.object({
  email: z.string().trim().email('Please provide a valid email address.').toLowerCase(),
  password: z.string().min(1, 'Password is required.')
});

export async function register(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const parsed = registerSchema.parse(req.body);
    const existing = await User.findOne({ email: parsed.email });
    if (existing) {
      throw new AppError('An account with this email already exists.', 409);
    }

    const user = await User.create({
      name: parsed.name,
      email: parsed.email,
      password: parsed.password,
      company: parsed.company,
      phone: parsed.phone,
      role: 'customer'
    });

    const token = signAuthToken(user._id.toString(), user.role);

    res.status(201).json({
      token,
      user: user.toJSON()
    });
  } catch (err) {
    next(err);
  }
}

export async function login(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const parsed = loginSchema.parse(req.body);
    const user = await User.findOne({ email: parsed.email }).select('+password');
    if (!user) {
      throw new AppError('Invalid email or password.', 401);
    }

    const isValid = await user.comparePassword(parsed.password);
    if (!isValid) {
      throw new AppError('Invalid email or password.', 401);
    }

    const token = signAuthToken(user._id.toString(), user.role);

    res.status(200).json({
      token,
      user: user.toJSON()
    });
  } catch (err) {
    next(err);
  }
}

export async function getMe(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  res.status(200).json({ user: req.user?.toJSON() });
}

export async function logout(
  _req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  res.status(200).json({ message: 'Signed out successfully.' });
}
