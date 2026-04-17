import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { fetchAllOrders, updateOrderStatus } from '../../api/orders.js'
import { getStoredAuthToken } from '../../api/users.js'
import './AdminOrdersPage.css'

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
  pending: { label: '주문확인', className: 'aop-badge--confirmed' },
  paid: { label: '주문확인', className: 'aop-badge--confirmed' },
  preparing: { label: '상품준비중', className: 'aop-badge--processing' },
  shipping_started: { label: '배송시작', className: 'aop-badge--ship-start' },
  shipped: { label: '배송중', className: 'aop-badge--shipping' },
  delivered: { label: '배송완료', className: 'aop-badge--delivered' },
  cancelled: { label: '주문취소', className: 'aop-badge--cancelled' },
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

const STATUS_OPTIONS = [
  { value: 'paid', label: '주문확인' },
  { value: 'preparing', label: '상품준비중' },
  { value: 'shipping_started', label: '배송시작' },
  { value: 'shipped', label: '배송중' },
  { value: 'delivered', label: '배송완료' },
]

const statusIcon = (status) => {
  if (status === 'delivered') return '✅'
  if (status === 'shipped') return '🚚'
  if (status === 'shipping_started') return '📦'
  if (status === 'preparing') return '📋'
  if (status === 'cancelled') return '❌'
  return '⏳'
}

function AdminOrdersPage() {
  const navigate = useNavigate()
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [activeTab, setActiveTab] = useState('all')
  const [searchInput, setSearchInput] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [activeDatePreset, setActiveDatePreset] = useState('')
  const [appliedDateFrom, setAppliedDateFrom] = useState('')
  const [appliedDateTo, setAppliedDateTo] = useState('')
  const [updatingId, setUpdatingId] = useState(null)

  const handleSearchSubmit = () => {
    setSearchQuery(searchInput.trim())
  }

  const setDatePreset = (preset) => {
    const today = new Date()
    const toStr = (d) => d.toISOString().slice(0, 10)
    let from = ''
    const to = toStr(today)

    if (preset === 'today') {
      from = to
    } else if (preset === '1week') {
      const d = new Date(today)
      d.setDate(d.getDate() - 7)
      from = toStr(d)
    } else if (preset === '1month') {
      const d = new Date(today)
      d.setMonth(d.getMonth() - 1)
      from = toStr(d)
    } else if (preset === '3months') {
      const d = new Date(today)
      d.setMonth(d.getMonth() - 3)
      from = toStr(d)
    }

    setDateFrom(from)
    setDateTo(to)
    setActiveDatePreset(preset)
  }

  const handleDateSearch = () => {
    setAppliedDateFrom(dateFrom)
    setAppliedDateTo(dateTo)
  }

  const loadOrders = () => {
    const token = getStoredAuthToken()
    if (!token) {
      setError('관리자 로그인이 필요합니다.')
      setLoading(false)
      return
    }
    setLoading(true)
    fetchAllOrders(token)
      .then((list) => {
        setOrders(list)
        setError('')
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    loadOrders()
  }, [])

  const handleStatusChange = async (orderId, newStatus) => {
    const token = getStoredAuthToken()
    if (!token) return
    setUpdatingId(orderId)
    try {
      await updateOrderStatus(orderId, newStatus, token)
      setOrders((prev) => prev.map((o) => (o._id === orderId ? { ...o, status: newStatus } : o)))
    } catch (e) {
      window.alert(`상태 변경 실패: ${e.message}`)
    } finally {
      setUpdatingId(null)
    }
  }

  const handleCancel = async (orderId) => {
    if (!window.confirm('이 주문을 취소하시겠습니까?')) return
    await handleStatusChange(orderId, 'cancelled')
  }

  const filteredOrders = useMemo(() => {
    let result =
      activeTab === 'all'
        ? orders
        : orders.filter((o) => {
            const tab = TAB_FILTERS.find((t) => t.key === activeTab)
            return tab?.statuses?.includes(o.status)
          })

    const q = searchQuery.trim().toLowerCase()
    if (q) {
      result = result.filter(
        (o) =>
          (o.orderNumber || '').toLowerCase().includes(q) ||
          (o.user?.name || '').toLowerCase().includes(q) ||
          (o.user?.email || '').toLowerCase().includes(q) ||
          (o.shippingAddress?.recipientName || '').toLowerCase().includes(q)
      )
    }

    if (appliedDateFrom) {
      const from = new Date(appliedDateFrom)
      from.setHours(0, 0, 0, 0)
      result = result.filter((o) => new Date(o.createdAt) >= from)
    }
    if (appliedDateTo) {
      const to = new Date(appliedDateTo)
      to.setHours(23, 59, 59, 999)
      result = result.filter((o) => new Date(o.createdAt) <= to)
    }

    return result
  }, [orders, activeTab, searchQuery, appliedDateFrom, appliedDateTo])

  return (
    <div className="admin-orders-page">
      <header className="aop-header">
        <button className="aop-back" onClick={() => navigate('/admin')} aria-label="뒤로가기">
          ←
        </button>
        <h1>주문 관리</h1>
      </header>

      <div className="aop-toolbar">
        <div className="aop-toolbar-row">
          <div className="aop-search-wrap">
            <span className="aop-search-icon">🔍</span>
            <input
              type="text"
              className="aop-search"
              placeholder="주문번호 또는 고객명으로 검색..."
              value={searchInput}
              onChange={(e) => { setSearchInput(e.target.value); if (!e.target.value.trim()) setSearchQuery('') }}
              onKeyDown={(e) => { if (e.key === 'Enter') handleSearchSubmit() }}
            />
          </div>
          <button type="button" className="aop-search-btn" onClick={handleSearchSubmit}>검색</button>
        </div>
        <div className="aop-toolbar-row">
          <div className="aop-date-presets">
            {[
              { key: 'today', label: '오늘' },
              { key: '1week', label: '1주일' },
              { key: '1month', label: '1개월' },
              { key: '3months', label: '3개월' },
            ].map((p) => (
              <button
                key={p.key}
                type="button"
                className={`aop-preset-btn ${activeDatePreset === p.key ? 'aop-preset-btn--active' : ''}`}
                onClick={() => setDatePreset(p.key)}
              >
                {p.label}
              </button>
            ))}
          </div>
          <div className="aop-date-range">
            <input
              type="date"
              className="aop-date-input"
              value={dateFrom}
              onChange={(e) => { setDateFrom(e.target.value); setActiveDatePreset('') }}
            />
            <span className="aop-date-sep">~</span>
            <input
              type="date"
              className="aop-date-input"
              value={dateTo}
              onChange={(e) => { setDateTo(e.target.value); setActiveDatePreset('') }}
            />
          </div>
          <button type="button" className="aop-search-btn" onClick={handleDateSearch}>검색</button>
        </div>
      </div>

      <nav className="aop-tabs">
        {TAB_FILTERS.map((tab) => {
          const count =
            tab.key === 'all'
              ? orders.length
              : orders.filter((o) => tab.statuses?.includes(o.status)).length
          return (
            <button
              key={tab.key}
              className={`aop-tab ${activeTab === tab.key ? 'aop-tab--active' : ''}`}
              onClick={() => setActiveTab(tab.key)}
            >
              {tab.label}
              <span className="aop-tab-count">{count}</span>
            </button>
          )
        })}
      </nav>

      {loading ? <p className="aop-msg">불러오는 중…</p> : null}
      {error ? <p className="aop-msg aop-msg--error">{error}</p> : null}

      {!loading && !error && filteredOrders.length === 0 ? (
        <p className="aop-msg">해당 주문이 없습니다.</p>
      ) : null}

      <div className="aop-list">
        {filteredOrders.map((order) => {
          const badge = STATUS_MAP[order.status] || STATUS_MAP.pending
          const customerName = order.user?.name || order.shippingAddress?.recipientName || '-'
          const customerEmail = order.user?.email || ''
          const customerPhone = order.shippingAddress?.phone || ''
          const itemCount = (order.items || []).reduce((sum, it) => sum + (it.quantity || 0), 0)
          const address = order.shippingAddress?.address || ''

          return (
            <article key={order._id} className="aop-card">
              <div className="aop-card-head">
                <div className="aop-card-head-left">
                  <h2 className="aop-order-number">
                    {statusIcon(order.status)} {order.orderNumber}
                  </h2>
                  <span className="aop-order-sub">
                    {customerName} · {formatDate(order.createdAt)}
                  </span>
                </div>
                <div className="aop-card-head-right">
                  <span className={`aop-badge ${badge.className}`}>{badge.label}</span>
                  <span className="aop-card-total">{formatPrice(order.pricing?.total)}</span>
                  <button className="aop-detail-btn" onClick={() => navigate(`/order-result`, {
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
                      items: (order.items || []).map((item) => ({
                        sku: item.sku,
                        quantity: item.quantity,
                        product: { name: item.name, image: item.image, price: item.unitPrice },
                      })),
                    },
                  })}>
                    👁 상세보기
                  </button>
                </div>
              </div>

              <div className="aop-card-body">
                <div className="aop-info-col">
                  <span className="aop-info-label">고객 정보</span>
                  {customerEmail ? <span className="aop-info-value">{customerEmail}</span> : null}
                  {customerPhone ? <span className="aop-info-value">{customerPhone}</span> : null}
                </div>
                <div className="aop-info-col">
                  <span className="aop-info-label">주문 상품</span>
                  <span className="aop-info-value">{itemCount}개 상품</span>
                </div>
                <div className="aop-info-col">
                  <span className="aop-info-label">배송 주소</span>
                  <span className="aop-info-value">{address || '-'}</span>
                </div>
              </div>

              {order.status !== 'cancelled' ? (
                <div className="aop-card-actions">
                  <select
                    className="aop-status-select"
                    value={order.status === 'pending' ? 'paid' : order.status}
                    disabled={updatingId === order._id}
                    onChange={(e) => handleStatusChange(order._id, e.target.value)}
                  >
                    {STATUS_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                  {order.status !== 'delivered' ? (
                    <button
                      className="aop-action-btn"
                      disabled={updatingId === order._id}
                      onClick={() => handleCancel(order._id)}
                    >
                      주문 취소
                    </button>
                  ) : null}
                  {['shipping_started', 'shipped', 'delivered'].includes(order.status) ? (
                    <button
                      className="aop-action-btn aop-action-btn--track"
                      style={{ marginLeft: 'auto' }}
                      onClick={() => navigate(`/admin/orders/${order._id}/tracking`)}
                    >
                      배송 조회
                    </button>
                  ) : null}
                </div>
              ) : null}
            </article>
          )
        })}
      </div>
    </div>
  )
}

export default AdminOrdersPage
