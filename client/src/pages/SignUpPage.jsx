// 회원가입 — 제출 시 signupUser()가 백엔드(로컬 기본 PORT 5000)로 POST /api/users 호출 → DB 저장
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { signupUser } from '../api/users.js'
import './SignUpPage.css'

// 비밀번호 규칙: 8자 이상, 영문·숫자·특수문자 포함
const PASSWORD_PATTERN = /^(?=.*[A-Za-z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/

function IconUser() {
  return (
    <svg className="signup-input-icon" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"
      />
    </svg>
  )
}

function IconMail() {
  return (
    <svg className="signup-input-icon" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M20 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z"
      />
    </svg>
  )
}

function IconLock() {
  return (
    <svg className="signup-input-icon" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm-6 9c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zm3.1-9H8.9V6c0-1.71 1.39-3.1 3.1-3.1 1.71 0 3.1 1.39 3.1 3.1v2z"
      />
    </svg>
  )
}

function IconEye({ open }) {
  return open ? (
    <svg className="signup-eye-icon" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zM12 17c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5zm0-8c-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3-1.34-3-3-3z"
      />
    </svg>
  ) : (
    <svg className="signup-eye-icon" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M12 7c2.76 0 5 2.24 5 5 0 .65-.13 1.26-.36 1.83l2.92 2.92c1.51-1.26 2.7-2.89 3.43-4.75-1.73-4.39-6-7.5-11-7.5-1.4 0-2.74.25-3.98.7l2.16 2.16C10.74 7.13 11.35 7 12 7zM2 4.27l2.28 2.28.46.46C3.08 8.3 1.78 10.02 1 12c1.73 4.39 6 7.5 11 7.5 1.55 0 3.03-.3 4.38-.84l.42.42L19.73 22 21 20.73 3.27 3 2 4.27zM7.53 9.8l1.55 1.55c-.05.29-.08.6-.08.91 0 2.76 2.24 5 5 5 .31 0 .62-.03.91-.08l1.55 1.55c-.67.33-1.41.53-2.46.53-2.76 0-5-2.24-5-5 0-1.05.2-1.79.53-2.46z"
      />
    </svg>
  )
}

function SignUpPage() {
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [passwordConfirm, setPasswordConfirm] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showPasswordConfirm, setShowPasswordConfirm] = useState(false)

  const [agreeAll, setAgreeAll] = useState(false)
  const [agreeTerms, setAgreeTerms] = useState(false)
  const [agreePrivacy, setAgreePrivacy] = useState(false)
  const [agreeMarketing, setAgreeMarketing] = useState(false)

  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  // 전체 동의 토글 시 하위 체크박스 일괄 반영
  const handleAgreeAll = (checked) => {
    setAgreeAll(checked)
    setAgreeTerms(checked)
    setAgreePrivacy(checked)
    setAgreeMarketing(checked)
  }

  // 개별 변경 시 전체 동의 상태 동기화
  const syncAgreeAll = (nextTerms, nextPrivacy, nextMarketing) => {
    setAgreeTerms(nextTerms)
    setAgreePrivacy(nextPrivacy)
    setAgreeMarketing(nextMarketing)
    setAgreeAll(nextTerms && nextPrivacy && nextMarketing)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    const trimmedName = name.trim()
    if (!trimmedName) {
      setError('이름을 입력해 주세요.')
      return
    }
    if (!PASSWORD_PATTERN.test(password)) {
      setError('비밀번호는 8자 이상이며 영문, 숫자, 특수문자를 포함해야 합니다.')
      return
    }
    if (password !== passwordConfirm) {
      setError('비밀번호가 일치하지 않습니다.')
      return
    }
    if (!agreeTerms || !agreePrivacy) {
      setError('필수 약관에 동의해 주세요.')
      return
    }

    // 서버 User 스키마 + createUser(req.body)와 동일한 필드
    const body = {
      email: email.trim(),
      name: trimmedName,
      password,
      user_type: 'customer',
    }

    setSubmitting(true)
    try {
      // routes: POST / → createUser → User.create → MongoDB 저장
      await signupUser(body)
      navigate('/', { replace: true, state: { signedUp: true } })
    } catch (err) {
      setError(err instanceof Error ? err.message : '서버에 연결할 수 없습니다.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="signup-page">
      <div className="signup-card">
        <header className="signup-header">
          <h1 className="signup-title">회원가입</h1>
          <p className="signup-subtitle">새로운 계정을 만들어 쇼핑을 시작하세요</p>
        </header>

        <form className="signup-form" onSubmit={handleSubmit} noValidate>
          <div className="signup-field">
            <label htmlFor="userName">이름</label>
            <div className="signup-input-wrap">
              <IconUser />
              <input
                id="userName"
                name="name"
                type="text"
                autoComplete="name"
                placeholder="홍길동"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="signup-field">
            <label htmlFor="email">이메일</label>
            <div className="signup-input-wrap">
              <IconMail />
              <input
                id="email"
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

          <div className="signup-field">
            <label htmlFor="password">비밀번호</label>
            <div className="signup-input-wrap">
              <IconLock />
              <input
                id="password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder="비밀번호를 입력하세요"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <button
                type="button"
                className="signup-eye-btn"
                aria-label={showPassword ? '비밀번호 숨기기' : '비밀번호 보기'}
                onClick={() => setShowPassword((v) => !v)}
              >
                <IconEye open={showPassword} />
              </button>
            </div>
            <p className="signup-hint">8자 이상, 영문, 숫자, 특수문자 포함</p>
          </div>

          <div className="signup-field">
            <label htmlFor="passwordConfirm">비밀번호 확인</label>
            <div className="signup-input-wrap">
              <IconLock />
              <input
                id="passwordConfirm"
                name="passwordConfirm"
                type={showPasswordConfirm ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder="비밀번호를 다시 입력하세요"
                value={passwordConfirm}
                onChange={(e) => setPasswordConfirm(e.target.value)}
                required
              />
              <button
                type="button"
                className="signup-eye-btn"
                aria-label={showPasswordConfirm ? '비밀번호 숨기기' : '비밀번호 보기'}
                onClick={() => setShowPasswordConfirm((v) => !v)}
              >
                <IconEye open={showPasswordConfirm} />
              </button>
            </div>
          </div>

          <div className="signup-divider" />

          <div
            className="signup-field signup-field-terms"
            role="group"
            aria-labelledby="signup-terms-label"
          >
            <span id="signup-terms-label" className="signup-label">
              약관 동의
            </span>
            <div className="signup-terms-inner">
              <label className="signup-check signup-check-master">
                <input
                  type="checkbox"
                  checked={agreeAll}
                  onChange={(e) => handleAgreeAll(e.target.checked)}
                />
                <span>전체 동의</span>
              </label>
              <div className="signup-check-row">
                <label className="signup-check signup-check-sub">
                  <input
                    type="checkbox"
                    checked={agreeTerms}
                    onChange={(e) =>
                      syncAgreeAll(e.target.checked, agreePrivacy, agreeMarketing)
                    }
                  />
                  <span>이용약관 동의 (필수)</span>
                </label>
                <button type="button" className="signup-view-link">
                  보기
                </button>
              </div>
              <div className="signup-check-row">
                <label className="signup-check signup-check-sub">
                  <input
                    type="checkbox"
                    checked={agreePrivacy}
                    onChange={(e) =>
                      syncAgreeAll(agreeTerms, e.target.checked, agreeMarketing)
                    }
                  />
                  <span>개인정보처리방침 동의 (필수)</span>
                </label>
                <button type="button" className="signup-view-link">
                  보기
                </button>
              </div>
              <label className="signup-check signup-check-sub signup-check-only">
                <input
                  type="checkbox"
                  checked={agreeMarketing}
                  onChange={(e) =>
                    syncAgreeAll(agreeTerms, agreePrivacy, e.target.checked)
                  }
                />
                <span>마케팅 정보 수신 동의 (선택)</span>
              </label>
            </div>
          </div>

          {error ? <p className="signup-error" role="alert">{error}</p> : null}

          <button type="submit" className="signup-submit" disabled={submitting}>
            {submitting ? '처리 중…' : '회원가입하기'}
          </button>

          <p className="signup-footer">
            이미 계정이 있으신가요?{' '}
            <Link to="/login" className="signup-back-link">
              로그인
            </Link>
            {' · '}
            <Link to="/" className="signup-back-link">
              메인
            </Link>
          </p>
        </form>
      </div>
    </div>
  )
}

export default SignUpPage
