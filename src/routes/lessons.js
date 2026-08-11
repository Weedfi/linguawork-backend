import { Router } from 'express';
import prisma from '../lib/prisma.js';
import { authMiddleware } from '../middleware/auth.js';
import { bumpStreak } from '../lib/streak.js';

const router = Router();
router.use(authMiddleware);

// GET /lessons - wszystkie lekcje + status ukończenia dla zalogowanego
router.get('/', async (req, res) => {
  const lessons = await prisma.lesson.findMany({ orderBy: { id: 'asc' } });
  const progress = await prisma.lessonProgress.findMany({
    where: { userId: req.user.id },
    select: { lessonId: true }
  });
  const doneIds = new Set(progress.map(p => p.lessonId));
  res.json({
    lessons: lessons.map(l => ({ ...l, done: doneIds.has(l.id) }))
  });
});

// POST /lessons/:id/complete - oznacz jako ukończoną
router.post('/:id/complete', async (req, res) => {
  const lessonId = parseInt(req.params.id, 10);
  if (isNaN(lessonId)) return res.status(400).json({ error: 'Nieprawidłowe id' });
  try {
    const created = await prisma.lessonProgress.upsert({
      where: { userId_lessonId: { userId: req.user.id, lessonId } },
      create: { userId: req.user.id, lessonId, status: 'completed' },
      update: { status: 'completed', completedAt: new Date() }
    });
    await bumpStreak(req.user.id);
    res.json({ progress: created, isNew: !created });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Błąd zapisu postępu' });
  }
});

// POST /vocabulary/flashcard-seen
router.post('/flashcard-seen', async (req, res) => {
  await prisma.user.update({
    where: { id: req.user.id },
    data: {
      flashcardsSeen: { increment: 1 },
      totalWords: { increment: 1 }
    }
  });
  res.json({ ok: true });
});

// POST /vocabulary/quiz-result
router.post('/quiz-result', async (req, res) => {
  const { score, total } = req.body;
  if (typeof score !== 'number' || typeof total !== 'number') {
    return res.status(400).json({ error: 'Nieprawidłowe dane' });
  }
  const result = await prisma.quizResult.create({
    data: { userId: req.user.id, score, total }
  });
  await prisma.user.update({
    where: { id: req.user.id },
    data: { totalWords: { increment: score * 2 } }
  });
  await bumpStreak(req.user.id);
  res.json({ result });
});

// GET /stats - agregowane statystyki użytkownika
router.get('/stats', async (req, res) => {
  const [sessions, lessonProgress, quizResults] = await Promise.all([
    prisma.session.findMany({
      where: { userId: req.user.id },
      orderBy: { createdAt: 'asc' },
      select: { avgScore: true, createdAt: true, scenarioLabel: true, id: true,
                grammarScore: true, vocabularyScore: true, formalityScore: true, communicationScore: true }
    }),
    prisma.lessonProgress.count({ where: { userId: req.user.id } }),
    prisma.quizResult.count({ where: { userId: req.user.id } })
  ]);
  const avgScore = sessions.length > 0
    ? Math.round(sessions.reduce((s, x) => s + x.avgScore, 0) / sessions.length)
    : null;
  const hours = Math.round(
    ((lessonProgress * 15) + (sessions.length * 20) + (quizResults * 5)) / 60 * 10
  ) / 10;

  res.json({
    sessions: sessions.length,
    lessonsDone: lessonProgress,
    avgScore,
    streak: req.user.streak,
    words: (req.user.totalWords || 0) + (req.user.flashcardsSeen || 0),
    hours,
    recentSessions: [...sessions].reverse().slice(0, 5).map(s => ({
      id: s.id,
      scenarioLabel: s.scenarioLabel,
      date: s.createdAt,
      grammar: s.grammarScore,
      vocabulary: s.vocabularyScore,
      formality: s.formalityScore,
      communication: s.communicationScore,
      avg: s.avgScore
    })),
    allSessions: sessions.map(s => ({
      id: s.id,
      date: s.createdAt,
      avg: s.avgScore,
      scenarioLabel: s.scenarioLabel
    }))
  });
});

export default router;
