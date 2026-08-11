import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import prisma from '../lib/prisma.js';
import { authMiddleware } from '../middleware/auth.js';

const router = Router();

const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  role: z.enum(['employee', 'trainer', 'admin']).optional(),
  cefrLevel: z.enum(['A2', 'B1', 'B2', 'C1', 'C2']).optional(),
  position: z.string().optional(),
  department: z.string().optional()
});

function signToken(userId) {
  return jwt.sign({ userId }, process.env.JWT_SECRET, { expiresIn: '30d' });
}

router.post('/register', async (req, res) => {
  try {
    const data = registerSchema.parse(req.body);
    const existing = await prisma.user.findUnique({ where: { email: data.email } });
    if (existing) {
      return res.status(400).json({ error: 'Użytkownik z takim adresem email już istnieje' });
    }
    const passwordHash = await bcrypt.hash(data.password, 10);

    // Znajdź lub utwórz domyślną organizację
    let organization = await prisma.organization.findFirst({ where: { name: 'Demo Organization' } });
    if (!organization) {
      organization = await prisma.organization.create({ data: { name: 'Demo Organization' } });
    }

    const user = await prisma.user.create({
      data: {
        email: data.email,
        passwordHash,
        firstName: data.firstName,
        lastName: data.lastName,
        role: data.role || 'employee',
        cefrLevel: data.cefrLevel || 'B1',
        position: data.position,
        department: data.department,
        organizationId: organization.id
      }
    });

    const token = signToken(user.id);
    const { passwordHash: _, ...userSafe } = user;
    res.json({ token, user: userSafe });
  } catch (e) {
    if (e.name === 'ZodError') {
      return res.status(400).json({ error: 'Nieprawidłowe dane', details: e.errors });
    }
    console.error(e);
    res.status(500).json({ error: 'Błąd serwera' });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Brak emaila lub hasła' });
    }
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return res.status(401).json({ error: 'Nieprawidłowy email lub hasło' });
    }
    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      return res.status(401).json({ error: 'Nieprawidłowy email lub hasło' });
    }
    const token = signToken(user.id);
    const { passwordHash: _, ...userSafe } = user;
    res.json({ token, user: userSafe });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Błąd serwera' });
  }
});

router.get('/me', authMiddleware, async (req, res) => {
  res.json({ user: req.user });
});

export default router;
