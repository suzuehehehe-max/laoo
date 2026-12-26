import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  setPersistence,
  browserLocalPersistence,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
  signOut,
  onAuthStateChanged,
} from 'firebase/auth';
import {
  getFirestore,
  collection,
  doc,
  getDocs,
  getDoc,
  setDoc,
  onSnapshot,
  serverTimestamp,
} from 'firebase/firestore';

const firebaseConfig = {
  apiKey: 'AIzaSyBOkka_AX3TrL7DXIT0iBLXkqMB-ERadXA',
  authDomain: 'nam-4-ki-2.firebaseapp.com',
  projectId: 'nam-4-ki-2',
  storageBucket: 'nam-4-ki-2.firebasestorage.app',
  messagingSenderId: '495047510139',
  appId: '1:495047510139:web:efc3751289bb333268fade',
};

export const MEDQUIZ_EMAIL_DOMAIN = 'medquiz.app';

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);

// Configure local persistence once at initialization (never inside the click handler)
setPersistence(auth, browserLocalPersistence).catch(() => {
  // Ignore persistence setup error in restricted storage modes
});

export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

/**
 * Convert short username (e.g. "linh2026") to "linh2026@medquiz.app",
 * or keep a full email address as-is.
 */
export function normalizeAccountToEmail(rawInput) {
  const cleaned = String(rawInput || '').trim().toLowerCase();
  if (!cleaned) {
    throw Object.assign(new Error('Vui lòng nhập tên tài khoản hoặc email.'), {
      code: 'local/empty-account',
    });
  }

  if (cleaned.includes('@')) {
    const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRe.test(cleaned)) {
      throw Object.assign(new Error('Địa chỉ email không đúng định dạng.'), {
        code: 'auth/invalid-email',
      });
    }
    return { email: cleaned, shortName: cleaned.split('@')[0] };
  }

  // Short username without '@'
  const userRe = /^[a-z0-9._-]{3,32}$/;
  if (!userRe.test(cleaned)) {
    throw Object.assign(
      new Error(
        'Tên tài khoản dài 3–32 ký tự, chỉ dùng chữ không dấu, số, dấu chấm (.), gạch dưới (_) hoặc gạch ngang (-).'
      ),
      { code: 'local/invalid-username' }
    );
  }
  return { email: `${cleaned}@${MEDQUIZ_EMAIL_DOMAIN}`, shortName: cleaned };
}

/**
 * Return clean display label for a signed-in user (strips "@medquiz.app" for short usernames).
 */
export function formatDisplayAccount(user) {
  if (!user) return '';
  if (user.displayName && user.displayName.trim()) {
    return user.displayName.trim();
  }
  const email = user.email || '';
  const suffix = `@${MEDQUIZ_EMAIL_DOMAIN}`;
  if (email.toLowerCase().endsWith(suffix)) {
    return email.slice(0, -suffix.length);
  }
  return email || 'Tài khoản';
}

/**
 * Secondary subtitle in account menu (hides synthetic "@medquiz.app" domain).
 */
export function formatAccountSubtitle(user) {
  if (!user) return '';
  const email = user.email || '';
  const suffix = `@${MEDQUIZ_EMAIL_DOMAIN}`;
  if (email.toLowerCase().endsWith(suffix)) {
    return `Tài khoản: ${email.slice(0, -suffix.length)}`;
  }
  return email;
}

/**
 * Sign in using short username (auto-suffixed @medquiz.app) or Email + Password.
 */
export async function signInWithAccount(identifier, password) {
  const { email } = normalizeAccountToEmail(identifier);
  if (!password || password.length < 6) {
    throw Object.assign(new Error('Mật khẩu cần tối thiểu 6 ký tự.'), {
      code: 'auth/weak-password',
    });
  }
  const cred = await signInWithEmailAndPassword(auth, email, password);
  return cred.user;
}

/**
 * Register a new account using short username (auto-suffixed @medquiz.app) or Email + Password.
 */
export async function registerWithAccount(identifier, password) {
  const { email, shortName } = normalizeAccountToEmail(identifier);
  if (!password || password.length < 6) {
    throw Object.assign(new Error('Mật khẩu cần tối thiểu 6 ký tự.'), {
      code: 'auth/weak-password',
    });
  }
  const cred = await createUserWithEmailAndPassword(auth, email, password);
  if (cred.user && !cred.user.displayName) {
    try {
      await updateProfile(cred.user, { displayName: shortName });
    } catch {
      // Non-fatal if profile displayName update fails
    }
  }
  return cred.user;
}

/**
 * Normalize a quiz progress payload from Firestore or localStorage.
 */
export function normalizeQuizEntry(raw) {
  if (!raw || typeof raw !== 'object') {
    return { answers: {}, bookmarks: {}, notes: {} };
  }
  const answers = raw.answers && typeof raw.answers === 'object' ? { ...raw.answers } : {};
  const bookmarks = raw.bookmarks && typeof raw.bookmarks === 'object' ? { ...raw.bookmarks } : {};
  const notes = {};
  if (raw.notes && typeof raw.notes === 'object') {
    for (const [k, v] of Object.entries(raw.notes)) {
      if (typeof v === 'string' && v.length > 0) {
        notes[k] = v;
      }
    }
  }
  return { answers, bookmarks, notes };
}

export function isQuizEntryNonEmpty(entry) {
  if (!entry) return false;
  return (
    Object.keys(entry.answers || {}).length > 0 ||
    Object.values(entry.bookmarks || {}).some(Boolean) ||
    Object.values(entry.notes || {}).some((v) => typeof v === 'string' && v.trim().length > 0)
  );
}

/**
 * Non-destructive merge used once on initial login:
 * Cloud values win on same-question conflicts, while local-only answers/bookmarks/notes are preserved.
 */
export function mergeLocalAndCloudEntry(localEntry, cloudEntry) {
  const loc = normalizeQuizEntry(localEntry);
  const cld = normalizeQuizEntry(cloudEntry);
  return {
    answers: { ...loc.answers, ...cld.answers },
    bookmarks: { ...loc.bookmarks, ...cld.bookmarks },
    notes: { ...loc.notes, ...cld.notes },
  };
}

/**
 * Direct popup sign-in with zero prior awaits and no redirect fallback.
 */
export function signInWithGoogle() {
  return signInWithPopup(auth, googleProvider);
}

export async function signOutUser() {
  await signOut(auth);
}

export function subscribeAuthState(callback) {
  return onAuthStateChanged(auth, callback);
}

/**
 * Write a single quiz's progress (answers, bookmarks, notes) to Firestore.
 */
export async function saveQuizToCloud(uid, quizId, entry) {
  const normalized = normalizeQuizEntry(entry);
  const ref = doc(db, 'users', uid, 'quizzes', quizId);
  await setDoc(ref, {
    answers: normalized.answers,
    bookmarks: normalized.bookmarks,
    notes: normalized.notes,
    updatedAt: serverTimestamp(),
  });
}

/**
 * Write user UI preferences (theme, fontScale, autoNext) to Firestore.
 */
export async function savePreferencesToCloud(uid, prefs) {
  const ref = doc(db, 'users', uid, 'meta', 'preferences');
  await setDoc(
    ref,
    {
      theme: prefs.theme === 'dark' ? 'dark' : 'light',
      fontScale: Number(prefs.fontScale) || 1,
      autoNext: Boolean(prefs.autoNext),
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
}

/**
 * On initial login: fetch all cloud quiz documents & preferences, merge any non-empty
 * local progress into cloud without losing data, and return the merged maps.
 */
export async function syncInitialCloudState(uid, localQuizMap, localPrefs) {
  const quizzesCol = collection(db, 'users', uid, 'quizzes');
  const [quizzesSnap, prefsSnap] = await Promise.all([
    getDocs(quizzesCol),
    getDoc(doc(db, 'users', uid, 'meta', 'preferences')),
  ]);

  const cloudQuizzes = {};
  quizzesSnap.forEach((docSnap) => {
    cloudQuizzes[docSnap.id] = normalizeQuizEntry(docSnap.data());
  });

  const mergedQuizzes = {};
  const allIds = new Set([...Object.keys(localQuizMap), ...Object.keys(cloudQuizzes)]);
  const writes = [];

  for (const quizId of allIds) {
    const loc = normalizeQuizEntry(localQuizMap[quizId]);
    const cld = cloudQuizzes[quizId];

    if (!cld && isQuizEntryNonEmpty(loc)) {
      mergedQuizzes[quizId] = loc;
      writes.push(saveQuizToCloud(uid, quizId, loc));
    } else if (cld && isQuizEntryNonEmpty(loc)) {
      const merged = mergeLocalAndCloudEntry(loc, cld);
      mergedQuizzes[quizId] = merged;
      if (JSON.stringify(merged) !== JSON.stringify(cld)) {
        writes.push(saveQuizToCloud(uid, quizId, merged));
      }
    } else if (cld) {
      mergedQuizzes[quizId] = cld;
    } else {
      mergedQuizzes[quizId] = { answers: {}, bookmarks: {}, notes: {} };
    }
  }

  let resolvedPrefs = localPrefs;
  if (prefsSnap.exists()) {
    const data = prefsSnap.data();
    resolvedPrefs = {
      theme: data.theme === 'dark' ? 'dark' : 'light',
      fontScale:
        Number.isFinite(Number(data.fontScale)) &&
        Number(data.fontScale) >= 0.85 &&
        Number(data.fontScale) <= 1.3
          ? Number(data.fontScale)
          : localPrefs.fontScale,
      autoNext:
        typeof data.autoNext === 'boolean' ? data.autoNext : localPrefs.autoNext,
    };
  } else {
    writes.push(savePreferencesToCloud(uid, localPrefs));
  }

  if (writes.length > 0) {
    await Promise.all(writes);
  }

  return { mergedQuizzes, resolvedPrefs };
}

/**
 * Subscribe in real time to all quizzes and preferences for `uid`.
 */
export function subscribeToCloudData(uid, { onQuizzesChange, onPrefsChange, onError }) {
  const quizzesCol = collection(db, 'users', uid, 'quizzes');
  const prefsDoc = doc(db, 'users', uid, 'meta', 'preferences');

  const unsubQuizzes = onSnapshot(
    quizzesCol,
    (snapshot) => {
      if (snapshot.metadata.hasPendingWrites) return;
      const updates = {};
      snapshot.forEach((docSnap) => {
        updates[docSnap.id] = normalizeQuizEntry(docSnap.data());
      });
      onQuizzesChange(updates);
    },
    (err) => {
      if (onError) onError(err);
    }
  );

  const unsubPrefs = onSnapshot(
    prefsDoc,
    (docSnap) => {
      if (docSnap.metadata.hasPendingWrites || !docSnap.exists()) return;
      const data = docSnap.data();
      onPrefsChange({
        theme: data.theme === 'dark' ? 'dark' : 'light',
        fontScale:
          Number.isFinite(Number(data.fontScale)) &&
          Number(data.fontScale) >= 0.85 &&
          Number(data.fontScale) <= 1.3
            ? Number(data.fontScale)
            : 1,
        autoNext: Boolean(data.autoNext),
      });
    },
    (err) => {
      if (onError) onError(err);
    }
  );

  return () => {
    unsubQuizzes();
    unsubPrefs();
  };
}

/**
 * Translate Firebase Auth / Firestore error codes into clear Vietnamese messages with `error.code`.
 */
export function formatFirebaseError(err) {
  const code = err?.code || 'unknown';
  if (code === 'local/empty-account' || code === 'local/invalid-username') {
    return err.message;
  }
  if (
    code === 'auth/invalid-credential' ||
    code === 'auth/wrong-password' ||
    code === 'auth/user-not-found'
  ) {
    return `Sai tên tài khoản/email hoặc mật khẩu. Vui lòng kiểm tra lại (${code}).`;
  }
  if (code === 'auth/email-already-in-use') {
    return `Tên tài khoản hoặc email này đã tồn tại. Hãy chuyển sang tab Đăng nhập hoặc chọn tên khác (${code}).`;
  }
  if (code === 'auth/weak-password') {
    return `Mật khẩu quá ngắn, cần tối thiểu 6 ký tự (${code}).`;
  }
  if (code === 'auth/invalid-email') {
    return `Tên tài khoản hoặc email không hợp lệ (${code}).`;
  }
  if (code === 'auth/too-many-requests') {
    return `Thử sai quá nhiều lần. Vui lòng chờ vài phút rồi đăng nhập lại (${code}).`;
  }
  if (code === 'auth/popup-blocked') {
    return `Trình duyệt đang chặn cửa sổ bật lên (popup). Hãy cho phép popup trên thanh địa chỉ hoặc dùng Đăng nhập bằng Tài khoản & Mật khẩu ở trên (${code}).`;
  }
  if (code === 'auth/popup-closed-by-user') {
    return `Bạn đã đóng cửa sổ đăng nhập Google trước khi hoàn tất (${code}).`;
  }
  if (code === 'auth/cancelled-popup-request') {
    return `Yêu cầu đăng nhập trước đó đã bị hủy do mở nhiều cửa sổ cùng lúc (${code}).`;
  }
  if (code === 'auth/unauthorized-domain') {
    return `Tên miền hiện tại chưa được cấp phép trong Firebase Console → Authentication → Authorized domains (${code}).`;
  }
  if (code === 'auth/operation-not-allowed') {
    return `Phương thức đăng nhập này chưa được bật trong Firebase Console → Authentication → Sign-in method (${code}).`;
  }
  if (code === 'permission-denied' || code === 'firestore/permission-denied') {
    return `Firestore từ chối quyền đọc/ghi. Kiểm tra lại Firestore Rules cho users/{uid} (${code}).`;
  }
  if (code === 'auth/network-request-failed') {
    return `Lỗi kết nối mạng khi liên hệ Firebase. Dữ liệu vẫn được lưu trên máy (${code}).`;
  }
  return `${err?.message || 'Đăng nhập / đồng bộ Firebase thất bại'} (${code}).`;
}
