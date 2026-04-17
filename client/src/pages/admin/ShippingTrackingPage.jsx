import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { fetchOrderTracking } from '../../api/orders.js'
import { getStoredAuthToken } from '../../api/users.js'
import './ShippingTrackingPage.css'

const formatPrice = (n) => `₩${Number(n || 0).toLocaleString('ko-KR')}`

const formatDateTime = (dateStr) => {
  try {
    const d = new Date(dateStr)
    const month = String(d.getMonth() + 1).padStart(2, '0')
    const day = String(d.getDate()).padStart(2, '0')
    const weekdays = ['일', '월', '화', '수', '목', '금', '토']
    const wd = weekdays[d.getDay()]
    const hh = String(d.getHours()).padStart(2, '0')
    const mm = String(d.getMinutes()).padStart(2, '0')
    return `${month}. ${day}. (${wd}) ${hh}:${mm}`
  } catch {
    return '-'
  }
}

const formatDateShort = (dateStr) => {
  try {
    const d = new Date(dateStr)
    return `${d.getMonth() + 1}.${d.getDate()}. ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
  } catch {
    return '-'
  }
}

const STATUS_LABEL = {
  pending: '주문확인',
  paid: '결제완료',
  preparing: '상품준비중',
  shipping_started: '배송시작',
  shipped: '배송중',
  delivered: '배송완료',
  cancelled: '주문취소',
}

function ShippingTrackingPage() {
  const { orderId } = useParams()
  const navigate = useNavigate()
  const [order, setOrder] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [expanded, setExpanded] = useState(true)

  useEffect(() => {
    const token = getStoredAuthToken()
    if (!token) {
      setError('로그인이 필요합니다.')
      setLoading(false)
      return
    }
    fetchOrderTracking(orderId, token)
      .then((data) => setOrder(data))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }, [orderId])

  const handleCopyTracking = () => {
    const text = `${order?.tracking?.carrier || ''} ${order?.tracking?.trackingNumber || ''}`.trim()
    if (!text) return
    navigator.clipboard.writeText(text).then(() => window.alert('운송장 번호가 복사되었습니다.'))
  }

  if (loading) {
    return (
      <div className="stp-page">
        <header className="stp-header"><h1>배송조회</h1></header>
        <p className="stp-msg">불러오는 중…</p>
      </div>
    )
  }

  if (error || !order) {
    return (
      <div className="stp-page">
        <header className="stp-header"><h1>배송조회</h1></header>
        <p className="stp-msg stp-msg--error">{error || '주문을 찾을 수 없습니다.'}</p>
        <div className="stp-bottom">
          <button className="stp-back-btn" onClick={() => navigate(-1)}>돌아가기</button>
        </div>
      </div>
    )
  }

  const tracking = order.tracking || {}
  const history = Array.isArray(tracking.history) ? tracking.history : []
  const sortedHistory = [...history].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
  const latestEvent = sortedHistory[0]
  const orderName =
    order.items?.length > 1
      ? `${order.items[0]?.name || '상품'} 외 ${order.items.length - 1}건`
      : order.items?.[0]?.name || '주문 상품'
  const statusLabel = STATUS_LABEL[order.status] || order.status

  const latestSummary = latestEvent
    ? `${formatDateTime(latestEvent.timestamp)} ${latestEvent.status || statusLabel}`
    : `${formatDateTime(order.updatedAt || order.createdAt)} ${statusLabel}`

  const displayedHistory = expanded ? sortedHistory : sortedHistory.slice(0, 3)

  return (
    <div className="stp-page">
      <header className="stp-header">
        <h1>배송조회</h1>
      </header>

      <section className="stp-summary">
        <h2 className="stp-summary-title">{latestSummary}</h2>
      </section>

      <section className="stp-order-card">
        <div className="stp-order-thumb-wrap">
          {order.items?.[0]?.image ? (
            <img src={order.items[0].image} alt="" className="stp-order-thumb" />
          ) : (
            <div className="stp-order-thumb stp-order-thumb--empty" />
          )}
        </div>
        <div className="stp-order-info">
          <strong>{orderName}</strong>
          <span>{formatDateShort(order.payment?.paidAt || order.createdAt)} 결제</span>
        </div>
        <span className="stp-order-chevron">›</span>
      </section>

      {tracking.lookupMessage ? (
        <p className="stp-lookup-hint" role="status">
          {tracking.lookupMessage}
        </p>
      ) : null}

      <section className="stp-timeline-card">
        {sortedHistory.length === 0 ? (
          <p className="stp-no-history">배송 추적 정보가 아직 없습니다.</p>
        ) : (
          <>
            <ul className="stp-timeline">
              {displayedHistory.map((evt, idx) => {
                const isFirst = idx === 0
                return (
                  <li key={idx} className={`stp-timeline-item ${isFirst ? 'stp-timeline-item--active' : ''}`}>
                    <div className="stp-timeline-dot" />
                    <div className="stp-timeline-content">
                      <strong className="stp-timeline-location">
                        {evt.location || '-'}
                        {isFirst && evt.status ? <span className="stp-timeline-badge">{evt.status}</span> : null}
                      </strong>
                      <span className="stp-timeline-meta">
                        {formatDateTime(evt.timestamp)}
                        {evt.description ? ` · ${evt.description}` : ''}
                      </span>
                    </div>
                  </li>
                )
              })}
            </ul>

            {sortedHistory.length > 3 ? (
              <button className="stp-toggle-btn" onClick={() => setExpanded((v) => !v)}>
                {expanded ? '접기 ∧' : '펼치기 ∨'}
              </button>
            ) : null}
          </>
        )}
      </section>

      {tracking.carrier || tracking.trackingNumber ? (
        <section className="stp-carrier-card">
          <span className="stp-carrier-info">
            {tracking.carrier || '택배사'} {tracking.trackingNumber || ''}
          </span>
          <button className="stp-copy-btn" onClick={handleCopyTracking}>복사하기</button>
        </section>
      ) : null}

      <div className="stp-bottom">
        <button className="stp-back-btn" onClick={() => navigate(-1)}>돌아가기</button>
      </div>
    </div>
  )
}

export default ShippingTrackingPage
