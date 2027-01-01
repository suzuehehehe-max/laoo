export const STORAGE_PREFIX = 'medquiz_progress_v1_';
export const THEME_KEY = 'medquiz_theme';
export const ACCENT_KEY = 'medquiz_accent';
export const FONT_SCALE_KEY = 'medquiz_font_scale';
export const AUTO_NEXT_KEY = 'medquiz_auto_next';
export const AUTO_NEXT_DELAY_KEY = 'medquiz_auto_next_delay';

export const VALID_AUTO_NEXT_DELAYS = [300, 500];
export const DEFAULT_AUTO_NEXT_DELAY = 500;

export const VALID_THEMES = [
  'light',
  'sepia',
  'matcha',
  'sky',
  'lavender',
  'blush',
  'paper',
  'dark',
  'midnight',
  'forest',
];
export const DARK_THEMES = ['dark', 'midnight', 'forest'];
export const VALID_ACCENTS = ['teal', 'blue', 'lavender', 'peach', 'amber', 'mono'];

export function isDarkTheme(value) {
  return DARK_THEMES.includes(value);
}

export function sanitizeTheme(value) {
  return VALID_THEMES.includes(value) ? value : 'light';
}

export function sanitizeAccent(value) {
  return VALID_ACCENTS.includes(value) ? value : 'teal';
}

export function sanitizeAutoNextDelay(value) {
  const num = Number(value);
  return VALID_AUTO_NEXT_DELAYS.includes(num) ? num : DEFAULT_AUTO_NEXT_DELAY;
}

/**
 * Load saved progress (answers, bookmarks, notes) for a given quizId from localStorage.
 */
export function loadQuizProgress(quizId) {
  if (!quizId) return { answers: {}, bookmarks: {}, notes: {} };
  try {
    const raw = localStorage.getItem(STORAGE_PREFIX + quizId);
    if (!raw) return { answers: {}, bookmarks: {}, notes: {} };
    const parsed = JSON.parse(raw);
    return {
      answers: parsed && typeof parsed.answers === 'object' && parsed.answers ? parsed.answers : {},
      bookmarks:
        parsed && typeof parsed.bookmarks === 'object' && parsed.bookmarks ? parsed.bookmarks : {},
      notes: parsed && typeof parsed.notes === 'object' && parsed.notes ? parsed.notes : {},
    };
  } catch {
    return { answers: {}, bookmarks: {}, notes: {} };
  }
}

/**
 * Save progress (answers, bookmarks, notes) for a given quizId to localStorage.
 */
export function saveQuizProgress(quizId, { answers, bookmarks, notes }) {
  if (!quizId) return;
  try {
    localStorage.setItem(
      STORAGE_PREFIX + quizId,
      JSON.stringify({
        answers: answers || {},
        bookmarks: bookmarks || {},
        notes: notes || {},
      })
    );
  } catch {
    // Ignore storage quota errors gracefully
  }
}

/**
 * Compute live summary stats for any quiz set directly from localStorage (or live override).
 */
export function getQuizSummaryStats(quiz, liveOverride = null) {
  const data = liveOverride || loadQuizProgress(quiz.id);
  const total = quiz.questions.length;
  let answered = 0;
  let correct = 0;
  let wrong = 0;
  let bookmarked = 0;
  let noted = 0;

  for (const q of quiz.questions) {
    const ans = data.answers?.[q.id];
    if (ans) {
      answered += 1;
      if (ans === q.answer) correct += 1;
      else wrong += 1;
    }
    if (data.bookmarks?.[q.id]) bookmarked += 1;
    if (typeof data.notes?.[q.id] === 'string' && data.notes[q.id].trim().length > 0) {
      noted += 1;
    }
  }

  return { total, answered, correct, wrong, bookmarked, noted };
}

/**
 * Build a portable JSON backup object containing all saved quiz progress + study preferences.
 */
export function buildBackupPayload(quizSets) {
  const quizzes = {};

  for (const quiz of quizSets) {
    quizzes[quiz.id] = loadQuizProgress(quiz.id);
  }

  for (let i = 0; i < localStorage.length; i += 1) {
    const key = localStorage.key(i);
    if (key && key.startsWith(STORAGE_PREFIX)) {
      const qid = key.slice(STORAGE_PREFIX.length);
      if (!quizzes[qid]) {
        quizzes[qid] = loadQuizProgress(qid);
      }
    }
  }

  return {
    app: 'medquiz-pro',
    version: 1,
    exportedAt: new Date().toISOString(),
    preferences: {
      fontScale: parseFloat(localStorage.getItem(FONT_SCALE_KEY) || '1') || 1,
      autoNext: localStorage.getItem(AUTO_NEXT_KEY) === 'true',
    },
    quizzes,
  };
}

/**
 * Validate and restore a backup JSON object into localStorage.
 * Theme & accent stay local to each device and are not overwritten.
 */
export function restoreBackupPayload(payload) {
  if (!payload || typeof payload !== 'object' || !payload.quizzes || typeof payload.quizzes !== 'object') {
    throw new Error('File backup không đúng định dạng MedQuiz (.json).');
  }

  let quizCount = 0;
  let answerCount = 0;
  let bookmarkCount = 0;
  let noteCount = 0;

  for (const [quizId, entry] of Object.entries(payload.quizzes)) {
    if (!entry || typeof entry !== 'object') continue;
    const answers = entry.answers && typeof entry.answers === 'object' ? entry.answers : {};
    const bookmarks = entry.bookmarks && typeof entry.bookmarks === 'object' ? entry.bookmarks : {};
    const rawNotes = entry.notes && typeof entry.notes === 'object' ? entry.notes : {};
    const notes = {};
    for (const [k, v] of Object.entries(rawNotes)) {
      if (typeof v === 'string' && v.length > 0) {
        notes[k] = v;
      }
    }

    saveQuizProgress(quizId, { answers, bookmarks, notes });
    quizCount += 1;
    answerCount += Object.keys(answers).length;
    bookmarkCount += Object.values(bookmarks).filter(Boolean).length;
    noteCount += Object.values(notes).filter((n) => n.trim().length > 0).length;
  }

  let restoredPrefs = null;
  if (payload.preferences && typeof payload.preferences === 'object') {
    const scaleNum = Number(payload.preferences.fontScale);
    const nextFontScale =
      Number.isFinite(scaleNum) && scaleNum >= 0.85 && scaleNum <= 1.3 ? scaleNum : 1;
    const nextAutoNext = Boolean(payload.preferences.autoNext);
    localStorage.setItem(FONT_SCALE_KEY, String(nextFontScale));
    localStorage.setItem(AUTO_NEXT_KEY, String(nextAutoNext));
    restoredPrefs = { fontScale: nextFontScale, autoNext: nextAutoNext };
  }

  return { quizCount, answerCount, bookmarkCount, noteCount, restoredPrefs };
}
