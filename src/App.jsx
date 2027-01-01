import React, { useEffect, useMemo, useState, useCallback, useRef } from 'react';
import {
  Stethoscope,
  BookOpen,
  Timer,
  ListChecks,
  RotateCcw,
  RefreshCw,
  Shuffle,
  CheckCheck,
  Award,
  Bookmark,
  Download,
  Upload,
  CheckCircle2,
  AlertCircle,
  FastForward,
} from 'lucide-react';
import { QUIZ_SETS, getQuizById } from './data';
import {
  THEME_KEY,
  ACCENT_KEY,
  FONT_SCALE_KEY,
  AUTO_NEXT_KEY,
  AUTO_NEXT_DELAY_KEY,
  VALID_AUTO_NEXT_DELAYS,
  sanitizeTheme,
  sanitizeAccent,
  sanitizeAutoNextDelay,
  loadQuizProgress,
  saveQuizProgress,
  buildBackupPayload,
  restoreBackupPayload,
} from './utils/storage';
import {
  signOutUser,
  subscribeAuthState,
  syncInitialCloudState,
  subscribeToCloudData,
  saveQuizToCloud,
  savePreferencesToCloud,
  normalizeQuizEntry,
  formatDisplayAccount,
  formatFirebaseError,
} from './utils/firebase';
import QuestionCard from './components/QuestionCard';
import QuestionPalette from './components/QuestionPalette';
import ReviewView from './components/ReviewView';
import LessonMenu from './components/LessonMenu';
import AuthButton from './components/AuthButton';
import ThemePicker from './components/ThemePicker';
import ImageLightbox from './components/ImageLightbox';

const NUMBER_TO_LETTER = ['A', 'B', 'C', 'D'];

function shuffleArray(items) {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function formatClock(totalSeconds) {
  const s = Math.max(0, totalSeconds);
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function getAnswerLetterFromNumberKey(e) {
  if (e.key >= '1' && e.key <= '4') {
    return NUMBER_TO_LETTER[Number(e.key) - 1];
  }
  if (e.code === 'Digit1' || e.code === 'Numpad1') return 'A';
  if (e.code === 'Digit2' || e.code === 'Numpad2') return 'B';
  if (e.code === 'Digit3' || e.code === 'Numpad3') return 'C';
  if (e.code === 'Digit4' || e.code === 'Numpad4') return 'D';
  return null;
}

function serializeQuizEntry(entry) {
  const norm = normalizeQuizEntry(entry);
  return JSON.stringify(norm);
}

function serializePrefs(prefs) {
  return JSON.stringify({
    fontScale: Number(prefs.fontScale) || 1,
    autoNext: Boolean(prefs.autoNext),
  });
}

export default function App() {
  const [activeQuizId, setActiveQuizId] = useState(QUIZ_SETS[0]?.id || '');
  const quiz = useMemo(() => getQuizById(activeQuizId), [activeQuizId]);

  const [mode, setMode] = useState('practice'); // 'practice' | 'exam' | 'review'
  const [theme, setTheme] = useState(() => sanitizeTheme(localStorage.getItem(THEME_KEY)));
  const [accent, setAccent] = useState(() => sanitizeAccent(localStorage.getItem(ACCENT_KEY)));
  const [fontScale, setFontScale] = useState(() => {
    const saved = parseFloat(localStorage.getItem(FONT_SCALE_KEY));
    return Number.isFinite(saved) ? saved : 1;
  });
  const [autoNext, setAutoNext] = useState(
    () => localStorage.getItem(AUTO_NEXT_KEY) === 'true'
  );
  const [autoNextDelay, setAutoNextDelay] = useState(() =>
    sanitizeAutoNextDelay(localStorage.getItem(AUTO_NEXT_DELAY_KEY))
  );

  // Firebase Auth & real-time Firestore sync state
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [syncStatus, setSyncStatus] = useState('idle'); // 'idle' | 'syncing' | 'synced' | 'error'
  const [syncError, setSyncError] = useState('');

  // Persistent practice state per quiz
  const [answers, setAnswers] = useState({});
  const [bookmarks, setBookmarks] = useState({});
  const [notes, setNotes] = useState({});
  const [hydratedQuizId, setHydratedQuizId] = useState(null);

  const [filter, setFilter] = useState('all'); // 'all' | 'unanswered' | 'wrong' | 'bookmarked'
  const [practiceIds, setPracticeIds] = useState([]);
  const [practiceSessionMode, setPracticeSessionMode] = useState('all'); // 'all' | 'wrong' | 'bookmarked'
  const [currentQId, setCurrentQId] = useState(null);
  const [revealedIds, setRevealedIds] = useState({});

  // Backup feedback & file input
  const [backupVersion, setBackupVersion] = useState(0);
  const [toast, setToast] = useState(null); // { type: 'success'|'error', message: string }
  const importInputRef = useRef(null);
  const toastTimerRef = useRef(null);

  // Live refs for safe async callbacks & anti-echo Firestore sync
  const activeQuizIdRef = useRef(activeQuizId);
  const cloudReadyRef = useRef(false);
  const lastSyncedQuizJsonRef = useRef({});
  const lastSyncedPrefsJsonRef = useRef('');
  const quizPushTimerRef = useRef(null);
  const prefsPushTimerRef = useRef(null);
  const latestPrefsRef = useRef({ fontScale, autoNext });

  // Auto-next timer & live position refs
  const autoNextTimerRef = useRef(null);
  const currentQIdRef = useRef(currentQId);
  const examIndexRef = useRef(0);

  const cancelAutoNext = useCallback(() => {
    if (autoNextTimerRef.current !== null) {
      clearTimeout(autoNextTimerRef.current);
      autoNextTimerRef.current = null;
    }
  }, []);

  const handleCycleAutoNextDelay = useCallback(() => {
    setAutoNextDelay((prev) => {
      const idx = VALID_AUTO_NEXT_DELAYS.indexOf(prev);
      const nextIdx = idx >= 0 ? (idx + 1) % VALID_AUTO_NEXT_DELAYS.length : 0;
      return VALID_AUTO_NEXT_DELAYS[nextIdx];
    });
  }, []);

  useEffect(() => () => cancelAutoNext(), [cancelAutoNext]);

  const showToast = useCallback((type, message) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast({ type, message });
    toastTimerRef.current = setTimeout(() => setToast(null), 4500);
  }, []);

  // Exam mode state
  const [examConfig, setExamConfig] = useState({
    count: 40,
    minutes: 30,
    shuffleQuestions: true,
    shuffleOptions: false,
  });
  const [examState, setExamState] = useState(null);

  // Fullscreen image lightbox state (shared across Practice, Exam, and Review)
  const [lightbox, setLightbox] = useState(null);

  const handleOpenLightbox = useCallback(
    (payload) => {
      cancelAutoNext();
      setLightbox(payload);
    },
    [cancelAutoNext]
  );

  const handleCloseLightbox = useCallback(() => {
    setLightbox(null);
  }, []);

  const handleChangeLightboxIndex = useCallback((nextIndex) => {
    setLightbox((prev) => (prev ? { ...prev, index: nextIndex } : prev));
  }, []);

  useEffect(() => {
    activeQuizIdRef.current = activeQuizId;
  }, [activeQuizId]);

  useEffect(() => {
    latestPrefsRef.current = { fontScale, autoNext };
  }, [fontScale, autoNext]);

  useEffect(() => {
    currentQIdRef.current = currentQId;
  }, [currentQId]);

  useEffect(() => {
    examIndexRef.current = examState?.currentIndex ?? 0;
  }, [examState?.currentIndex]);

  // Apply per-device theme & accent strictly to localStorage (never synced to cloud)
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem(THEME_KEY, theme);
  }, [theme]);

  useEffect(() => {
    document.documentElement.setAttribute('data-accent', accent);
    localStorage.setItem(ACCENT_KEY, accent);
  }, [accent]);

  useEffect(() => {
    document.documentElement.style.setProperty('--q-font-scale', String(fontScale));
    localStorage.setItem(FONT_SCALE_KEY, String(fontScale));
  }, [fontScale]);

  useEffect(() => {
    localStorage.setItem(AUTO_NEXT_KEY, String(autoNext));
    if (!autoNext) cancelAutoNext();
  }, [autoNext, cancelAutoNext]);

  useEffect(() => {
    localStorage.setItem(AUTO_NEXT_DELAY_KEY, String(autoNextDelay));
  }, [autoNextDelay]);

  useEffect(() => {
    cancelAutoNext();
    setLightbox(null);
  }, [mode, activeQuizId, cancelAutoNext]);

  // Subscribe to Firebase Auth state
  useEffect(() => {
    const unsub = subscribeAuthState((firebaseUser) => {
      setUser(firebaseUser);
      setAuthLoading(false);
    });
    return unsub;
  }, []);

  // Real-time Firestore initial merge + onSnapshot subscription when signed in
  useEffect(() => {
    if (!user) {
      cloudReadyRef.current = false;
      lastSyncedQuizJsonRef.current = {};
      lastSyncedPrefsJsonRef.current = '';
      setSyncStatus('idle');
      setSyncError('');
      return undefined;
    }

    let cancelled = false;
    let unsubCloud = null;

    const runSyncSetup = async () => {
      setSyncStatus('syncing');
      setSyncError('');

      try {
        const localBackup = buildBackupPayload(QUIZ_SETS);
        const { mergedQuizzes, resolvedPrefs } = await syncInitialCloudState(
          user.uid,
          localBackup.quizzes,
          latestPrefsRef.current
        );
        if (cancelled) return;

        // Save merged state to localStorage & record last-synced snapshots
        for (const [qid, entry] of Object.entries(mergedQuizzes)) {
          saveQuizProgress(qid, entry);
          lastSyncedQuizJsonRef.current[qid] = serializeQuizEntry(entry);
        }

        const currentActiveId = activeQuizIdRef.current;
        if (currentActiveId && mergedQuizzes[currentActiveId]) {
          const activeEntry = mergedQuizzes[currentActiveId];
          setAnswers(activeEntry.answers);
          setBookmarks(activeEntry.bookmarks);
          setNotes(activeEntry.notes);
          setHydratedQuizId(currentActiveId);
        }

        lastSyncedPrefsJsonRef.current = serializePrefs(resolvedPrefs);
        setFontScale(resolvedPrefs.fontScale);
        setAutoNext(resolvedPrefs.autoNext);
        setBackupVersion((v) => v + 1);

        cloudReadyRef.current = true;
        setSyncStatus('synced');

        // Start real-time Firestore listener for updates from other devices
        unsubCloud = subscribeToCloudData(user.uid, {
          onQuizzesChange: (remoteQuizzes) => {
            if (cancelled) return;
            let anyChanged = false;
            const curId = activeQuizIdRef.current;

            for (const [qid, remoteEntry] of Object.entries(remoteQuizzes)) {
              const serialized = serializeQuizEntry(remoteEntry);
              if (lastSyncedQuizJsonRef.current[qid] !== serialized) {
                lastSyncedQuizJsonRef.current[qid] = serialized;
                saveQuizProgress(qid, remoteEntry);
                anyChanged = true;

                if (qid === curId) {
                  setAnswers(remoteEntry.answers);
                  setBookmarks(remoteEntry.bookmarks);
                  setNotes(remoteEntry.notes);
                }
              }
            }
            if (anyChanged) {
              setBackupVersion((v) => v + 1);
            }
            setSyncStatus('synced');
          },
          onPrefsChange: (remotePrefs) => {
            if (cancelled) return;
            const serialized = serializePrefs(remotePrefs);
            if (lastSyncedPrefsJsonRef.current !== serialized) {
              lastSyncedPrefsJsonRef.current = serialized;
              setFontScale(remotePrefs.fontScale);
              setAutoNext(remotePrefs.autoNext);
            }
          },
          onError: (err) => {
            if (cancelled) return;
            const msg = formatFirebaseError(err) || 'Lỗi đồng bộ Firestore.';
            setSyncStatus('error');
            setSyncError(msg);
          },
        });
      } catch (err) {
        if (cancelled) return;
        const msg = formatFirebaseError(err) || 'Không thể kết nối Firestore.';
        setSyncStatus('error');
        setSyncError(msg);
        showToast('error', msg);
      }
    };

    runSyncSetup();

    return () => {
      cancelled = true;
      cloudReadyRef.current = false;
      if (quizPushTimerRef.current) clearTimeout(quizPushTimerRef.current);
      if (prefsPushTimerRef.current) clearTimeout(prefsPushTimerRef.current);
      if (unsubCloud) unsubCloud();
    };
  }, [user, showToast]);

  // Load saved progress when switching quiz
  useEffect(() => {
    if (!quiz) return;
    document.title = `MedQuiz — ${quiz.title} (${quiz.category})`;
    cancelAutoNext();
    const saved = loadQuizProgress(quiz.id);
    setAnswers(saved.answers);
    setBookmarks(saved.bookmarks);
    setNotes(saved.notes);
    setHydratedQuizId(quiz.id);

    const ids = quiz.questions.map((q) => q.id);
    setPracticeIds(ids);
    setPracticeSessionMode('all');
    setCurrentQId(ids[0] ?? null);
    setFilter('all');
    setRevealedIds({});
    setExamState(null);
  }, [quiz, cancelAutoNext]);

  // Persist practice progress to localStorage immediately + debounced push to Firestore when signed in
  useEffect(() => {
    if (!quiz || hydratedQuizId !== quiz.id) return;
    const entry = { answers, bookmarks, notes };
    saveQuizProgress(quiz.id, entry);

    if (!user || !cloudReadyRef.current) return;
    const serialized = serializeQuizEntry(entry);
    if (lastSyncedQuizJsonRef.current[quiz.id] === serialized) return;

    if (quizPushTimerRef.current) clearTimeout(quizPushTimerRef.current);
    setSyncStatus('syncing');
    const targetQuizId = quiz.id;
    const uid = user.uid;

    quizPushTimerRef.current = setTimeout(async () => {
      quizPushTimerRef.current = null;
      try {
        lastSyncedQuizJsonRef.current[targetQuizId] = serialized;
        await saveQuizToCloud(uid, targetQuizId, entry);
        setSyncStatus('synced');
        setSyncError('');
      } catch (err) {
        delete lastSyncedQuizJsonRef.current[targetQuizId];
        const msg = formatFirebaseError(err) || 'Không thể lưu tiến độ lên Firestore.';
        setSyncStatus('error');
        setSyncError(msg);
      }
    }, 450);
  }, [quiz, hydratedQuizId, answers, bookmarks, notes, user]);

  // Debounced push of study preferences (fontScale, autoNext) to Firestore — theme/accent stay local
  useEffect(() => {
    if (!user || !cloudReadyRef.current) return;
    const prefs = { fontScale, autoNext };
    const serialized = serializePrefs(prefs);
    if (lastSyncedPrefsJsonRef.current === serialized) return;

    if (prefsPushTimerRef.current) clearTimeout(prefsPushTimerRef.current);
    const uid = user.uid;
    prefsPushTimerRef.current = setTimeout(async () => {
      prefsPushTimerRef.current = null;
      try {
        lastSyncedPrefsJsonRef.current = serialized;
        await savePreferencesToCloud(uid, prefs);
      } catch (err) {
        lastSyncedPrefsJsonRef.current = '';
        const msg = formatFirebaseError(err);
        if (msg) setSyncError(msg);
      }
    }, 500);
  }, [fontScale, autoNext, user]);

  const handleSignedIn = useCallback(
    (signedInUser) => {
      if (signedInUser) {
        showToast(
          'success',
          `Đã đăng nhập: ${formatDisplayAccount(signedInUser)}. Đang đồng bộ dữ liệu đám mây...`
        );
      }
    },
    [showToast]
  );

  const handleGoogleSignOut = async () => {
    try {
      await signOutUser();
      showToast('success', 'Đã đăng xuất. Dữ liệu vẫn được giữ trên máy này.');
    } catch (err) {
      const msg = formatFirebaseError(err);
      if (msg) showToast('error', msg);
    }
  };

  const handleManualSync = async () => {
    if (!user || !quiz) return;
    setSyncStatus('syncing');
    setSyncError('');
    try {
      const entry = { answers, bookmarks, notes };
      const prefs = { fontScale, autoNext };
      lastSyncedQuizJsonRef.current[quiz.id] = serializeQuizEntry(entry);
      lastSyncedPrefsJsonRef.current = serializePrefs(prefs);
      await Promise.all([
        saveQuizToCloud(user.uid, quiz.id, entry),
        savePreferencesToCloud(user.uid, prefs),
      ]);
      setSyncStatus('synced');
      showToast('success', 'Đã đồng bộ dữ liệu lên Firebase thành công.');
    } catch (err) {
      const msg = formatFirebaseError(err) || 'Đồng bộ thất bại.';
      setSyncStatus('error');
      setSyncError(msg);
      showToast('error', msg);
    }
  };

  const questionMap = useMemo(() => {
    const map = new Map();
    if (quiz) {
      for (const q of quiz.questions) map.set(q.id, q);
    }
    return map;
  }, [quiz]);

  const orderedQuestions = useMemo(
    () => practiceIds.map((id) => questionMap.get(id)).filter(Boolean),
    [practiceIds, questionMap]
  );

  const visiblePracticeQuestions = useMemo(() => {
    return orderedQuestions.filter((q) => {
      if (filter === 'unanswered') return !answers[q.id];
      if (filter === 'wrong') return answers[q.id] && answers[q.id] !== q.answer;
      if (filter === 'bookmarked') return Boolean(bookmarks[q.id]);
      return true;
    });
  }, [orderedQuestions, filter, answers, bookmarks]);

  const currentPracticeIndex = useMemo(() => {
    const idx = visiblePracticeQuestions.findIndex((q) => q.id === currentQId);
    return idx >= 0 ? idx : 0;
  }, [visiblePracticeQuestions, currentQId]);

  const currentPracticeQuestion =
    visiblePracticeQuestions[currentPracticeIndex] || null;

  useEffect(() => {
    if (
      visiblePracticeQuestions.length > 0 &&
      !visiblePracticeQuestions.some((q) => q.id === currentQId)
    ) {
      setCurrentQId(visiblePracticeQuestions[0].id);
    }
  }, [visiblePracticeQuestions, currentQId]);

  // Practice statistics
  const stats = useMemo(() => {
    if (!quiz) return { total: 0, answered: 0, correct: 0, wrong: 0, bookmarked: 0, noted: 0 };
    let answered = 0;
    let correct = 0;
    let wrong = 0;
    let bookmarked = 0;
    let noted = 0;
    for (const q of quiz.questions) {
      const a = answers[q.id];
      if (a) {
        answered += 1;
        if (a === q.answer) correct += 1;
        else wrong += 1;
      }
      if (bookmarks[q.id]) bookmarked += 1;
      if (typeof notes[q.id] === 'string' && notes[q.id].trim().length > 0) noted += 1;
    }
    return { total: quiz.questions.length, answered, correct, wrong, bookmarked, noted };
  }, [quiz, answers, bookmarks, notes]);

  const goToPracticeQuestion = useCallback(
    (qid) => {
      cancelAutoNext();
      setCurrentQId(qid);
    },
    [cancelAutoNext]
  );

  const goPracticePrev = useCallback(() => {
    cancelAutoNext();
    const prevQ = visiblePracticeQuestions[currentPracticeIndex - 1];
    if (prevQ) setCurrentQId(prevQ.id);
  }, [cancelAutoNext, visiblePracticeQuestions, currentPracticeIndex]);

  const goPracticeNext = useCallback(() => {
    cancelAutoNext();
    const nextQ = visiblePracticeQuestions[currentPracticeIndex + 1];
    if (nextQ) setCurrentQId(nextQ.id);
  }, [cancelAutoNext, visiblePracticeQuestions, currentPracticeIndex]);

  const goExamIndex = useCallback(
    (idx) => {
      cancelAutoNext();
      setExamState((prev) => {
        if (!prev) return prev;
        const clamped = Math.max(0, Math.min(prev.questions.length - 1, idx));
        return { ...prev, currentIndex: clamped };
      });
    },
    [cancelAutoNext]
  );

  const handlePracticeSelectAnswer = useCallback(
    (qid, letter) => {
      if (answers[qid]) return;
      const qObj = questionMap.get(qid);
      if (!qObj) return;

      cancelAutoNext();
      setAnswers((prev) => {
        if (prev[qid]) return prev;
        return { ...prev, [qid]: letter };
      });

      if (autoNext) {
        const idx = visiblePracticeQuestions.findIndex((q) => q.id === qid);
        const nextQ = idx >= 0 ? visiblePracticeQuestions[idx + 1] : null;
        if (nextQ) {
          const nextId = nextQ.id;
          autoNextTimerRef.current = setTimeout(() => {
            autoNextTimerRef.current = null;
            if (currentQIdRef.current === qid) {
              setCurrentQId(nextId);
            }
          }, autoNextDelay);
        }
      }
    },
    [answers, questionMap, cancelAutoNext, autoNext, autoNextDelay, visiblePracticeQuestions]
  );

  const handleToggleBookmark = useCallback((qid) => {
    setBookmarks((prev) => {
      const next = { ...prev };
      if (next[qid]) delete next[qid];
      else next[qid] = true;
      return next;
    });
  }, []);

  const handleChangeNote = useCallback((qid, value) => {
    setNotes((prev) => {
      const next = { ...prev };
      if (!value) {
        delete next[qid];
      } else {
        next[qid] = value;
      }
      return next;
    });
  }, []);

  const handleResetSingleQuestion = useCallback(
    (qid) => {
      cancelAutoNext();
      setAnswers((prev) => {
        const next = { ...prev };
        delete next[qid];
        return next;
      });
      setRevealedIds((prev) => {
        const next = { ...prev };
        delete next[qid];
        return next;
      });
    },
    [cancelAutoNext]
  );

  const handleRetryWrong = () => {
    if (!quiz) return;
    cancelAutoNext();
    const wrongIds = quiz.questions
      .filter((q) => answers[q.id] && answers[q.id] !== q.answer)
      .map((q) => q.id);
    if (wrongIds.length === 0) return;

    setAnswers((prev) => {
      const next = { ...prev };
      for (const id of wrongIds) delete next[id];
      return next;
    });
    setRevealedIds((prev) => {
      const next = { ...prev };
      for (const id of wrongIds) delete next[id];
      return next;
    });
    setPracticeIds(wrongIds);
    setPracticeSessionMode('wrong');
    setFilter('all');
    setCurrentQId(wrongIds[0]);
  };

  const handleStartBookmarkedPractice = () => {
    if (!quiz) return;
    cancelAutoNext();
    const markedIds = quiz.questions
      .filter((q) => Boolean(bookmarks[q.id]))
      .map((q) => q.id);
    if (markedIds.length === 0) return;

    setPracticeIds(markedIds);
    setPracticeSessionMode('bookmarked');
    setFilter('all');
    setCurrentQId(markedIds[0]);
  };

  const handleResetBookmarkedSession = () => {
    if (practiceIds.length === 0) return;
    cancelAutoNext();
    setAnswers((prev) => {
      const next = { ...prev };
      for (const id of practiceIds) delete next[id];
      return next;
    });
    setRevealedIds((prev) => {
      const next = { ...prev };
      for (const id of practiceIds) delete next[id];
      return next;
    });
    setFilter('all');
    setCurrentQId(practiceIds[0]);
  };

  const handleRestoreAllQuestions = () => {
    if (!quiz) return;
    cancelAutoNext();
    const allIds = quiz.questions.map((q) => q.id);
    setPracticeIds(allIds);
    setPracticeSessionMode('all');
    setFilter('all');
    setCurrentQId(allIds[0]);
  };

  const handleShufflePractice = () => {
    cancelAutoNext();
    setPracticeIds((prev) => {
      const shuffled = shuffleArray(prev);
      setCurrentQId(shuffled[0] ?? null);
      return shuffled;
    });
  };

  const handleResetAllProgress = () => {
    if (!quiz) return;
    cancelAutoNext();
    setAnswers({});
    setRevealedIds({});
    const allIds = quiz.questions.map((q) => q.id);
    setPracticeIds(allIds);
    setPracticeSessionMode('all');
    setFilter('all');
    setCurrentQId(allIds[0]);
  };

  // Export & Import JSON backup (also syncs imported data to Firestore if signed in)
  const handleExportBackup = () => {
    try {
      if (quiz && hydratedQuizId === quiz.id) {
        saveQuizProgress(quiz.id, { answers, bookmarks, notes });
      }
      const payload = buildBackupPayload(QUIZ_SETS);
      const blob = new Blob([JSON.stringify(payload, null, 2)], {
        type: 'application/json;charset=utf-8',
      });
      const url = URL.createObjectURL(blob);
      const dateStr = new Date().toISOString().slice(0, 10);
      const a = document.createElement('a');
      a.href = url;
      a.download = `medquiz-backup-${dateStr}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showToast(
        'success',
        `Đã xuất backup (.json): ${stats.answered} câu đã làm, ${stats.bookmarked} đánh dấu, ${stats.noted} ghi chú.`
      );
    } catch {
      showToast('error', 'Không thể xuất file backup. Vui lòng thử lại.');
    }
  };

  const handleImportFileChange = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const parsed = JSON.parse(String(reader.result || ''));
        const summary = restoreBackupPayload(parsed);
        if (summary.restoredPrefs) {
          setFontScale(summary.restoredPrefs.fontScale);
          if (typeof summary.restoredPrefs.autoNext === 'boolean') {
            setAutoNext(summary.restoredPrefs.autoNext);
          }
        }
        if (quiz) {
          const reloaded = loadQuizProgress(quiz.id);
          setAnswers(reloaded.answers);
          setBookmarks(reloaded.bookmarks);
          setNotes(reloaded.notes);
        }
        setBackupVersion((v) => v + 1);

        // If signed in, push all imported quizzes to Firestore so all devices update
        if (user && cloudReadyRef.current) {
          setSyncStatus('syncing');
          const allLocal = buildBackupPayload(QUIZ_SETS);
          const pushes = Object.entries(allLocal.quizzes).map(([qid, entry]) => {
            lastSyncedQuizJsonRef.current[qid] = serializeQuizEntry(entry);
            return saveQuizToCloud(user.uid, qid, entry);
          });
          if (summary.restoredPrefs) {
            lastSyncedPrefsJsonRef.current = serializePrefs(summary.restoredPrefs);
            pushes.push(savePreferencesToCloud(user.uid, summary.restoredPrefs));
          }
          await Promise.all(pushes);
          setSyncStatus('synced');
        }

        showToast(
          'success',
          `Đã nhập backup thành công (${summary.answerCount} câu đã làm, ${summary.bookmarkCount} đánh dấu, ${summary.noteCount} ghi chú).`
        );
      } catch (err) {
        showToast('error', err?.message || 'File JSON backup không hợp lệ.');
      }
    };
    reader.onerror = () => {
      showToast('error', 'Không thể đọc file backup đã chọn.');
    };
    reader.readAsText(file, 'utf-8');
  };

  // Exam timer countdown
  useEffect(() => {
    if (!examState || examState.status !== 'running') return undefined;
    const timer = setInterval(() => {
      setExamState((prev) => {
        if (!prev || prev.status !== 'running') return prev;
        if (prev.secondsLeft <= 1) {
          return { ...prev, secondsLeft: 0, status: 'submitted' };
        }
        return { ...prev, secondsLeft: prev.secondsLeft - 1 };
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [examState?.status]);

  const handleStartExam = () => {
    if (!quiz) return;
    cancelAutoNext();
    const pool = examConfig.shuffleQuestions
      ? shuffleArray(quiz.questions)
      : [...quiz.questions];
    const selected = pool.slice(0, Math.min(examConfig.count, pool.length));
    const optionOrders = {};
    for (const q of selected) {
      const keys = Object.keys(q.options);
      optionOrders[q.id] = examConfig.shuffleOptions ? shuffleArray(keys) : keys;
    }
    setExamState({
      status: 'running',
      questions: selected,
      optionOrders,
      answers: {},
      currentIndex: 0,
      secondsLeft: examConfig.minutes * 60,
    });
  };

  const handleExamSelectAnswer = useCallback(
    (qid, letter) => {
      if (!examState || examState.status !== 'running') return;
      cancelAutoNext();
      const idxAtAnswer = examState.currentIndex;
      const totalLen = examState.questions.length;

      setExamState((prev) => {
        if (!prev || prev.status !== 'running') return prev;
        return {
          ...prev,
          answers: { ...prev.answers, [qid]: letter },
        };
      });

      if (autoNext && idxAtAnswer < totalLen - 1) {
        autoNextTimerRef.current = setTimeout(() => {
          autoNextTimerRef.current = null;
          setExamState((prev) => {
            if (
              !prev ||
              prev.status !== 'running' ||
              prev.currentIndex !== idxAtAnswer ||
              examIndexRef.current !== idxAtAnswer
            ) {
              return prev;
            }
            return { ...prev, currentIndex: idxAtAnswer + 1 };
          });
        }, 300);
      }
    },
    [examState, cancelAutoNext, autoNext]
  );

  const handleSubmitExam = () => {
    cancelAutoNext();
    setExamState((prev) => (prev ? { ...prev, status: 'submitted' } : prev));
  };

  // Conflict-free keyboard shortcuts: 1-4 answer, A/D or Arrows nav, B bookmark
  useEffect(() => {
    const onKeyDown = (e) => {
      if (lightbox) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const tag = e.target?.tagName?.toLowerCase();
      if (
        tag === 'input' ||
        tag === 'textarea' ||
        tag === 'select' ||
        e.target?.isContentEditable
      ) {
        return;
      }

      const keyUpper = e.key.toUpperCase();
      const numberLetter = getAnswerLetterFromNumberKey(e);

      if (mode === 'practice' && currentPracticeQuestion) {
        if (numberLetter && currentPracticeQuestion.options[numberLetter]) {
          e.preventDefault();
          handlePracticeSelectAnswer(currentPracticeQuestion.id, numberLetter);
        } else if (keyUpper === 'A' || e.key === 'ArrowLeft') {
          e.preventDefault();
          goPracticePrev();
        } else if (keyUpper === 'D' || e.key === 'ArrowRight') {
          e.preventDefault();
          goPracticeNext();
        } else if (keyUpper === 'B') {
          e.preventDefault();
          handleToggleBookmark(currentPracticeQuestion.id);
        }
      } else if (mode === 'exam' && examState) {
        const curQ = examState.questions[examState.currentIndex];
        if (!curQ) return;
        if (
          examState.status === 'running' &&
          numberLetter &&
          curQ.options[numberLetter]
        ) {
          e.preventDefault();
          handleExamSelectAnswer(curQ.id, numberLetter);
        } else if (keyUpper === 'A' || e.key === 'ArrowLeft') {
          e.preventDefault();
          if (examState.currentIndex > 0) {
            goExamIndex(examState.currentIndex - 1);
          }
        } else if (keyUpper === 'D' || e.key === 'ArrowRight') {
          e.preventDefault();
          if (examState.currentIndex < examState.questions.length - 1) {
            goExamIndex(examState.currentIndex + 1);
          }
        } else if (keyUpper === 'B') {
          e.preventDefault();
          handleToggleBookmark(curQ.id);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    lightbox,
    mode,
    currentPracticeQuestion,
    examState,
    handlePracticeSelectAnswer,
    handleExamSelectAnswer,
    handleToggleBookmark,
    goPracticePrev,
    goPracticeNext,
    goExamIndex,
  ]);

  if (!quiz) {
    return (
      <div className="workspace">
        <div className="empty-state">Chưa có bộ đề trắc nghiệm nào được đăng ký.</div>
      </div>
    );
  }

  const isSubsetPractice =
    practiceSessionMode !== 'all' || practiceIds.length < quiz.questions.length;
  const examScore = examState
    ? examState.questions.reduce(
        (acc, q) => acc + (examState.answers[q.id] === q.answer ? 1 : 0),
        0
      )
    : 0;
  const examAnsweredCount = examState ? Object.keys(examState.answers).length : 0;

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand-group">
            <div className="brand-mark" aria-hidden="true">
              <Stethoscope size={20} />
            </div>
            <LessonMenu
              activeQuiz={quiz}
              activeLiveProgress={{ answers, bookmarks, notes }}
              onSelectQuiz={(id) => setActiveQuizId(id)}
              backupVersion={backupVersion}
            />
          </div>

          <nav className="mode-tabs" aria-label="Chế độ học">
            <button
              type="button"
              id="tab-practice"
              className={`mode-tab ${mode === 'practice' ? 'active' : ''}`}
              onClick={() => setMode('practice')}
            >
              <BookOpen size={16} />
              <span>Luyện tập</span>
            </button>
            <button
              type="button"
              id="tab-exam"
              className={`mode-tab ${mode === 'exam' ? 'active' : ''}`}
              onClick={() => setMode('exam')}
            >
              <Timer size={16} />
              <span>Thi thử</span>
            </button>
            <button
              type="button"
              id="tab-review"
              className={`mode-tab ${mode === 'review' ? 'active' : ''}`}
              onClick={() => setMode('review')}
            >
              <ListChecks size={16} />
              <span>Tra cứu nhanh</span>
            </button>
          </nav>

          <div className="topbar-tools">
            <div className="auto-next-group">
              <button
                type="button"
                id="btn-toggle-auto-next"
                className={`icon-btn auto-next-btn ${autoNext ? 'active' : ''}`}
                onClick={() => setAutoNext((prev) => !prev)}
                aria-pressed={autoNext}
                title={
                  autoNext
                    ? `Đang BẬT Tự chuyển câu (Luyện tập: ${autoNextDelay / 1000}s · Thi thử: 0.3s)`
                    : 'Bật Tự chuyển câu sau khi chọn đáp án'
                }
              >
                <FastForward size={15} />
                <span className="tool-label">Tự chuyển câu</span>
              </button>
              {autoNext && (
                <button
                  type="button"
                  id="btn-auto-next-speed"
                  className="auto-next-speed-pill"
                  onClick={handleCycleAutoNextDelay}
                  title={`Tốc độ chuyển câu Luyện tập: ${autoNextDelay / 1000}s (${autoNextDelay}ms) — Bấm để đổi 0.3s / 0.5s`}
                  aria-label={`Tốc độ tự chuyển câu ${autoNextDelay / 1000} giây. Bấm để đổi tốc độ`}
                >
                  {autoNextDelay / 1000}s
                </button>
              )}
            </div>

            <input
              ref={importInputRef}
              id="input-import-backup"
              type="file"
              accept=".json,application/json"
              style={{ display: 'none' }}
              onChange={handleImportFileChange}
            />
            <button
              type="button"
              id="btn-export-backup"
              className="icon-btn"
              onClick={handleExportBackup}
              title="Xuất toàn bộ Ghi chú, Đánh dấu và Tiến độ ra file .json"
            >
              <Download size={15} />
              <span className="tool-label-lg">Xuất</span>
            </button>
            <button
              type="button"
              id="btn-import-backup"
              className="icon-btn"
              onClick={() => importInputRef.current?.click()}
              title="Nhập file backup (.json) để đồng bộ từ thiết bị khác"
            >
              <Upload size={15} />
              <span className="tool-label-lg">Nhập</span>
            </button>

            <span className="toolbar-divider" aria-hidden="true" />

            <button
              type="button"
              id="btn-font-decrease"
              className="icon-btn"
              onClick={() => setFontScale((s) => Math.max(0.85, Number((s - 0.1).toFixed(2))))}
              title="Giảm cỡ chữ"
            >
              A−
            </button>
            <button
              type="button"
              id="btn-font-increase"
              className="icon-btn"
              onClick={() => setFontScale((s) => Math.min(1.3, Number((s + 0.1).toFixed(2))))}
              title="Tăng cỡ chữ"
            >
              A+
            </button>
            <ThemePicker
              theme={theme}
              accent={accent}
              onChangeTheme={setTheme}
              onChangeAccent={setAccent}
            />

            <span className="toolbar-divider" aria-hidden="true" />

            <AuthButton
              user={user}
              authLoading={authLoading}
              syncStatus={syncStatus}
              syncError={syncError}
              onSignedIn={handleSignedIn}
              onSignOut={handleGoogleSignOut}
              onManualSync={handleManualSync}
            />
          </div>
        </div>
      </header>

      <main className="workspace">
        {/* ================= PRACTICE MODE ================= */}
        {mode === 'practice' && (
          <>
            <section className="status-strip" aria-label="Tiến độ luyện tập">
              <div style={{ flex: 1, minWidth: '240px' }}>
                <div className="stat-pills">
                  <div className="stat-item">
                    <span>Đã làm</span>
                    <span className="stat-value">
                      {stats.answered}/{stats.total}
                    </span>
                  </div>
                  <div className="stat-item">
                    <span>Đúng</span>
                    <span className="stat-value correct">{stats.correct}</span>
                  </div>
                  <div className="stat-item">
                    <span>Sai</span>
                    <span className="stat-value wrong">{stats.wrong}</span>
                  </div>
                  <div className="stat-item">
                    <span>Đánh dấu</span>
                    <span className="stat-value bookmark">{stats.bookmarked}</span>
                  </div>
                </div>
                <div className="progress-track" aria-hidden="true">
                  <div
                    className="progress-fill-correct"
                    style={{ width: `${(stats.correct / Math.max(1, stats.total)) * 100}%` }}
                  />
                  <div
                    className="progress-fill-wrong"
                    style={{ width: `${(stats.wrong / Math.max(1, stats.total)) * 100}%` }}
                  />
                </div>
              </div>

              <div className="strip-actions">
                <button
                  type="button"
                  id="btn-shuffle-practice"
                  className="btn btn-secondary"
                  onClick={handleShufflePractice}
                  title="Trộn ngẫu nhiên thứ tự câu hỏi"
                >
                  <Shuffle size={15} />
                  <span>Trộn câu</span>
                </button>
                <button
                  type="button"
                  id="btn-practice-bookmarked"
                  className="btn btn-amber-soft"
                  onClick={handleStartBookmarkedPractice}
                  disabled={stats.bookmarked === 0}
                  title="Chỉ luyện tập các câu bạn đã đánh dấu"
                >
                  <Bookmark size={15} />
                  <span>Luyện câu đã lưu ({stats.bookmarked})</span>
                </button>
                <button
                  type="button"
                  id="btn-retry-wrong"
                  className="btn btn-danger-soft"
                  onClick={handleRetryWrong}
                  disabled={stats.wrong === 0}
                >
                  <RefreshCw size={15} />
                  <span>Làm lại câu sai ({stats.wrong})</span>
                </button>
                <button
                  type="button"
                  id="btn-reset-progress"
                  className="btn btn-secondary"
                  onClick={handleResetAllProgress}
                  disabled={stats.answered === 0 && !isSubsetPractice}
                  title="Xóa tiến độ làm bài (giữ nguyên Đánh dấu và Ghi chú)"
                >
                  <RotateCcw size={15} />
                  <span>Làm lại từ đầu</span>
                </button>
              </div>
            </section>

            {practiceSessionMode === 'bookmarked' && (
              <div className="session-banner is-bookmark" id="bookmarked-session-banner">
                <div className="session-banner-text">
                  <Bookmark size={16} fill="currentColor" />
                  <span>
                    <strong>Chế độ câu đã lưu ({practiceIds.length} câu):</strong> Chuyển câu chỉ trong nhóm này. Làm lại sẽ giữ nguyên dấu đánh dấu.
                  </span>
                </div>
                <div className="strip-actions">
                  <button
                    type="button"
                    id="btn-reset-bookmarked-session"
                    className="btn btn-secondary"
                    onClick={handleResetBookmarkedSession}
                  >
                    <RotateCcw size={14} />
                    <span>Làm lại nhóm đã lưu</span>
                  </button>
                  <button
                    type="button"
                    id="btn-restore-all"
                    className="btn btn-primary"
                    onClick={handleRestoreAllQuestions}
                  >
                    Đủ {quiz.totalQuestions} câu
                  </button>
                </div>
              </div>
            )}

            {practiceSessionMode === 'wrong' && (
              <div className="session-banner is-wrong" id="wrong-session-banner">
                <div className="session-banner-text">
                  <RefreshCw size={16} />
                  <span>
                    <strong>Đang làm lại nhóm câu sai ({practiceIds.length} câu)</strong>
                  </span>
                </div>
                <div className="strip-actions">
                  <button
                    type="button"
                    id="btn-restore-all"
                    className="btn btn-primary"
                    onClick={handleRestoreAllQuestions}
                  >
                    Quay lại đủ {quiz.totalQuestions} câu
                  </button>
                </div>
              </div>
            )}

            <div className="study-grid">
              <div>
                <QuestionCard
                  question={currentPracticeQuestion}
                  displayIndex={currentPracticeIndex}
                  totalCount={visiblePracticeQuestions.length}
                  selectedAnswer={
                    currentPracticeQuestion ? answers[currentPracticeQuestion.id] : ''
                  }
                  onSelectAnswer={(letter) =>
                    currentPracticeQuestion &&
                    handlePracticeSelectAnswer(currentPracticeQuestion.id, letter)
                  }
                  isBookmarked={
                    currentPracticeQuestion
                      ? Boolean(bookmarks[currentPracticeQuestion.id])
                      : false
                  }
                  onToggleBookmark={() =>
                    currentPracticeQuestion &&
                    handleToggleBookmark(currentPracticeQuestion.id)
                  }
                  note={
                    currentPracticeQuestion ? notes[currentPracticeQuestion.id] || '' : ''
                  }
                  onChangeNote={(val) =>
                    currentPracticeQuestion &&
                    handleChangeNote(currentPracticeQuestion.id, val)
                  }
                  onNoteInteract={cancelAutoNext}
                  revealMode={
                    currentPracticeQuestion && revealedIds[currentPracticeQuestion.id]
                      ? 'revealed'
                      : 'immediate'
                  }
                  onRevealNow={() => {
                    cancelAutoNext();
                    if (currentPracticeQuestion) {
                      setRevealedIds((prev) => ({
                        ...prev,
                        [currentPracticeQuestion.id]: true,
                      }));
                    }
                  }}
                  onResetQuestion={() =>
                    currentPracticeQuestion &&
                    handleResetSingleQuestion(currentPracticeQuestion.id)
                  }
                  onPrev={goPracticePrev}
                  onNext={goPracticeNext}
                  hasPrev={currentPracticeIndex > 0}
                  hasNext={currentPracticeIndex < visiblePracticeQuestions.length - 1}
                  onOpenLightbox={handleOpenLightbox}
                />
              </div>

              <QuestionPalette
                questions={visiblePracticeQuestions}
                currentId={currentPracticeQuestion?.id ?? null}
                answers={answers}
                bookmarks={bookmarks}
                filter={filter}
                onFilterChange={(f) => {
                  cancelAutoNext();
                  setFilter(f);
                }}
                onSelectQuestion={(qid) => goToPracticeQuestion(qid)}
                revealMode="immediate"
              />
            </div>
          </>
        )}

        {/* ================= EXAM MODE ================= */}
        {mode === 'exam' && !examState && (
          <section className="exam-setup-card" aria-label="Thiết lập bài thi thử">
            <h2 className="exam-setup-title">Thi thử — {quiz.title}</h2>
            <p className="exam-setup-desc">
              Mô phỏng kỳ thi y khoa tính giờ, chỉ hiện đáp án và ghi chú cá nhân sau khi nộp bài để kiểm tra trí nhớ thực tế.
            </p>

            <div className="form-group">
              <span className="form-label">Số lượng câu hỏi</span>
              <div className="segment-group">
                {[20, 40, 60, quiz.totalQuestions].map((cnt) => (
                  <button
                    key={cnt}
                    type="button"
                    className={`segment-btn ${examConfig.count === cnt ? 'active' : ''}`}
                    onClick={() =>
                      setExamConfig((prev) => ({
                        ...prev,
                        count: cnt,
                        minutes: cnt === 20 ? 15 : cnt === 40 ? 30 : cnt === 60 ? 45 : 90,
                      }))
                    }
                  >
                    {cnt === quiz.totalQuestions ? `Tất cả (${cnt})` : `${cnt} câu`}
                  </button>
                ))}
              </div>
            </div>

            <div className="form-group">
              <span className="form-label">Thời gian làm bài</span>
              <div className="segment-group">
                {[15, 30, 45, 90].map((mins) => (
                  <button
                    key={mins}
                    type="button"
                    className={`segment-btn ${examConfig.minutes === mins ? 'active' : ''}`}
                    onClick={() => setExamConfig((prev) => ({ ...prev, minutes: mins }))}
                  >
                    {mins} phút
                  </button>
                ))}
              </div>
            </div>

            <div className="form-group">
              <label className="toggle-row">
                <span className="toggle-label">Trộn ngẫu nhiên thứ tự câu hỏi</span>
                <input
                  type="checkbox"
                  checked={examConfig.shuffleQuestions}
                  onChange={(e) =>
                    setExamConfig((prev) => ({
                      ...prev,
                      shuffleQuestions: e.target.checked,
                    }))
                  }
                />
              </label>
              <label className="toggle-row">
                <span className="toggle-label">Trộn thứ tự đáp án A / B / C / D</span>
                <input
                  type="checkbox"
                  checked={examConfig.shuffleOptions}
                  onChange={(e) =>
                    setExamConfig((prev) => ({
                      ...prev,
                      shuffleOptions: e.target.checked,
                    }))
                  }
                />
              </label>
            </div>

            <button
              type="button"
              id="btn-start-exam"
              className="btn btn-primary"
              style={{ width: '100%', padding: '0.75rem' }}
              onClick={handleStartExam}
            >
              Bắt đầu thi thử ({examConfig.count} câu · {examConfig.minutes} phút)
            </button>
          </section>
        )}

        {mode === 'exam' && examState && (
          <>
            {examState.status === 'submitted' ? (
              <section className="exam-result-banner" aria-label="Kết quả bài thi thử">
                <div style={{ display: 'flex', alignItems: 'center', gap: '1.1rem' }}>
                  <Award size={36} style={{ color: 'var(--accent)' }} />
                  <div>
                    <div className="score-circle">
                      <span className="score-big">
                        {((examScore / Math.max(1, examState.questions.length)) * 10).toFixed(1)}
                      </span>
                      <span className="score-total">/ 10 điểm</span>
                    </div>
                    <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                      Đúng <strong>{examScore}</strong> / {examState.questions.length} câu (
                      {Math.round((examScore / Math.max(1, examState.questions.length)) * 100)}%) · Chọn từng câu bên phải để xem đáp án và ghi chú.
                    </p>
                  </div>
                </div>
                <div className="strip-actions">
                  <button
                    type="button"
                    id="btn-new-exam"
                    className="btn btn-primary"
                    onClick={() => {
                      cancelAutoNext();
                      setExamState(null);
                    }}
                  >
                    Tạo đề thi mới
                  </button>
                </div>
              </section>
            ) : (
              <section className="status-strip" aria-label="Thông tin bài thi đang diễn ra">
                <div className="stat-pills">
                  <span
                    className={`exam-timer ${examState.secondsLeft <= 120 ? 'urgent' : ''}`}
                  >
                    <Timer size={16} />
                    {formatClock(examState.secondsLeft)}
                  </span>
                  <div className="stat-item">
                    <span>Đã chọn</span>
                    <span className="stat-value">
                      {examAnsweredCount}/{examState.questions.length}
                    </span>
                  </div>
                </div>
                <div className="strip-actions">
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => {
                      cancelAutoNext();
                      setExamState(null);
                    }}
                  >
                    Thoát bài thi
                  </button>
                  <button
                    type="button"
                    id="btn-submit-exam"
                    className="btn btn-primary"
                    onClick={handleSubmitExam}
                  >
                    <CheckCheck size={16} />
                    <span>Nộp bài</span>
                  </button>
                </div>
              </section>
            )}

            <div className="study-grid">
              <div>
                <QuestionCard
                  question={examState.questions[examState.currentIndex]}
                  displayIndex={examState.currentIndex}
                  totalCount={examState.questions.length}
                  selectedAnswer={
                    examState.answers[examState.questions[examState.currentIndex]?.id] || ''
                  }
                  onSelectAnswer={(letter) =>
                    handleExamSelectAnswer(
                      examState.questions[examState.currentIndex].id,
                      letter
                    )
                  }
                  isBookmarked={Boolean(
                    bookmarks[examState.questions[examState.currentIndex]?.id]
                  )}
                  onToggleBookmark={() =>
                    handleToggleBookmark(examState.questions[examState.currentIndex].id)
                  }
                  note={notes[examState.questions[examState.currentIndex]?.id] || ''}
                  onChangeNote={(val) =>
                    handleChangeNote(examState.questions[examState.currentIndex].id, val)
                  }
                  onNoteInteract={cancelAutoNext}
                  revealMode={examState.status === 'submitted' ? 'revealed' : 'hidden'}
                  optionOrder={
                    examState.optionOrders[examState.questions[examState.currentIndex]?.id]
                  }
                  onPrev={() => goExamIndex(examState.currentIndex - 1)}
                  onNext={() => goExamIndex(examState.currentIndex + 1)}
                  hasPrev={examState.currentIndex > 0}
                  hasNext={examState.currentIndex < examState.questions.length - 1}
                  onOpenLightbox={handleOpenLightbox}
                />
              </div>

              <QuestionPalette
                questions={examState.questions}
                currentId={examState.questions[examState.currentIndex]?.id ?? null}
                answers={examState.answers}
                bookmarks={bookmarks}
                filter="all"
                onFilterChange={() => {}}
                onSelectQuestion={(_qid, idx) => goExamIndex(idx)}
                revealMode={examState.status === 'submitted' ? 'revealed' : 'hidden'}
                showFilters={false}
              />
            </div>
          </>
        )}

        {/* ================= REVIEW / SEARCH MODE ================= */}
        {mode === 'review' && (
          <ReviewView
            questions={quiz.questions}
            answers={answers}
            bookmarks={bookmarks}
            notes={notes}
            onToggleBookmark={handleToggleBookmark}
            onChangeNote={handleChangeNote}
            onOpenLightbox={handleOpenLightbox}
          />
        )}
      </main>

      <ImageLightbox
        lightbox={lightbox}
        onClose={handleCloseLightbox}
        onChangeIndex={handleChangeLightboxIndex}
      />

      {toast && (
        <div role="status" id="app-toast" className={`toast-banner ${toast.type}`}>
          {toast.type === 'success' ? <CheckCircle2 size={17} /> : <AlertCircle size={17} />}
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
}
