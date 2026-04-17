// 상품 목록 — GET /api/products 조회, 검색·카테고리 필터, 삭제(관리자 토큰)
import { useCallback, useEffect, useMemo, useState } from 'react'
import { deleteProduct, fetchProducts } from '../../api/products.js'
import { getStoredAuthToken } from '../../api/users.js'
import './AdminProducts.css'

const CATEGORY_FILTER_OPTIONS = [
  { value: '', label: '전체 카테고리' },
  { value: '상의', label: '상의' },
  { value: '하의', label: '하의' },
  { value: '악세사리', label: '악세사리' },
]

function IconSearch() {
  return (
    <svg className="ap-list-search-icon" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M15.5 14h-.79l-.28-.27A6.471 6.471 0 0016 9.5 6.5 6.5 0 109.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"
      />
    </svg>
  )
}

function IconFilter() {
  return (
    <svg className="ap-list-filter-icon" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M10 18h4v-2h-4v2zM3 6v2h18V6H3zm3 7h12v-2H6v2z"
      />
    </svg>
  )
}

function IconEdit() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <path
        fill="currentColor"
        d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04c.39-.39.39-1.02 0-1.41l-2.34-2.34c-.39-.39-1.02-.39-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z"
      />
    </svg>
  )
}

function IconTrash() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <path
        fill="currentColor"
        d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"
      />
    </svg>
  )
}

const formatPrice = (n) => `₩${Number(n).toLocaleString('ko-KR')}`

function ProductThumb({ src }) {
  const [broken, setBroken] = useState(false)
  if (!src || broken) {
    return <span className="ap-list-thumb-fallback ap-list-thumb-fallback--show">—</span>
  }
  return (
    <img
      src={src}
      alt=""
      className="ap-list-thumb"
      onError={() => setBroken(true)}
    />
  )
}

function AdminProductListPage() {
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [currentPage, setCurrentPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [totalItems, setTotalItems] = useState(0)
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('')
  const [filterOpen, setFilterOpen] = useState(false)
  const [actionError, setActionError] = useState('')
  const [deletingId, setDeletingId] = useState(null)

  const loadList = useCallback(async (page = 1) => {
    setLoadError('')
    setLoading(true)
    try {
      const { items, pagination } = await fetchProducts(page)
      setProducts(items)
      setCurrentPage(pagination.page || page)
      setTotalPages(pagination.totalPages || 1)
      setTotalItems(pagination.totalItems || 0)
    } catch (e) {
      setLoadError(e.message || '목록을 불러오지 못했습니다.')
      setProducts([])
      setCurrentPage(1)
      setTotalPages(1)
      setTotalItems(0)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadList(currentPage)
  }, [loadList, currentPage])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return products.filter((p) => {
      if (categoryFilter && String(p.category) !== categoryFilter) return false
      if (!q) return true
      return String(p.name || '').toLowerCase().includes(q)
    })
  }, [products, search, categoryFilter])

  const handleDelete = async (id, name) => {
    const token = getStoredAuthToken()
    if (!token) {
      setActionError('로그인이 필요합니다. 관리자로 로그인 후 다시 시도해 주세요.')
      return
    }
    if (!window.confirm(`「${name}」상품을 삭제할까요?`)) return

    setActionError('')
    setDeletingId(id)
    try {
      await deleteProduct(id, token)
      const nextPage = products.length === 1 && currentPage > 1 ? currentPage - 1 : currentPage
      setCurrentPage(nextPage)
      await loadList(nextPage)
    } catch (e) {
      setActionError(e.message || '삭제에 실패했습니다.')
    } finally {
      setDeletingId(null)
    }
  }

  const handleEdit = () => {
    window.alert('상품 수정 화면은 준비 중입니다.')
  }

  const pageNumbers = useMemo(
    () => Array.from({ length: totalPages }, (_, i) => i + 1),
    [totalPages]
  )

  return (
    <div className="ap-list-page">
      {/* 검색 + 필터 바 */}
      <div className="ap-list-toolbar-card">
        <div className="ap-list-toolbar">
          <div className="ap-list-search-wrap">
            <IconSearch />
            <input
              type="search"
              className="ap-list-search-input"
              placeholder="상품명으로 검색..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="상품명 검색"
            />
          </div>
          <button
            type="button"
            className={`ap-list-filter-btn${filterOpen ? ' ap-list-filter-btn--active' : ''}`}
            onClick={() => setFilterOpen((o) => !o)}
            aria-expanded={filterOpen}
          >
            <IconFilter />
            필터
          </button>
        </div>
        {filterOpen ? (
          <div className="ap-list-filter-panel">
            <label className="ap-list-filter-label" htmlFor="ap-cat-filter">
              카테고리
            </label>
            <select
              id="ap-cat-filter"
              className="ap-list-filter-select"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
            >
              {CATEGORY_FILTER_OPTIONS.map((o) => (
                <option key={o.value || 'all'} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
        ) : null}
      </div>

      {actionError ? (
        <p className="ap-list-banner-error" role="alert">
          {actionError}
        </p>
      ) : null}

      {/* 테이블 */}
      <div className="ap-list-table-card">
        {loading ? (
          <p className="ap-list-empty">불러오는 중…</p>
        ) : loadError ? (
          <p className="ap-list-empty ap-list-empty--error">{loadError}</p>
        ) : filtered.length === 0 ? (
          <p className="ap-list-empty">
            {products.length === 0
              ? '등록된 상품이 없습니다. 상품 등록 탭에서 추가해 보세요.'
              : '조건에 맞는 상품이 없습니다.'}
          </p>
        ) : (
          <div className="ap-list-table-scroll">
            <table className="ap-list-table">
              <thead>
                <tr>
                  <th className="ap-list-th ap-list-th--img">이미지</th>
                  <th className="ap-list-th">상품명</th>
                  <th className="ap-list-th">카테고리</th>
                  <th className="ap-list-th ap-list-th--price">가격</th>
                  <th className="ap-list-th ap-list-th--action">액션</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((p) => (
                  <tr key={p._id}>
                    <td className="ap-list-td ap-list-td--img">
                      <div className="ap-list-thumb-wrap">
                        <ProductThumb src={p.image} />
                      </div>
                    </td>
                    <td className="ap-list-td ap-list-td--name">{p.name}</td>
                    <td className="ap-list-td">{p.category}</td>
                    <td className="ap-list-td ap-list-td--price">
                      <span className="ap-list-price-current">{formatPrice(p.price)}</span>
                    </td>
                    <td className="ap-list-td ap-list-td--action">
                      <div className="ap-list-actions">
                        <button
                          type="button"
                          className="ap-table-icon-btn ap-table-icon-btn--edit"
                          aria-label={`${p.name} 수정`}
                          onClick={handleEdit}
                        >
                          <IconEdit />
                        </button>
                        <button
                          type="button"
                          className="ap-table-icon-btn ap-table-icon-btn--delete"
                          aria-label={`${p.name} 삭제`}
                          disabled={deletingId === p._id}
                          onClick={() => handleDelete(p._id, p.name)}
                        >
                          <IconTrash />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {totalItems >= 3 ? (
        <nav className="ap-pagination" aria-label="상품 목록 페이지네이션">
          {pageNumbers.map((p) => (
            <button
              key={p}
              type="button"
              className={`ap-page-btn${p === currentPage ? ' ap-page-btn--active' : ''}`}
              onClick={() => setCurrentPage(p)}
              disabled={p === currentPage}
              aria-current={p === currentPage ? 'page' : undefined}
            >
              {p}
            </button>
          ))}
        </nav>
      ) : null}
    </div>
  )
}

export default AdminProductListPage
