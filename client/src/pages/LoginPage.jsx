// 로그인 화면 — 유효 토큰이 있으면 메인으로 이동, 아니면 폼 표시
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AUTH_TOKEN_KEY, fetchCurrentUser, getStoredAuthToken, loginUser } from '../api/users.js'
import './LoginPage.css'

function IconMail() {
  return (
    <svg className="login-input-icon" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M20 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z"
      />
    </svg>
  )
}

function IconLock() {
  return (
    <svg className="login-input-icon" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm-6 9c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zm3.1-9H8.9V6c0-1.71 1.39-3.1 3.1-3.1 1.71 0 3.1 1.39 3.1 3.1v2z"
      />
    </svg>
  )
}

function IconEye({ open }) {
  return open ? (
    <svg className="login-eye-icon" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zM12 17c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5zm0-8c-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3-1.34-3-3-3z"
      />
    </svg>
  ) : (
    <svg className="login-eye-icon" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M12 7c2.76 0 5 2.24 5 5 0 .65-.13 1.26-.36 1.83l2.92 2.92c1.51-1.26 2.7-2.89 3.43-4.75-1.73-4.39-6-7.5-11-7.5-1.4 0-2.74.25-3.98.7l2.16 2.16C10.74 7.13 11.35 7 12 7zM2 4.27l2.28 2.28.46.46C3.08 8.3 1.78 10.02 1 12c1.73 4.39 6 7.5 11 7.5 1.55 0 3.03-.3 4.38-.84l.42.42L19.73 22 21 20.73 3.27 3 2 4.27zM7.53 9.8l1.55 1.55c-.05.29-.08.6-.08.91 0 2.76 2.24 5 5 5 .31 0 .62-.03.91-.08l1.55 1.55c-.67.33-1.41.53-2.46.53-2.76 0-5-2.24-5-5 0-1.05.2-1.79.53-2.46z"
      />
    </svg>
  )
}

function IconGoogle() {
  return (
    <svg className="login-social-icon" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
    </svg>
  )
}

function IconFacebook() {
  return (
    <svg className="login-social-icon login-social-icon--fb" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#1877F2"
        d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"
      />
    </svg>
  )
}

function IconApple() {
  return (
    <svg className="login-social-icon login-social-icon--apple" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M17.05 20.28c-.98.95-2.05.8-3.08.35-1.09-.46-2.09-.48-3.24 0-1.44.62-2.2.44-3.06-.35C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.54 4.09l.01-.01zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z"
      />
    </svg>
  )
}

function LoginPage() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  // 기본 체크: 토큰을 localStorage에 두어 브라우저 재실행 후에도 유지
  const [rememberMe, setRememberMe] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  // 진입 시 토큰으로 /api/users/me 검증 중이면 폼 대신 짧은 대기 UI
  const [sessionGate, setSessionGate] = useState(true)

  useEffect(() => {
    let cancelled = false

    const redirectIfLoggedIn = async () => {
      const token = getStoredAuthToken()
      if (!token) {
        if (!cancelled) setSessionGate(false)
        return
      }

      try {
        await fetchCurrentUser(token)
        if (!cancelled) {
          navigate('/', { replace: true })
        }
      } catch {
        if (!cancelled) setSessionGate(false)
      }
    }

    redirectIfLoggedIn()
    return () => {
      cancelled = true
    }
  }, [navigate])

  // 로그인 유지 체크: localStorage(auth_token) / 미체크: sessionStorage만 (같은 키)
  const persistToken = (token) => {
    try {
      localStorage.removeItem(AUTH_TOKEN_KEY)
      sessionStorage.removeItem(AUTH_TOKEN_KEY)
      if (rememberMe) {
        localStorage.setItem(AUTH_TOKEN_KEY, token)
      } else {
        sessionStorage.setItem(AUTH_TOKEN_KEY, token)
      }
    } catch (e) {
      console.warn('토큰 저장 실패:', e)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      const data = await loginUser({
        email: email.trim(),
        password,
      })
      if (data.token) {
        persistToken(data.token)
      }
      navigate('/', { replace: true, state: { loggedIn: true } })
    } catch (err) {
      setError(err instanceof Error ? err.message : '로그인에 실패했습니다.')
    } finally {
      setSubmitting(false)
    }
  }

  if (sessionGate) {
    return (
      <div className="login-page login-page--gate">
        <p className="login-gate-text">로그인 정보 확인 중…</p>
      </div>
    )
  }

  return (
    <div className="login-page">
      <div className="login-card">
        <header className="login-header">
          <h1 className="login-title">로그인</h1>
          <p className="login-subtitle">계정에 로그인하여 쇼핑을 시작하세요</p>
        </header>

        <form className="login-form" onSubmit={handleSubmit} noValidate>
          <div className="login-field">
            <label htmlFor="login-email">이메일</label>
            <div className="login-input-wrap">
              <IconMail />
              <input
                id="login-email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="your@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="login-field">
            <label htmlFor="login-password">비밀번호</label>
            <div className="login-input-wrap">
              <IconLock />
              <input
                id="login-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="비밀번호를 입력하세요"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <button
                type="button"
                className="login-eye-btn"
                aria-label={showPassword ? '비밀번호 숨기기' : '비밀번호 보기'}
                onClick={() => setShowPassword((v) => !v)}
              >
                <IconEye open={showPassword} />
              </button>
            </div>
          </div>

          <div className="login-options">
            <label className="login-remember">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
              />
              <span>로그인 상태 유지</span>
            </label>
            <button type="button" className="login-link-btn">
              비밀번호 찾기
            </button>
          </div>

          <p className="login-storage-hint">
            {rememberMe
              ? '토큰은 Local storage의 auth_token에 저장됩니다.'
              : '체크 해제 시 Session storage에만 저장됩니다. DevTools → Application → Session Storage를 확인하세요.'}
          </p>

          {error ? (
            <p className="login-error" role="alert">
              {error}
            </p>
          ) : null}

          <button type="submit" className="login-submit" disabled={submitting}>
            {submitting ? '처리 중…' : '로그인'}
          </button>
        </form>

        <div className="login-divider-or">
          <span className="login-divider-line" />
          <span className="login-divider-text">또는</span>
          <span className="login-divider-line" />
        </div>

        <div className="login-social">
          <button type="button" className="login-social-btn login-social-btn--outline">
            <IconGoogle />
            Google로 로그인
          </button>
          <button type="button" className="login-social-btn login-social-btn--outline">
            <IconFacebook />
            Facebook으로 로그인
          </button>
          <button type="button" className="login-social-btn login-social-btn--apple">
            <IconApple />
            Apple로 로그인
          </button>
        </div>

        <p className="login-footer">
          아직 계정이 없으신가요?{' '}
          <Link to="/signup" className="login-footer-link">
            회원가입
          </Link>
        </p>
      </div>
    </div>
  )
}

export default LoginPage
