// 장바구니 API — 인증 사용자 전용
const DEFAULT_DEV_BACKEND = 'http://localhost:5000'

const apiRoot = () => {
  const fromEnv = (import.meta.env.VITE_API_BASE_URL ?? '').trim().replace(/\/$/, '')
  if (fromEnv) return fromEnv
  if (import.meta.env.DEV) return DEFAULT_DEV_BACKEND
  return ''
}

// GET /api/cart
export async function fetchMyCart(token) {
  const root = apiRoot()
  const url = `${root}/api/cart`

  const res = await fetch(url, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })
  const data = await res.json().catch(() => ({}))

  if (!res.ok) {
    const message = data.error || data.message || '장바구니를 불러오지 못했습니다.'
    const err = new Error(message)
    err.status = res.status
    err.body = data
    throw err
  }
  return data
}

// POST /api/cart/items
export async function addCartItem(body, token) {
  const root = apiRoot()
  const url = `${root}/api/cart/items`

  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(body),
  })
  const data = await res.json().catch(() => ({}))

  if (!res.ok) {
    const message = data.error || data.message || '장바구니 추가에 실패했습니다.'
    const err = new Error(message)
    err.status = res.status
    err.body = data
    throw err
  }
  return data
}

// PUT /api/cart/items/:productId
export async function updateCartItemQuantity(productId, quantity, token) {
  const root = apiRoot()
  const url = `${root}/api/cart/items/${encodeURIComponent(productId)}`

  const res = await fetch(url, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ quantity }),
  })
  const data = await res.json().catch(() => ({}))

  if (!res.ok) {
    const message = data.error || data.message || '수량 변경에 실패했습니다.'
    const err = new Error(message)
    err.status = res.status
    err.body = data
    throw err
  }
  return data
}

// DELETE /api/cart/items/:productId
export async function removeCartItem(productId, token) {
  const root = apiRoot()
  const url = `${root}/api/cart/items/${encodeURIComponent(productId)}`

  const res = await fetch(url, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })
  const data = await res.json().catch(() => ({}))

  if (!res.ok) {
    const message = data.error || data.message || '상품 삭제에 실패했습니다.'
    const err = new Error(message)
    err.status = res.status
    err.body = data
    throw err
  }
  return data
}
