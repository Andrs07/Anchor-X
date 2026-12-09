import Dexie, { type Table } from 'dexie';
import type { AppSettings, ExamAttempt, Question, QuestionStats, ThemeMode } from '../types';
import seedData from '../data/seedQuestions.json';

class PasantiasDB extends Dexie {
  questions!: Table<Question, string>;
  stats!: Table<QuestionStats, string>;
  attempts!: Table<ExamAttempt, number>;
  settings!: Table<AppSettings, string>;

  constructor() {
    super('PasantiasMaritimeDB');
    this.version(1).stores({
      questions: 'id, category, source',
      stats: 'questionId, isWrongPending, bookmarked, lastAnsweredAt',
      attempts: '++id, mode, category, date',
      settings: 'id'
    });
  }
}

export const db = new PasantiasDB();

export const DEFAULT_SETTINGS: AppSettings = {
  id: 'main',
  language: 'es',
  theme: 'maritime',
  passThreshold: 70,
  masteryStreak: 2
};

export function applyThemeToDocument(theme: ThemeMode) {
  const root = document.documentElement;
  root.classList.remove('theme-light', 'theme-dark', 'theme-maritime', 'dark');
  root.classList.add(`theme-${theme}`);
  if (theme === 'dark' || theme === 'maritime') {
    root.classList.add('dark');
  }
}

export async function initializeDatabase(): Promise<AppSettings> {
  // Ensure settings exist and migrate legacy darkMode -> theme
  let settings = await db.settings.get('main');
  if (!settings) {
    settings = DEFAULT_SETTINGS;
    await db.settings.put(settings);
  } else if (!settings.theme) {
    settings = {
      ...DEFAULT_SETTINGS,
      ...settings,
      theme: settings.darkMode ? 'dark' : 'maritime'
    };
    await db.settings.put(settings);
  }

  // Upsert seed questions: adds new categories (SOLAS, MARPOL) & fills missing translations
  // without deleting user-imported/manual questions or user progress stats.
  const existing = await db.questions.toArray();
  const existingMap = new Map(existing.map((q) => [q.id, q]));
  const toUpsert: Question[] = [];

  for (const raw of seedData as Question[]) {
    const prev = existingMap.get(raw.id);
    if (!prev) {
      toUpsert.push({
        ...raw,
        source: 'seed',
        createdAt: Date.now()
      });
    } else if (prev.source === 'seed') {
      // Update if Spanish translation or explanation was previously empty
      const needsEsText = !prev.text?.es?.trim() && !!raw.text?.es?.trim();
      const needsEsExp = !prev.explanation?.es?.trim() && !!raw.explanation?.es?.trim();
      const needsRef = !prev.reference && !!raw.reference;
      if (needsEsText || needsEsExp || needsRef) {
        toUpsert.push({
          ...prev,
          text: {
            en: prev.text.en || raw.text.en,
            es: prev.text.es?.trim() ? prev.text.es : raw.text.es
          },
          options: raw.options.map((opt, idx) => ({
            en: prev.options[idx]?.en || opt.en,
            es: prev.options[idx]?.es?.trim() ? prev.options[idx].es : opt.es
          })),
          explanation: {
            en: prev.explanation?.en?.trim() ? prev.explanation.en : raw.explanation.en,
            es: prev.explanation?.es?.trim() ? prev.explanation.es : raw.explanation.es
          },
          reference: prev.reference || raw.reference
        });
      }
    }
  }

  if (toUpsert.length > 0) {
    await db.questions.bulkPut(toUpsert);
  }

  return settings;
}

export async function recordQuestionResult(
  questionId: string,
  isCorrect: boolean,
  masteryStreak = 2
): Promise<void> {
  const existing = await db.stats.get(questionId);
  const now = Date.now();

  if (!existing) {
    await db.stats.put({
      questionId,
      attempts: 1,
      correctCount: isCorrect ? 1 : 0,
      wrongCount: isCorrect ? 0 : 1,
      consecutiveCorrect: isCorrect ? 1 : 0,
      isWrongPending: !isCorrect,
      bookmarked: false,
      lastAnsweredAt: now
    });
    return;
  }

  const nextStreak = isCorrect ? existing.consecutiveCorrect + 1 : 0;
  const stillWrong = isCorrect
    ? existing.isWrongPending && nextStreak < masteryStreak
    : true;

  await db.stats.put({
    ...existing,
    attempts: existing.attempts + 1,
    correctCount: existing.correctCount + (isCorrect ? 1 : 0),
    wrongCount: existing.wrongCount + (isCorrect ? 0 : 1),
    consecutiveCorrect: nextStreak,
    isWrongPending: stillWrong,
    lastAnsweredAt: now
  });
}

export async function toggleBookmark(questionId: string): Promise<boolean> {
  const existing = await db.stats.get(questionId);
  if (!existing) {
    await db.stats.put({
      questionId,
      attempts: 0,
      correctCount: 0,
      wrongCount: 0,
      consecutiveCorrect: 0,
      isWrongPending: false,
      bookmarked: true,
      lastAnsweredAt: 0
    });
    return true;
  }
  const next = !existing.bookmarked;
  await db.stats.update(questionId, { bookmarked: next });
  return next;
}
