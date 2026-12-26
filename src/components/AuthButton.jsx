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
  LogIn,
  Eye,
  EyeOff,
  User,
  Lock,
} from 'lucide-react';
import { signInWithPopup } from 'firebase/auth';
import {
  auth,
  googleProvider,
  signInWithAccount,
  registerWithAccount,
  formatDisplayAccount,
  formatAccountSubtitle,
  formatFirebaseError,
} from '../utils/firebase';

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
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [authTab, setAuthTab] = useState('login'); // 'login' | 'register'
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [formError, setFormError] = useState('');
  const [imgError, setImgError] = useState(false);

  const wrapRef = useRef(null);
  const identifierInputRef = useRef(null);

  useEffect(() => {
    setImgError(false);
    if (user) {
      setModalOpen(false);
      setFormError('');
      setSubmitting(false);
      setGoogleBusy(false);
      setPassword('');
    }
  }, [user]);

  useEffect(() => {
    if (modalOpen) {
      const t = setTimeout(() => identifierInputRef.current?.focus(), 40);
      return () => clearTimeout(t);
    }
    setFormError('');
    setPassword('');
    setShowPassword(false);
    return undefined;
  }, [modalOpen]);

  useEffect(() => {
    if (!dropdownOpen && !modalOpen) return undefined;
    const handleOutside = (e) => {
      if (dropdownOpen && wrapRef.current && !wrapRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    };
    const handleEsc = (e) => {
      if (e.key === 'Escape') {
        setDropdownOpen(false);
        setModalOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [dropdownOpen, modalOpen]);

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    setSubmitting(true);
    try {
      const signedInUser =
        authTab === 'login'
          ? await signInWithAccount(identifier, password)
          : await registerWithAccount(identifier, password);
      setSubmitting(false);
      setModalOpen(false);
      if (onSignedIn && signedInUser) {
        onSignedIn(signedInUser);
      }
    } catch (err) {
      setSubmitting(false);
      setFormError(formatFirebaseError(err));
    }
  };

  /**
   * Direct synchronous signInWithPopup inside onClick (zero awaits beforehand).
   */
  const handleDirectGoogleSignIn = () => {
    setFormError('');
    setGoogleBusy(true);
    signInWithPopup(auth, googleProvider)
      .then((result) => {
        setGoogleBusy(false);
        setModalOpen(false);
        if (onSignedIn && result?.user) {
          onSignedIn(result.user);
        }
      })
      .catch((err) => {
        setGoogleBusy(false);
        setFormError(formatFirebaseError(err));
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
      <>
        <button
          type="button"
          id="btn-open-auth-modal"
          className="icon-btn auth-btn"
          onClick={() => {
            setAuthTab('login');
            setModalOpen(true);
          }}
          title="Đăng nhập hoặc tạo tài khoản để đồng bộ tiến độ, ghi chú và đánh dấu nhiều thiết bị"
        >
          <LogIn size={15} />
          <span className="tool-label">Đăng nhập</span>
        </button>

        {modalOpen && (
          <div
            className="auth-modal-backdrop"
            id="auth-modal-backdrop"
            onMouseDown={(e) => {
              if (e.target === e.currentTarget) setModalOpen(false);
            }}
          >
            <div
              className="auth-modal"
              id="auth-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="auth-modal-title"
            >
              <div className="auth-modal-header">
                <div>
                  <h2 className="auth-modal-title" id="auth-modal-title">
                    Đồng bộ tiến độ học tập
                  </h2>
                  <p className="auth-modal-subtitle">
                    Lưu Ghi chú, Đánh dấu và câu đã làm theo thời gian thực giữa điện thoại &amp; máy tính.
                  </p>
                </div>
                <button
                  type="button"
                  id="btn-close-auth-modal"
                  className="auth-modal-close"
                  onClick={() => setModalOpen(false)}
                  aria-label="Đóng hộp thoại đăng nhập"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="auth-modal-tabs" role="tablist">
                <button
                  type="button"
                  role="tab"
                  id="auth-tab-login"
                  aria-selected={authTab === 'login'}
                  className={`auth-modal-tab ${authTab === 'login' ? 'active' : ''}`}
                  onClick={() => {
                    setAuthTab('login');
                    setFormError('');
                  }}
                >
                  Đăng nhập
                </button>
                <button
                  type="button"
                  role="tab"
                  id="auth-tab-register"
                  aria-selected={authTab === 'register'}
                  className={`auth-modal-tab ${authTab === 'register' ? 'active' : ''}`}
                  onClick={() => {
                    setAuthTab('register');
                    setFormError('');
                  }}
                >
                  Tạo tài khoản
                </button>
              </div>

              <form className="auth-modal-form" onSubmit={handleFormSubmit} noValidate>
                <div className="auth-field">
                  <label htmlFor="auth-identifier-input" className="auth-field-label">
                    Tên tài khoản hoặc Email
                  </label>
                  <div className="auth-input-wrap">
                    <User size={15} className="auth-input-icon" />
                    <input
                      ref={identifierInputRef}
                      id="auth-identifier-input"
                      type="text"
                      className="auth-input"
                      autoComplete="username"
                      placeholder="VD: linh2026 hoặc email@gmail.com"
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      disabled={submitting || googleBusy}
                    />
                  </div>
                  <span className="auth-field-hint">
                    Có thể gõ tên ngắn không cần <code>@</code> (tự động gắn <code>@medquiz.app</code>).
                  </span>
                </div>

                <div className="auth-field">
                  <label htmlFor="auth-password-input" className="auth-field-label">
                    Mật khẩu
                  </label>
                  <div className="auth-input-wrap">
                    <Lock size={15} className="auth-input-icon" />
                    <input
                      id="auth-password-input"
                      type={showPassword ? 'text' : 'password'}
                      className="auth-input has-trailing"
                      autoComplete={authTab === 'login' ? 'current-password' : 'new-password'}
                      placeholder="Nhập mật khẩu..."
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      disabled={submitting || googleBusy}
                    />
                    <button
                      type="button"
                      id="btn-toggle-password"
                      className="auth-eye-btn"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                      title={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                    >
                      {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </div>
                  <span className="auth-field-hint">Tối thiểu 6 ký tự.</span>
                </div>

                {formError && (
                  <div className="auth-modal-error" id="auth-modal-error" role="alert">
                    <AlertCircle size={15} style={{ flexShrink: 0, marginTop: '2px' }} />
                    <span>{formError}</span>
                  </div>
                )}

                <button
                  type="submit"
                  id="btn-auth-submit"
                  className="btn btn-primary auth-submit-btn"
                  disabled={submitting || googleBusy}
                >
                  {submitting ? (
                    <>
                      <Loader2 size={15} className="spin" />
                      <span>{authTab === 'login' ? 'Đang đăng nhập...' : 'Đang tạo tài khoản...'}</span>
                    </>
                  ) : (
                    <span>{authTab === 'login' ? 'Đăng nhập' : 'Tạo tài khoản'}</span>
                  )}
                </button>
              </form>

              <div className="auth-divider">
                <span>hoặc</span>
              </div>

              <div className="auth-google-section">
                <button
                  type="button"
                  id="btn-google-signin"
                  className="btn btn-secondary auth-google-btn"
                  onClick={handleDirectGoogleSignIn}
                  disabled={submitting || googleBusy}
                >
                  {googleBusy ? <Loader2 size={15} className="spin" /> : <GoogleGIcon />}
                  <span>{googleBusy ? 'Đang mở cửa sổ Google...' : 'Hoặc đăng nhập bằng Google'}</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </>
    );
  }

  const displayAccount = formatDisplayAccount(user);
  const subtitleAccount = formatAccountSubtitle(user);
  const initial = displayAccount.charAt(0).toUpperCase() || 'U';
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
        className={`icon-btn auth-avatar-btn ${dropdownOpen ? 'active' : ''}`}
        onClick={() => setDropdownOpen((prev) => !prev)}
        aria-expanded={dropdownOpen}
        aria-haspopup="menu"
        title={`${displayAccount} · ${statusLabel}`}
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
        <span className="auth-short-name tool-label">{displayAccount}</span>
        <ChevronDown size={13} />
      </button>

      {dropdownOpen && (
        <div className="auth-dropdown" id="auth-dropdown" role="menu">
          <div className="auth-user-info">
            <div className="auth-user-name">{displayAccount}</div>
            {subtitleAccount && subtitleAccount !== displayAccount && (
              <div className="auth-user-email">{subtitleAccount}</div>
            )}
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
                setDropdownOpen(false);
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
