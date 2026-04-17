// 관리자 대시보드 — 요약 지표, 빠른 작업, 최근 주문, 하단 진입 카드 (데모 데이터)
import { Link } from 'react-router-dom'
import './AdminPage.css'

function IconCart() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M7 18c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zM1 2v2h2l3.6 7.59-1.35 2.45c-.15.28-.25.61-.25.96 0 1.1.9 2 2 2h12v-2H7.42c-.14 0-.25-.11-.25-.25l.03-.12L8.1 13h7.45c.75 0 1.41-.41 1.75-1.03L21.7 4H5.21l-.94-2H1zm16 16c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z"
      />
    </svg>
  )
}

function IconBox() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M20 8h-3V4H3c-1.1 0-2 .9-2 2v11h2c0 1.66 1.34 3 3 3s3-1.34 3-3h6c0 1.66 1.34 3 3 3s3-1.34 3-3h2v-5l-3-4zm-5 0V4h3l3 4h-6zm2 11c-.55 0-1-.45-1-1s.45-1 1-1 1 .45 1 1-.45 1-1 1zm-8-4H4V6h9v9zm6 4c-.55 0-1-.45-1-1s.45-1 1-1 1 .45 1 1-.45 1-1 1z"
      />
    </svg>
  )
}

function IconPeople() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z"
      />
    </svg>
  )
}

function IconTrend() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M16 6l2.29 2.29-4.88 4.88-4-4L2 16.59 3.41 18l6-6 4 4 6.3-6.29L22 12V6h-6z"
      />
    </svg>
  )
}

function IconEye() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zM12 17c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5zm0-8c-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3-1.34-3-3-3z"
      />
    </svg>
  )
}

function IconBarChart() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path fill="currentColor" d="M5 9.2h3V19H5V9.2zM10.6 5h2.8v14h-2.8V5zm5.6 8H19v6h-2.8v-6z" />
    </svg>
  )
}

function IconUser() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"
      />
    </svg>
  )
}

// 데모용 최근 주문 목록 (추후 API 연동 시 교체)
const RECENT_ORDERS = [
  {
    id: 'ORD-001234',
    customer: '김민수',
    date: '2026-04-10',
    status: 'processing',
    label: '처리중',
    price: '$219',
  },
  {
    id: 'ORD-001235',
    customer: '이지은',
    date: '2026-04-09',
    status: 'shipping',
    label: '배송중',
    price: '$89',
  },
  {
    id: 'ORD-001236',
    customer: '박서준',
    date: '2026-04-08',
    status: 'done',
    label: '배송완료',
    price: '$342',
  },
]

function AdminPage() {
  return (
    <div className="admin-page">
      <div className="admin-inner">
        {/* 상단: 브랜드 + ADMIN 뱃지, 쇼핑몰 복귀 */}
        <header className="admin-header">
          <div className="admin-brand">
            <Link to="/" className="admin-logo">
              CIDER
            </Link>
            <span className="admin-badge">ADMIN</span>
          </div>
          <Link to="/" className="admin-back">
            쇼핑몰로 돌아가기
          </Link>
        </header>

        {/* 대시보드 제목 */}
        <section className="admin-intro" aria-labelledby="admin-dashboard-title">
          <h1 id="admin-dashboard-title">관리자 대시보드</h1>
          <p>CIDER 쇼핑몰 관리 시스템에 오신 것을 환영합니다.</p>
        </section>

        {/* 요약 통계 4카드 */}
        <section className="admin-stats" aria-label="요약 통계">
          <article className="admin-stat-card">
            <div className="admin-stat-body">
              <p className="admin-stat-label">총 주문</p>
              <p className="admin-stat-value">1,234</p>
              <p className="admin-stat-trend">+12% from last month</p>
            </div>
            <div className="admin-stat-icon admin-stat-icon--cart" aria-hidden>
              <IconCart />
            </div>
          </article>
          <article className="admin-stat-card">
            <div className="admin-stat-body">
              <p className="admin-stat-label">총 상품</p>
              <p className="admin-stat-value">156</p>
              <p className="admin-stat-trend">+3% from last month</p>
            </div>
            <div className="admin-stat-icon admin-stat-icon--box" aria-hidden>
              <IconBox />
            </div>
          </article>
          <article className="admin-stat-card">
            <div className="admin-stat-body">
              <p className="admin-stat-label">총 고객</p>
              <p className="admin-stat-value">2,345</p>
              <p className="admin-stat-trend">+8% from last month</p>
            </div>
            <div className="admin-stat-icon admin-stat-icon--users" aria-hidden>
              <IconPeople />
            </div>
          </article>
          <article className="admin-stat-card">
            <div className="admin-stat-body">
              <p className="admin-stat-label">총 매출</p>
              <p className="admin-stat-value">$45,678</p>
              <p className="admin-stat-trend">+15% from last month</p>
            </div>
            <div className="admin-stat-icon admin-stat-icon--revenue" aria-hidden>
              <IconTrend />
            </div>
          </article>
        </section>

        {/* 빠른 작업 + 최근 주문 */}
        <div className="admin-mid">
          <section className="admin-panel" aria-labelledby="admin-quick-title">
            <h2 id="admin-quick-title" className="admin-panel-title">
              빠른 작업
            </h2>
            <div className="admin-actions">
              <Link to="/admin/products/register" className="admin-btn-primary">
                <span aria-hidden>+</span> 새 상품 등록
              </Link>
              <Link to="/admin/orders" className="admin-btn-outline">
                <IconEye />
                주문 관리
              </Link>
              <button type="button" className="admin-btn-outline">
                <IconBarChart />
                매출 분석
              </button>
              <button type="button" className="admin-btn-outline">
                <IconUser />
                고객 관리
              </button>
            </div>
          </section>

          <section className="admin-panel" aria-labelledby="admin-orders-title">
            <div className="admin-orders-head">
              <h2 id="admin-orders-title" className="admin-panel-title">
                최근 주문
              </h2>
              <Link to="/admin/orders" className="admin-link-all">
                전체보기
              </Link>
            </div>
            <ul className="admin-order-list">
              {RECENT_ORDERS.map((o) => (
                <li key={o.id} className="admin-order-row">
                  <div className="admin-order-left">
                    <p className="admin-order-id">{o.id}</p>
                    <p className="admin-order-sub">
                      {o.customer} · {o.date}
                    </p>
                  </div>
                  <div className="admin-order-right">
                    <span
                      className={`admin-order-status admin-order-status--${o.status}`}
                    >
                      {o.label}
                    </span>
                    <p className="admin-order-price">{o.price}</p>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        </div>

        {/* 하단 큰 진입 카드 */}
        <section className="admin-bottom" aria-label="관리 메뉴">
          <Link to="/admin/products" className="admin-big-card">
            <div className="admin-big-icon admin-big-icon--product" aria-hidden>
              <IconBox />
            </div>
            <h3>상품 관리</h3>
            <p>상품 등록, 수정, 삭제 및 재고 관리</p>
          </Link>
          <Link to="/admin/orders" className="admin-big-card">
            <div className="admin-big-icon admin-big-icon--orders" aria-hidden>
              <IconCart />
            </div>
            <h3>주문 관리</h3>
            <p>주문 조회, 상태 변경 및 배송 관리</p>
          </Link>
        </section>
      </div>
    </div>
  )
}

export default AdminPage
