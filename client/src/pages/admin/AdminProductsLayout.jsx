// 상품 관리 공통 레이아웃 — 상단 바, 탭, 하위 페이지(Outlet)
import { Link, Outlet, useLocation } from 'react-router-dom'
import './AdminProducts.css'

function IconBack() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path fill="currentColor" d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z" />
    </svg>
  )
}

function AdminProductsLayout() {
  const { pathname } = useLocation()
  const isRegister = pathname.includes('/register')

  return (
    <div className="ap-page">
      <header className="ap-topbar">
        <div className="ap-topbar-left">
          <Link to="/admin" className="ap-back" aria-label="관리자 대시보드로">
            <IconBack />
          </Link>
          <h1 className="ap-topbar-title">상품 관리</h1>
        </div>
        <Link to="/admin/products/register" className="ap-topbar-cta">
          + 새 상품 등록
        </Link>
      </header>

      <nav className="ap-tabs" aria-label="상품 관리 탭">
        <Link
          to="/admin/products"
          className={`ap-tab${!isRegister ? ' ap-tab--active' : ''}`}
        >
          상품 목록
        </Link>
        <Link
          to="/admin/products/register"
          className={`ap-tab${isRegister ? ' ap-tab--active' : ''}`}
        >
          상품 등록
        </Link>
      </nav>

      <div className="ap-outlet">
        <Outlet />
      </div>
    </div>
  )
}

export default AdminProductsLayout
