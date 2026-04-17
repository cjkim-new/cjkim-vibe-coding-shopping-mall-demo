// 주문 API — 결제 완료 후 주문 생성 + 내 주문 목록 조회
const DEFAULT_DEV_BACKEND = 'http://localhost:5000'

const apiRoot = () => {
  const fromEnv = (import.meta.env.VITE_API_BASE_URL ?? '').trim().replace(/\/$/, '')
  if (fromEnv) return fromEnv
  if (import.meta.env.DEV) return DEFAULT_DEV_BACKEND
  return ''
}

export async function completeOrderAfterPayment(body, token) {
  const root = apiRoot()
  const url = `${root}/api/orders/complete`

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
    const message = data.error || data.message || '주문 생성에 실패했습니다.'
    const err = new Error(message)
    err.status = res.status
    err.body = data
    throw err
  }

  return data
}

export async function fetchMyOrders(token) {
  const root = apiRoot()
  const res = await fetch(`${root}/api/orders/my`, {
    headers: { Authorization: `Bearer ${token}` },
  })

  const data = await res.json().catch(() => ({}))

  if (!res.ok) {
    throw new Error(data.message || '주문 목록을 불러오지 못했습니다.')
  }

  return data.orders || []
}

export async function fetchAllOrders(token) {
  const root = apiRoot()
  const res = await fetch(`${root}/api/orders`, {
    headers: { Authorization: `Bearer ${token}` },
  })

  const data = await res.json().catch(() => ({}))

  if (!res.ok) {
    throw new Error(data.message || '주문 목록을 불러오지 못했습니다.')
  }

  return data.orders || []
}

export async function updateOrderStatus(orderId, status, token) {
  const root = apiRoot()
  const res = await fetch(`${root}/api/orders/${orderId}/status`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ status }),
  })

  const data = await res.json().catch(() => ({}))

  if (!res.ok) {
    throw new Error(data.message || '상태 변경에 실패했습니다.')
  }

  return data
}

export async function fetchOrderTracking(orderId, token) {
  const root = apiRoot()
  const res = await fetch(`${root}/api/orders/${orderId}/tracking`, {
    headers: { Authorization: `Bearer ${token}` },
  })

  const data = await res.json().catch(() => ({}))

  if (!res.ok) {
    throw new Error(data.message || '배송 조회에 실패했습니다.')
  }

  return data.order
}
