import React, { useEffect, useRef, useState } from 'react';
import {
  Cloud,
  CloudOff,
  Loader2,
  LogOut,
  RefreshCw,
  ChevronDown,
  AlertCircle,
  X,
} from 'lucide-react';
import { signInWithPopup } from 'firebase/auth';
import { auth, googleProvider, formatFirebaseError } from '../utils/firebase';

function GoogleGIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.85-.08-1.68-.22-2.48H12v4.69h6.46a5.52 5.52 0 0 1-2.39 3.62v3.01h3.87c2.26-2.08 3.55-5.15 3.55-8.84z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.94-2.89l-3.87-3.01c-1.07.72-2.45 1.15-4.07 1.15-3.13 0-5.78-2.11-6.73-4.96H1.27v3.1A12 12 0 0 0 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29A7.18 7.18 0 0 1 4.9 12c0-.8.14-1.57.37-2.29V6.61H1.27A12 12 0 0 0 0 12c0 1.94.46 3.77 1.27 5.39l4-3.1z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.27 6.61l4 3.1C6.22 6.86 8.87 4.75 12 4.75z"
      />
    </svg>
  );
}

export default function AuthButton({
  user,
  authLoading,
  syncStatus, // 'idle' | 'syncing' | 'synced' | 'error'
  syncError,
  onSignedIn,
  onSignOut,
  onManualSync,
}) {
  const [open, setOpen] = useState(false);
  const [imgError, setImgError] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [signInError, setSignInError] = useState('');
  const wrapRef = useRef(null);

  useEffect(() => {
    setImgError(false);
    if (user) {
      setSignInError('');
      setSigningIn(false);
    }
  }, [user]);

  useEffect(() => {
    if (!open && !signInError) return undefined;
    const handleOutside = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const handleEsc = (e) => {
      if (e.key === 'Escape') {
        setOpen(false);
        setSignInError('');
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [open, signInError]);

  /**
   * Call signInWithPopup synchronously inside the click event with ZERO awaits beforehand
   * so browsers preserve user activation and do not block the popup.
   */
  const handleDirectPopupSignIn = () => {
    setSignInError('');
    setSigningIn(true);

    signInWithPopup(auth, googleProvider)
      .then((result) => {
        setSigningIn(false);
        setSignInError('');
        if (onSignedIn && result?.user) {
          onSignedIn(result.user);
        }
      })
      .catch((err) => {
        setSigningIn(false);
        setSignInError(formatFirebaseError(err));
      });
  };

  if (authLoading) {
    return (
      <button type="button" className="icon-btn auth-btn" disabled aria-label="Đang kiểm tra đăng nhập">
        <Loader2 size={14} className="spin" />
      </button>
    );
  }

  if (!user) {
    return (
      <div className="auth-menu-wrap" ref={wrapRef}>
        <button
          type="button"
          id="btn-google-signin"
          className="icon-btn auth-btn"
          onClick={handleDirectPopupSignIn}
          disabled={signingIn}
          title="Đăng nhập Google (cửa sổ popup) để đồng bộ Ghi chú, Đánh dấu và Tiến độ nhiều thiết bị"
        >
          {signingIn ? <Loader2 size={14} className="spin" /> : <GoogleGIcon />}
          <span className="tool-label">{signingIn ? 'Đang mở...' : 'Đăng nhập'}</span>
        </button>

        {signInError && (
          <div className="auth-error-popover" id="auth-error-popover" role="alert">
            <div className="auth-error-popover-head">
              <span className="auth-error-popover-title">
                <AlertCircle size={14} />
                Không thể đăng nhập Google
              </span>
              <button
                type="button"
                className="auth-error-close"
                onClick={() => setSignInError('')}
                aria-label="Đóng thông báo lỗi"
              >
                <X size={13} />
              </button>
            </div>
            <p className="auth-error-popover-body">{signInError}</p>
          </div>
        )}
      </div>
    );
  }

  const initial = (user.displayName || user.email || 'U').trim().charAt(0).toUpperCase();
  const statusLabel =
    syncStatus === 'syncing'
      ? 'Đang đồng bộ...'
      : syncStatus === 'error'
      ? 'Lỗi đồng bộ'
      : 'Đã đồng bộ thời gian thực';

  return (
    <div className="auth-menu-wrap" ref={wrapRef}>
      <button
        type="button"
        id="btn-user-menu"
        className={`icon-btn auth-avatar-btn ${open ? 'active' : ''}`}
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-haspopup="menu"
        title={`${user.displayName || user.email} · ${statusLabel}`}
      >
        <span className="auth-avatar-wrap">
          {user.photoURL && !imgError ? (
            <img
              src={user.photoURL}
              alt=""
              className="auth-avatar-img"
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
            />
          ) : (
            <span className="auth-avatar-fallback">{initial}</span>
          )}
          <span className={`sync-dot ${syncStatus}`} aria-label={statusLabel} />
        </span>
        <ChevronDown size={13} />
      </button>

      {open && (
        <div className="auth-dropdown" id="auth-dropdown" role="menu">
          <div className="auth-user-info">
            <div className="auth-user-name">{user.displayName || 'Tài khoản Google'}</div>
            <div className="auth-user-email">{user.email}</div>
          </div>

          <div className={`auth-sync-status ${syncStatus}`}>
            {syncStatus === 'syncing' ? (
              <Loader2 size={14} className="spin" />
            ) : syncStatus === 'error' ? (
              <CloudOff size={14} />
            ) : (
              <Cloud size={14} />
            )}
            <span>{statusLabel}</span>
          </div>

          {syncStatus === 'error' && syncError && (
            <p className="auth-sync-error-detail">{syncError}</p>
          )}

          <div className="auth-dropdown-actions">
            <button
              type="button"
              id="btn-force-sync"
              className="auth-action-item"
              onClick={onManualSync}
              disabled={syncStatus === 'syncing'}
            >
              <RefreshCw size={14} />
              <span>Đồng bộ ngay</span>
            </button>
            <button
              type="button"
              id="btn-google-signout"
              className="auth-action-item danger"
              onClick={() => {
                setOpen(false);
                onSignOut();
              }}
            >
              <LogOut size={14} />
              <span>Đăng xuất</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
