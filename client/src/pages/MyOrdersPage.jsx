import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import TopNav from '../components/TopNav.jsx'
import { fetchMyOrders } from '../api/orders.js'
import { getStoredAuthToken } from '../api/users.js'
import './MyOrdersPage.css'

const formatPrice = (n) => `₩${Number(n || 0).toLocaleString('ko-KR')}`

const formatDate = (dateStr) => {
  try {
    const d = new Date(dateStr)
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  } catch {
    return '-'
  }
}

const STATUS_MAP = {
  pending: { label: '주문확인', className: 'mop-badge--confirmed' },
  paid: { label: '주문확인', className: 'mop-badge--confirmed' },
  preparing: { label: '상품준비중', className: 'mop-badge--processing' },
  shipping_started: { label: '배송시작', className: 'mop-badge--ship-start' },
  shipped: { label: '배송중', className: 'mop-badge--shipping' },
  delivered: { label: '배송완료', className: 'mop-badge--delivered' },
  cancelled: { label: '주문취소', className: 'mop-badge--cancelled' },
}

const TAB_FILTERS = [
  { key: 'all', label: '전체' },
  { key: 'confirmed', label: '주문확인', statuses: ['pending', 'paid'] },
  { key: 'preparing', label: '상품준비중', statuses: ['preparing'] },
  { key: 'ship_start', label: '배송시작', statuses: ['shipping_started'] },
  { key: 'shipping', label: '배송중', statuses: ['shipped'] },
  { key: 'done', label: '배송완료', statuses: ['delivered'] },
  { key: 'cancelled', label: '주문취소', statuses: ['cancelled'] },
]

const estimateDelivery = (order) => {
  const fee = order.pricing?.shippingFee ?? 0
  const base = new Date(order.createdAt || Date.now())
  if (fee >= 25000) {
    base.setDate(base.getDate() + 1)
    return formatDate(base)
  }
  if (fee >= 15000) {
    const start = new Date(base)
    start.setDate(start.getDate() + 2)
    const end = new Date(base)
    end.setDate(end.getDate() + 3)
    return `${formatDate(start)} ~ ${formatDate(end)}`
  }
  const start = new Date(base)
  start.setDate(start.getDate() + 5)
  const end = new Date(base)
  end.setDate(end.getDate() + 7)
  return `${formatDate(start)} ~ ${formatDate(end)}`
}

const statusMessage = (order) => {
  const s = order.status
  if (s === 'delivered') return `배송 완료: ${formatDate(order.updatedAt)}`
  if (s === 'shipped') return `배송 중입니다. 예상 도착일: ${estimateDelivery(order)}`
  if (s === 'cancelled') return '주문이 취소되었습니다.'
  return `주문을 처리 중입니다. 예상 배송일: ${estimateDelivery(order)}`
}

const statusIcon = (status) => {
  if (status === 'delivered') return '✅'
  if (status === 'shipped') return '🚚'
  if (status === 'cancelled') return '❌'
  return '⏳'
}

function MyOrdersPage() {
  const navigate = useNavigate()
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [activeTab, setActiveTab] = useState('all')

  useEffect(() => {
    const token = getStoredAuthToken()
    if (!token) {
      setError('로그인 후 주문 내역을 확인할 수 있습니다.')
      setLoading(false)
      return
    }
    fetchMyOrders(token)
      .then((list) => setOrders(list))
      .catch((e) => setError(e.message || '주문 목록을 불러오지 못했습니다.'))
      .finally(() => setLoading(false))
  }, [])

  const filteredOrders =
    activeTab === 'all'
      ? orders
      : orders.filter((o) => {
          const tab = TAB_FILTERS.find((t) => t.key === activeTab)
          return tab?.statuses?.includes(o.status)
        })

  return (
    <div className="home-layout">
      <TopNav />
      <main className="my-orders-page">
        <header className="mop-header">
          <button className="mop-back" onClick={() => navigate(-1)} aria-label="뒤로가기">
            ←
          </button>
          <h1>주문 내역</h1>
        </header>

        <nav className="mop-tabs">
          {TAB_FILTERS.map((tab) => {
            const count =
              tab.key === 'all'
                ? orders.length
                : orders.filter((o) => tab.statuses?.includes(o.status)).length
            return (
              <button
                key={tab.key}
                className={`mop-tab ${activeTab === tab.key ? 'mop-tab--active' : ''}`}
                onClick={() => setActiveTab(tab.key)}
              >
                {tab.label}
                <span className="mop-tab-count">{count}</span>
              </button>
            )
          })}
        </nav>

        {loading ? <p className="mop-msg">불러오는 중…</p> : null}
        {error ? <p className="mop-msg mop-msg--error">{error}</p> : null}

        {!loading && !error && filteredOrders.length === 0 ? (
          <p className="mop-msg">주문 내역이 없습니다.</p>
        ) : null}

        <div className="mop-list">
          {filteredOrders.map((order) => {
            const badge = STATUS_MAP[order.status] || STATUS_MAP.pending
            return (
              <article key={order._id} className="mop-card">
                <div className="mop-card-head">
                  <div>
                    <h2 className="mop-order-number">
                      {statusIcon(order.status)} 주문 #{order.orderNumber}
                    </h2>
                    <span className="mop-order-date">주문일: {formatDate(order.createdAt)}</span>
                  </div>
                  <div className="mop-card-head-right">
                    <span className={`mop-badge ${badge.className}`}>{badge.label}</span>
                    <span className="mop-card-total">{formatPrice(order.pricing?.total)}</span>
                  </div>
                </div>

                <ul className="mop-items">
                  {(order.items || []).map((item, idx) => (
                    <li key={`${item.sku}-${idx}`} className="mop-item">
                      <div className="mop-item-thumb-wrap">
                        {item.image ? (
                          <img src={item.image} alt="" className="mop-item-thumb" />
                        ) : (
                          <div className="mop-item-thumb mop-item-thumb--empty" />
                        )}
                      </div>
                      <div className="mop-item-info">
                        <strong>{item.name}</strong>
                        <small>SKU: {item.sku}</small>
                        <small>수량: {item.quantity}</small>
                      </div>
                      <span className="mop-item-price">{formatPrice(item.lineTotal)}</span>
                    </li>
                  ))}
                </ul>

                <p className="mop-status-msg">
                  {statusIcon(order.status)} {statusMessage(order)}
                </p>

                {order.orderNumber ? (
                  <p className="mop-tracking">주문번호: {order.orderNumber}</p>
                ) : null}

                <div className="mop-card-actions">
                  <button
                    className="mop-action-btn"
                    onClick={() => navigate(`/order-result`, {
                      state: {
                        success: true,
                        order: {
                          orderNumber: order.orderNumber,
                          createdAt: order.createdAt,
                          total: order.pricing?.total,
                          shippingFee: order.pricing?.shippingFee,
                          buyerName: order.shippingAddress?.recipientName,
                          baseAddress: order.shippingAddress?.address,
                          detailAddress: order.shippingAddress?.detailAddress,
                        },
                        items: order.items.map((item) => ({
                          sku: item.sku,
                          quantity: item.quantity,
                          product: { name: item.name, image: item.image, price: item.unitPrice },
                        })),
                      },
                    })}
                  >
                    👁 주문 상세보기
                  </button>
                  {order.status === 'shipped' ? (
                    <button className="mop-action-btn">📦 배송추적</button>
                  ) : null}
                  {order.status === 'delivered' ? (
                    <button className="mop-action-btn" onClick={() => navigate('/cart')}>
                      🔄 다시 주문하기
                    </button>
                  ) : null}
                </div>
              </article>
            )
          })}
        </div>

        {!loading && !error ? (
          <div className="mop-bottom-actions">
            <button className="mop-btn-shop" onClick={() => navigate('/')}>
              계속 쇼핑하기
            </button>
          </div>
        ) : null}
      </main>
    </div>
  )
}

export default MyOrdersPage
