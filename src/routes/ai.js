import { Router } from 'express';
import { z } from 'zod';
import prisma from '../lib/prisma.js';
import { authMiddleware } from '../middleware/auth.js';
import { geminiSend, geminiRaw, SCENARIOS } from '../lib/gemini.js';
import { bumpStreak } from '../lib/streak.js';

const router = Router();
router.use(authMiddleware);

// GET /ai/scenarios - lista dostępnych scenariuszy
router.get('/scenarios', (req, res) => {
  const list = Object.entries(SCENARIOS).map(([key, s]) => ({
    key, label: s.label
  }));
  res.json({ scenarios: list });
});

// POST /ai/chat - wysłanie wiadomości do modelu (chat lub start rozmowy)
const chatSchema = z.object({
  scenarioKey: z.string(),
  history: z.array(z.object({
    role: z.enum(['user', 'model']),
    parts: z.array(z.object({ text: z.string() }))
  })).default([]),
  message: z.string().optional() // brak = start rozmowy
});

router.post('/chat', async (req, res) => {
  try {
    const { scenarioKey, history, message } = chatSchema.parse(req.body);
    const scenario = SCENARIOS[scenarioKey];
    if (!scenario) return res.status(400).json({ error: 'Nieznany scenariusz' });

    const text = await geminiSend(scenario.system, history, message);
    res.json({ text });
  } catch (e) {
    if (e.name === 'ZodError') return res.status(400).json({ error: 'Nieprawidłowe dane' });
    console.error(e);
    res.status(502).json({ error: 'Błąd AI: ' + e.message });
  }
});

// POST /ai/evaluate - ocena rozmowy + zapis sesji
const evaluateSchema = z.object({
  scenarioKey: z.string(),
  history: z.array(z.object({
    role: z.enum(['user', 'model']),
    parts: z.array(z.object({ text: z.string() }))
  }))
});

router.post('/evaluate', async (req, res) => {
  try {
    const { scenarioKey, history } = evaluateSchema.parse(req.body);
    const scenario = SCENARIOS[scenarioKey];
    if (!scenario) return res.status(400).json({ error: 'Nieznany scenariusz' });
    if (history.length < 2) return res.status(400).json({ error: 'Rozmowa za krótka do oceny' });

    const transcript = history.map(m => (m.role === 'user' ? 'USER' : 'AI') + ': ' + m.parts[0].text).join('\n');
    const prompt = `Analyze this business English conversation and return ONLY a valid JSON object (no markdown, no code fences) with these keys:
- grammar_score (integer 0-100)
- vocabulary_score (integer 0-100)
- formality_score (integer 0-100)
- communication_score (integer 0-100)
- suggestions (array of exactly 3 strings with specific improvement tips IN POLISH)

Conversation:
${transcript}

Return ONLY the JSON object.`;

    let raw = await geminiRaw(prompt);
    raw = raw.replace(/```json/gi, '').replace(/```/g, '').trim();
    const firstBrace = raw.indexOf('{');
    const lastBrace = raw.lastIndexOf('}');
    if (firstBrace >= 0 && lastBrace > firstBrace) raw = raw.slice(firstBrace, lastBrace + 1);
    const parsed = JSON.parse(raw);

    const avg = Math.round(
      (parsed.grammar_score + parsed.vocabulary_score + parsed.formality_score + parsed.communication_score) / 4
    );

    // Zapis sesji do bazy
    const session = await prisma.session.create({
      data: {
        userId: req.user.id,
        scenarioKey,
        scenarioLabel: scenario.label,
        transcript: JSON.stringify(history),
        grammarScore: parsed.grammar_score,
        vocabularyScore: parsed.vocabulary_score,
        formalityScore: parsed.formality_score,
        communicationScore: parsed.communication_score,
        avgScore: avg,
        suggestions: JSON.stringify(parsed.suggestions || [])
      }
    });

    // Aktualizacja streaka i słownictwa
    await prisma.user.update({
      where: { id: req.user.id },
      data: { totalWords: { increment: Math.max(1, Math.floor(avg / 12)) } }
    });
    await bumpStreak(req.user.id);

    res.json({
      sessionId: session.id,
      scores: parsed,
      avg
    });
  } catch (e) {
    if (e.name === 'ZodError') return res.status(400).json({ error: 'Nieprawidłowe dane' });
    console.error(e);
    res.status(502).json({ error: 'Błąd oceny: ' + e.message });
  }
});

// GET /sessions - własne sesje użytkownika
router.get('/sessions', async (req, res) => {
  const sessions = await prisma.session.findMany({
    where: { userId: req.user.id },
    orderBy: { createdAt: 'desc' },
    take: 50,
    select: {
      id: true, scenarioKey: true, scenarioLabel: true,
      grammarScore: true, vocabularyScore: true, formalityScore: true,
      communicationScore: true, avgScore: true, suggestions: true, createdAt: true
    }
  });
  res.json({
    sessions: sessions.map(s => ({
      ...s,
      suggestions: JSON.parse(s.suggestions || '[]')
    }))
  });
});

export default router;
