import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const LESSONS = [
  { id: 1, emoji: '✉️', title: 'Formalny e-mail do klienta', description: 'Naucz się pisać profesjonalne wiadomości handlowe.', level: 'B1', durationMin: 20, category: 'Komunikacja', scenarioKey: 'client' },
  { id: 2, emoji: '📞', title: 'Rozmowa telefoniczna z klientem', description: 'Obsługa zapytań przez telefon — standardowe zwroty.', level: 'B1', durationMin: 25, category: 'Komunikacja', scenarioKey: 'client' },
  { id: 3, emoji: '🚀', title: 'Spotkanie kick-off projektu', description: 'Rozpoczynanie projektu i ustalanie celów z zespołem.', level: 'B2', durationMin: 30, category: 'Spotkania', scenarioKey: 'meeting' },
  { id: 4, emoji: '📊', title: 'Prezentacja wyników kwartalnych', description: 'Skuteczne komunikowanie wyników biznesowych.', level: 'B2', durationMin: 35, category: 'Prezentacje', scenarioKey: 'presentation' },
  { id: 5, emoji: '🤝', title: 'Negocjacje warunków kontraktu', description: 'Twarda gra negocjacyjna — cena, warunki, SLA.', level: 'C1', durationMin: 40, category: 'Negocjacje', scenarioKey: 'negotiation' },
  { id: 6, emoji: '☕', title: 'Small talk w środowisku pracy', description: 'Naturalne rozmowy z kolegami z międzynarodowych zespołów.', level: 'B1', durationMin: 15, category: 'Komunikacja', scenarioKey: 'meeting' },
  { id: 7, emoji: '💬', title: 'Meeting z feedbackiem', description: 'Konstruktywne udzielanie i przyjmowanie informacji zwrotnej.', level: 'B2', durationMin: 30, category: 'Spotkania', scenarioKey: 'meeting' },
  { id: 8, emoji: '👋', title: 'Onboarding nowego pracownika', description: 'Wprowadzanie nowych członków zespołu — kultura firmy.', level: 'B1', durationMin: 25, category: 'Komunikacja', scenarioKey: 'meeting' }
];

async function main() {
  console.log('🌱 Rozpoczynam seedowanie bazy...');

  // Lekcje
  for (const lesson of LESSONS) {
    await prisma.lesson.upsert({
      where: { id: lesson.id },
      create: lesson,
      update: lesson
    });
  }
  console.log(`   ✓ Zaseedowano ${LESSONS.length} lekcji`);

  // Demo organizacja
  const org = await prisma.organization.upsert({
    where: { id: 'demo-org' },
    create: { id: 'demo-org', name: 'Demo Organization', planType: 'business' },
    update: {}
  });

  // Demo trener
  const trainerPassword = await bcrypt.hash('trainer123', 10);
  const trainer = await prisma.user.upsert({
    where: { email: 'trener@linguawork.demo' },
    create: {
      email: 'trener@linguawork.demo',
      passwordHash: trainerPassword,
      firstName: 'Katarzyna',
      lastName: 'Wójcik',
      role: 'trainer',
      cefrLevel: 'C1',
      position: 'Learning & Development Specialist',
      department: 'HR',
      organizationId: org.id,
      streak: 15,
      totalWords: 450
    },
    update: {}
  });

  // Demo pracownicy
  const employees = [
    { email: 'anna.kowalska@linguawork.demo', firstName: 'Anna', lastName: 'Kowalska', cefrLevel: 'B1', position: 'Sales Specialist', department: 'Sales', streak: 7, words: 340 },
    { email: 'marek.nowak@linguawork.demo', firstName: 'Marek', lastName: 'Nowak', cefrLevel: 'A2', position: 'Junior Developer', department: 'IT', streak: 3, words: 180 },
    { email: 'piotr.zajac@linguawork.demo', firstName: 'Piotr', lastName: 'Zając', cefrLevel: 'B1', position: 'Account Manager', department: 'Sales', streak: 5, words: 260 },
    { email: 'agnieszka.lewandowska@linguawork.demo', firstName: 'Agnieszka', lastName: 'Lewandowska', cefrLevel: 'A2', position: 'Marketing Assistant', department: 'Marketing', streak: 0, words: 90 },
    { email: 'tomasz.wisniewski@linguawork.demo', firstName: 'Tomasz', lastName: 'Wiśniewski', cefrLevel: 'B2', position: 'Product Manager', department: 'Product', streak: 12, words: 420 },
    { email: 'jan.kowalski@linguawork.demo', firstName: 'Jan', lastName: 'Kowalski', cefrLevel: 'B1', position: 'Specialist', department: 'Operations', streak: 0, words: 0 }
  ];

  const empPass = await bcrypt.hash('demo123', 10);
  for (const emp of employees) {
    const user = await prisma.user.upsert({
      where: { email: emp.email },
      create: {
        email: emp.email,
        passwordHash: empPass,
        firstName: emp.firstName,
        lastName: emp.lastName,
        role: 'employee',
        cefrLevel: emp.cefrLevel,
        position: emp.position,
        department: emp.department,
        organizationId: org.id,
        streak: emp.streak,
        totalWords: emp.words,
        lastActivityDate: emp.streak > 0 ? new Date() : null
      },
      update: {}
    });

    // Dodaj przykładowe sesje dla niektórych
    if (emp.streak > 3) {
      const existingSessions = await prisma.session.count({ where: { userId: user.id } });
      if (existingSessions === 0) {
        const scenarios = ['client', 'hr', 'meeting'];
        for (let i = 0; i < 3 + Math.floor(Math.random() * 5); i++) {
          const g = 60 + Math.floor(Math.random() * 30);
          const v = 55 + Math.floor(Math.random() * 35);
          const f = 60 + Math.floor(Math.random() * 30);
          const c = 60 + Math.floor(Math.random() * 30);
          const avg = Math.round((g + v + f + c) / 4);
          await prisma.session.create({
            data: {
              userId: user.id,
              scenarioKey: scenarios[i % 3],
              scenarioLabel: ['Rozmowa z klientem', 'Rozmowa rekrutacyjna', 'Meeting zespołowy'][i % 3],
              transcript: '[]',
              grammarScore: g, vocabularyScore: v, formalityScore: f, communicationScore: c,
              avgScore: avg,
              suggestions: '["Zwróć uwagę na czas Present Perfect", "Używaj bardziej formalnych zwrotów", "Rozwiń słownictwo negocjacyjne"]',
              createdAt: new Date(Date.now() - (i * 86400000 * 2))
            }
          });
        }
      }
    }
  }
  console.log(`   ✓ Zaseedowano ${employees.length} pracowników`);
  console.log(`   ✓ Trener: trener@linguawork.demo / trainer123`);
  console.log(`   ✓ Demo pracownik: jan.kowalski@linguawork.demo / demo123`);

  // Demo admin
  const adminPass = await bcrypt.hash('admin123', 10);
  await prisma.user.upsert({
    where: { email: 'admin@linguawork.demo' },
    create: {
      email: 'admin@linguawork.demo',
      passwordHash: adminPass,
      firstName: 'Admin',
      lastName: 'System',
      role: 'admin',
      cefrLevel: 'C2',
      organizationId: org.id
    },
    update: {}
  });
  console.log(`   ✓ Admin: admin@linguawork.demo / admin123`);

  console.log('\n✅ Seedowanie zakończone!');
}

main()
  .catch(e => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
