import jwt from 'jsonwebtoken';
import prisma from '../lib/prisma.js';

export async function authMiddleware(req, res, next) {
  try {
    const header = req.headers.authorization;
    if (!header || !header.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Brak tokenu autoryzacji' });
    }
    const token = header.slice(7);
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      select: {
        id: true, email: true, firstName: true, lastName: true,
        role: true, cefrLevel: true, position: true, department: true,
        organizationId: true, teamId: true, streak: true,
        lastActivityDate: true, totalWords: true, flashcardsSeen: true
      }
    });
    if (!user) return res.status(401).json({ error: 'Użytkownik nie istnieje' });
    req.user = user;
    next();
  } catch (e) {
    return res.status(401).json({ error: 'Nieprawidłowy token' });
  }
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Brak uprawnień' });
    }
    next();
  };
}
