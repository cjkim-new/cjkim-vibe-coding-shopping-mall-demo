// 유저 API — 회원가입 시 백엔드 POST /api/users → MongoDB 저장
// DEV: Vite 포트(5173·5174 등)가 아니라 백엔드(기본 5000)로 직접 요청 (CORS는 서버에서 허용)
// PROD: VITE_API_BASE_URL 없으면 같은 오리진 상대 경로 /api/users
const DEFAULT_DEV_BACKEND = 'http://localhost:5000'

// LoginPage 와 동일 키 — localStorage 또는 sessionStorage
export const AUTH_TOKEN_KEY = 'auth_token'

export const getStoredAuthToken = () =>
  localStorage.getItem(AUTH_TOKEN_KEY) || sessionStorage.getItem(AUTH_TOKEN_KEY) || null

// 로그아웃 — 양쪽 저장소에서 토큰 제거
export const clearStoredAuthToken = () => {
  try {
    localStorage.removeItem(AUTH_TOKEN_KEY)
    sessionStorage.removeItem(AUTH_TOKEN_KEY)
  } catch {
    /* ignore */
  }
}

const apiRoot = () => {
  const fromEnv = (import.meta.env.VITE_API_BASE_URL ?? '').trim().replace(/\/$/, '')
  if (fromEnv) return fromEnv
  if (import.meta.env.DEV) return DEFAULT_DEV_BACKEND
  return ''
}

/**
 * 회원가입 — 서버 User.create 와 동일한 body (email, name, password, user_type 등)
 * @returns {Promise<object>} 생성된 유저(JSON, password 제외)
 */
export async function signupUser(body) {
  const root = apiRoot()
  const url = `${root}/api/users`

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })

  const data = await res.json().catch(() => ({}))

  if (!res.ok) {
    const message = data.error || data.message || '회원가입에 실패했습니다.'
    const err = new Error(message)
    err.status = res.status
    err.body = data
    throw err
  }

  return data
}

/**
 * 로그인 — POST /api/users/login → JWT 및 user 반환
 */
export async function loginUser(body) {
  const root = apiRoot()
  const url = `${root}/api/users/login`

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })

  const data = await res.json().catch(() => ({}))

  if (!res.ok) {
    const message = data.error || data.message || '로그인에 실패했습니다.'
    const err = new Error(message)
    err.status = res.status
    err.body = data
    throw err
  }

  return data
}

/**
 * 로그인 토큰으로 현재 유저 — GET /api/users/me
 */
export async function fetchCurrentUser(token) {
  const root = apiRoot()
  const url = `${root}/api/users/me`

  const res = await fetch(url, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })

  const data = await res.json().catch(() => ({}))

  if (!res.ok) {
    const message = data.error || data.message || '사용자 정보를 불러오지 못했습니다.'
    const err = new Error(message)
    err.status = res.status
    err.body = data
    throw err
  }

  return data
}
