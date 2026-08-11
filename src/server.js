import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import authRoutes from './routes/auth.js';
import aiRoutes from './routes/ai.js';
import lessonRoutes from './routes/lessons.js';
import trainerRoutes from './routes/trainer.js';

const app = express();
const PORT = process.env.PORT || 4000;

// CORS - obsługuje wiele originów (dev + prod)
const allowedOrigins = (process.env.CORS_ORIGIN || 'http://localhost:5173')
  .split(',').map(s => s.trim());
app.use(cors({
  origin: (origin, cb) => {
    if (!origin || allowedOrigins.includes(origin)) return cb(null, true);
    cb(new Error('Not allowed by CORS'));
  },
  credentials: true
}));

app.use(express.json({ limit: '2mb' }));

// Health check
app.get('/', (req, res) => {
  res.json({
    name: 'LinguaWork AI Backend',
    version: '1.0.0',
    status: 'running',
    timestamp: new Date().toISOString()
  });
});

app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/lessons', lessonRoutes);
app.use('/api/trainer', trainerRoutes);

// Error handler
app.use((err, req, res, next) => {
  console.error('Error:', err.message);
  res.status(err.status || 500).json({ error: err.message || 'Błąd serwera' });
});

app.listen(PORT, () => {
  console.log(`🚀 LinguaWork API działa na http://localhost:${PORT}`);
  console.log(`   Dozwolone originy: ${allowedOrigins.join(', ')}`);
});
