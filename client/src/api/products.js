// 상품 API — 관리자 JWT 필요한 쓰기 요청
const DEFAULT_DEV_BACKEND = 'http://localhost:5000'

const apiRoot = () => {
  const fromEnv = (import.meta.env.VITE_API_BASE_URL ?? '').trim().replace(/\/$/, '')
  if (fromEnv) return fromEnv
  if (import.meta.env.DEV) return DEFAULT_DEV_BACKEND
  return ''
}

/**
 * 상품 목록 — GET /api/products?page=1 (인증 불필요)
 * @returns {Promise<{items:Array,pagination:object}>}
 */
export async function fetchProducts(page = 1) {
  const root = apiRoot()
  const safePage = Number.isInteger(Number(page)) && Number(page) > 0 ? Number(page) : 1
  const url = `${root}/api/products?page=${safePage}`

  const res = await fetch(url)
  const data = await res.json().catch(() => ({}))

  if (!res.ok) {
    const message = data.error || data.message || '상품 목록을 불러오지 못했습니다.'
    const err = new Error(message)
    err.status = res.status
    err.body = data
    throw err
  }

  if (Array.isArray(data)) {
    return {
      items: data,
      pagination: {
        page: safePage,
        limit: data.length || 2,
        totalItems: data.length,
        totalPages: 1,
      },
    }
  }

  return {
    items: Array.isArray(data?.items) ? data.items : [],
    pagination: {
      page: Number(data?.pagination?.page) || safePage,
      limit: Number(data?.pagination?.limit) || 2,
      totalItems: Number(data?.pagination?.totalItems) || 0,
      totalPages: Number(data?.pagination?.totalPages) || 1,
    },
  }
}

/**
 * 메인 화면용 전체 상품 — GET /api/products?all=true
 * @returns {Promise<Array>}
 */
export async function fetchAllProducts() {
  const root = apiRoot()
  const url = `${root}/api/products?all=true`

  const res = await fetch(url)
  const data = await res.json().catch(() => ({}))

  if (!res.ok) {
    const message = data.error || data.message || '상품 목록을 불러오지 못했습니다.'
    const err = new Error(message)
    err.status = res.status
    err.body = data
    throw err
  }

  if (Array.isArray(data)) return data
  return Array.isArray(data?.items) ? data.items : []
}

/**
 * 상품 단건 — GET /api/products/:id
 * @param {string} id
 */
export async function fetchProductById(id) {
  const root = apiRoot()
  const url = `${root}/api/products/${encodeURIComponent(id)}`

  const res = await fetch(url)
  const data = await res.json().catch(() => ({}))

  if (!res.ok) {
    const message = data.error || data.message || '상품 정보를 불러오지 못했습니다.'
    const err = new Error(message)
    err.status = res.status
    err.body = data
    throw err
  }

  return data
}

/**
 * 상품 삭제 — DELETE /api/products/:id (Bearer, admin)
 */
export async function deleteProduct(id, token) {
  const root = apiRoot()
  const url = `${root}/api/products/${encodeURIComponent(id)}`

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

/**
 * 상품 등록 — POST /api/products (Bearer, admin)
 * @param {object} body — sku, name, price, category, image, description?
 * @param {string} token
 */
export async function createProduct(body, token) {
  const root = apiRoot()
  const url = `${root}/api/products`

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
    const message = data.error || data.message || '상품 등록에 실패했습니다.'
    const err = new Error(message)
    err.status = res.status
    err.body = data
    throw err
  }

  return data
}
