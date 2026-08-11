import { Router } from 'express';
import { z } from 'zod';
import prisma from '../lib/prisma.js';
import { authMiddleware, requireRole } from '../middleware/auth.js';

const router = Router();
router.use(authMiddleware, requireRole('trainer', 'admin'));

// GET /trainer/employees - lista pracowników w organizacji
router.get('/employees', async (req, res) => {
  const employees = await prisma.user.findMany({
    where: {
      organizationId: req.user.organizationId,
      role: 'employee'
    },
    select: {
      id: true, firstName: true, lastName: true, email: true,
      cefrLevel: true, position: true, department: true,
      streak: true, lastActivityDate: true,
      sessions: { select: { avgScore: true, createdAt: true } }
    }
  });

  const result = employees.map(e => {
    const sessionsCount = e.sessions.length;
    const avgScore = sessionsCount > 0
      ? Math.round(e.sessions.reduce((s, x) => s + x.avgScore, 0) / sessionsCount)
      : 0;
    const lastActive = e.lastActivityDate;
    const daysSinceActive = lastActive
      ? Math.floor((new Date() - new Date(lastActive)) / 86400000)
      : null;
    const active = daysSinceActive !== null && daysSinceActive <= 14;
    return {
      id: e.id,
      name: `${e.firstName} ${e.lastName}`,
      initials: (e.firstName[0] + e.lastName[0]).toUpperCase(),
      level: e.cefrLevel,
      position: e.position,
      department: e.department,
      sessions: sessionsCount,
      score: avgScore,
      active,
      streak: e.streak
    };
  });

  res.json({ employees: result });
});

// GET /trainer/team-stats - agregowane statystyki zespołu
router.get('/team-stats', async (req, res) => {
  const employees = await prisma.user.findMany({
    where: { organizationId: req.user.organizationId, role: 'employee' },
    select: {
      id: true, streak: true, lastActivityDate: true,
      sessions: { select: { avgScore: true } }
    }
  });
  const totalEmployees = employees.length;
  const activeThisWeek = employees.filter(e => {
    if (!e.lastActivityDate) return false;
    const days = Math.floor((new Date() - new Date(e.lastActivityDate)) / 86400000);
    return days <= 7;
  }).length;
  const allSessions = employees.flatMap(e => e.sessions.map(s => s.avgScore));
  const avgScore = allSessions.length > 0
    ? Math.round(allSessions.reduce((a, b) => a + b, 0) / allSessions.length)
    : 0;
  const totalSessions = allSessions.length;
  const activityRate = totalEmployees > 0
    ? Math.round((activeThisWeek / totalEmployees) * 100)
    : 0;

  res.json({
    totalEmployees,
    avgScore,
    totalSessions,
    activityRate,
    activeThisWeek
  });
});

// POST /trainer/assignments - przypisz scenariusz pracownikowi
const assignmentSchema = z.object({
  employeeId: z.string(),
  scenarioKey: z.string().optional(),
  lessonId: z.number().optional(),
  dueDate: z.string()
});

router.post('/assignments', async (req, res) => {
  try {
    const data = assignmentSchema.parse(req.body);
    const employee = await prisma.user.findFirst({
      where: {
        id: data.employeeId,
        organizationId: req.user.organizationId
      }
    });
    if (!employee) return res.status(404).json({ error: 'Pracownik nie znaleziony' });

    const assignment = await prisma.assignment.create({
      data: {
        trainerId: req.user.id,
        employeeId: data.employeeId,
        scenarioKey: data.scenarioKey,
        lessonId: data.lessonId,
        dueDate: new Date(data.dueDate)
      }
    });
    res.json({ assignment });
  } catch (e) {
    if (e.name === 'ZodError') return res.status(400).json({ error: 'Nieprawidłowe dane' });
    console.error(e);
    res.status(500).json({ error: 'Błąd zapisu' });
  }
});

// GET /trainer/assignments - lista przypisanych zadań (wystawionych przez trenera)
router.get('/assignments', async (req, res) => {
  const assignments = await prisma.assignment.findMany({
    where: { trainerId: req.user.id },
    orderBy: { dueDate: 'asc' },
    include: {
      employee: { select: { firstName: true, lastName: true } },
      lesson: { select: { title: true } }
    }
  });
  res.json({ assignments });
});

export default router;
