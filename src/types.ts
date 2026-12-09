export type Language = 'es' | 'en';
export type ThemeMode = 'dark' | 'maritime';
export type UserProfile = 'deck' | 'engine';

export interface BilingualText {
  en: string;
  es: string;
}

export interface Question {
  id: string;
  category: string;
  text: BilingualText;
  options: BilingualText[];
  correctIndex: number;
  explanation: BilingualText;
  reference?: string;
  image?: string; // local path "./images/..." or base64 data URL
  source?: 'seed' | 'imported' | 'manual';
  createdAt?: number;
}

export interface QuestionStats {
  questionId: string;
  attempts: number;
  correctCount: number;
  wrongCount: number;
  consecutiveCorrect: number;
  isWrongPending: boolean;
  bookmarked: boolean;
  lastAnsweredAt: number;
}

export interface ExamAnswerRecord {
  questionId: string;
  selectedIndex: number;
  correctIndex: number;
  isCorrect: boolean;
}

export interface ExamAttempt {
  id?: number;
  mode: 'practice' | 'exam';
  category: string;
  score: number;
  total: number;
  percentage: number;
  passed: boolean;
  durationSec: number;
  date: number;
  answers: ExamAnswerRecord[];
}

export interface AppSettings {
  id: 'main';
  language: Language;
  theme: ThemeMode;
  darkMode?: boolean;
  passThreshold: number; // e.g. 70%
  masteryStreak: number; // e.g. 2 consecutive correct answers to clear from wrong bank
}

export interface QuizConfig {
  mode: 'practice' | 'exam';
  title: string;
  category: string;
  questions: Question[];
  durationSec?: number; // only for exam mode
}

export type ActiveTab = 'home' | 'bank' | 'stats' | 'starred' | 'import' | 'glossary' | 'guide' | 'tools' | 'certs' | 'emergency' | 'settings';

export interface GlossaryTerm {
  id: string;
  en: string;
  es: string;
  abbr?: string;
  category: 'SMCP' | 'VTS' | 'LSA' | 'FFS' | 'ES' | 'NORMATIVA';
  definition: BilingualText;
  tip?: BilingualText;
  example?: BilingualText;
}
