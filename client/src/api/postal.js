// 우편번호 검색 API — 서버 프록시(/api/postal/search) 호출
const DEFAULT_DEV_BACKEND = 'http://localhost:5000'

const apiRoot = () => {
  const fromEnv = (import.meta.env.VITE_API_BASE_URL ?? '').trim().replace(/\/$/, '')
  if (fromEnv) return fromEnv
  if (import.meta.env.DEV) return DEFAULT_DEV_BACKEND
  return ''
}

export async function searchPostalAddress(query, page = 1, perPage = 10) {
  const keyword = String(query || '').trim()
  if (!keyword) {
    return {
      items: [],
      pagination: { currentPage: 1, totalPage: 1, totalCount: 0, countPerPage: perPage },
    }
  }

  const root = apiRoot()
  const safePage = Number.isInteger(Number(page)) && Number(page) > 0 ? Number(page) : 1
  const safePerPage =
    Number.isInteger(Number(perPage)) && Number(perPage) > 0 ? Math.min(Number(perPage), 50) : 10
  const url = `${root}/api/postal/search?query=${encodeURIComponent(keyword)}&perPage=${safePerPage}&page=${safePage}&_=${Date.now()}`
  const res = await fetch(url)
  const data = await res.json().catch(() => ({}))

  if (!res.ok) {
    const message = data.error || data.message || '주소 검색에 실패했습니다.'
    const err = new Error(message)
    err.status = res.status
    err.body = data
    throw err
  }

  return {
    items: Array.isArray(data?.items) ? data.items : [],
    pagination: {
      currentPage: Number(data?.pagination?.currentPage) || safePage,
      totalPage: Number(data?.pagination?.totalPage) || 1,
      totalCount: Number(data?.pagination?.totalCount) || 0,
      countPerPage: Number(data?.pagination?.countPerPage) || safePerPage,
    },
  }
}
