import prisma from './prisma.js';

/** Aktualizuje streak użytkownika po aktywności. Zwraca zaktualizowany streak. */
export async function bumpStreak(userId) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  let newStreak = 1;
  if (user.lastActivityDate) {
    const last = new Date(user.lastActivityDate);
    last.setHours(0, 0, 0, 0);
    const diffDays = Math.floor((today - last) / 86400000);
    if (diffDays === 0) newStreak = user.streak || 1;
    else if (diffDays === 1) newStreak = (user.streak || 0) + 1;
    else newStreak = 1;
  }

  return prisma.user.update({
    where: { id: userId },
    data: { streak: newStreak, lastActivityDate: today }
  });
}
