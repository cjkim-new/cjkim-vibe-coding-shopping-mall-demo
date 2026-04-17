import { useLocation, useNavigate } from 'react-router-dom'
import TopNav from '../components/TopNav.jsx'
import './OrderResultPage.css'

const formatPrice = (n) => `₩${Number(n || 0).toLocaleString('ko-KR')}`

const formatDate = (dateStr) => {
  try {
    const d = new Date(dateStr || Date.now())
    return `${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일`
  } catch {
    return '-'
  }
}

const estimateDelivery = (shippingFee) => {
  const base = new Date()
  if (shippingFee >= 25000) {
    base.setDate(base.getDate() + 1)
    const end = new Date(base)
    return `${formatDate(base)}`
  }
  if (shippingFee >= 15000) {
    base.setDate(base.getDate() + 2)
    const end = new Date(base)
    end.setDate(end.getDate() + 1)
    return `${formatDate(base)} ~ ${formatDate(end)}`
  }
  base.setDate(base.getDate() + 5)
  const end = new Date(base)
  end.setDate(end.getDate() + 2)
  return `${formatDate(base)} ~ ${formatDate(end)}`
}

function OrderResultPage() {
  const location = useLocation()
  const navigate = useNavigate()
  const state = location.state || {}
  const success = state.success === true
  const order = state.order || {}
  const items = Array.isArray(state.items) ? state.items : []
  const errorMessage = state.errorMessage || ''

  if (!state.success && state.success !== false) {
    return (
      <div className="home-layout">
        <TopNav />
        <main className="order-result-page">
          <p>잘못된 접근입니다.</p>
          <button className="orp-btn orp-btn--primary" onClick={() => navigate('/')}>
            홈으로 돌아가기
          </button>
        </main>
      </div>
    )
  }

  return (
    <div className="home-layout">
      <TopNav />
      <main className="order-result-page">
        <header className="orp-header">Order Confirmation</header>

        {success ? (
          <>
            <section className="orp-hero">
              <div className="orp-icon orp-icon--success">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              </div>
              <h1 className="orp-title">주문이 성공적으로 완료되었습니다!</h1>
              <p className="orp-subtitle">주문해 주셔서 감사합니다.</p>
              <p className="orp-subtitle">주문 확인 이메일을 곧 받으실 수 있습니다.</p>
            </section>

            <section className="orp-card">
              <h2 className="orp-card-title">
                <span className="orp-card-icon">⚙</span> 주문 정보
              </h2>
              <div className="orp-info-row">
                <div>
                  <span className="orp-label">주문 번호</span>
                  <span className="orp-value">{order.orderNumber || '-'}</span>
                </div>
                <div>
                  <span className="orp-label">주문 날짜</span>
                  <span className="orp-value">{formatDate(order.createdAt)}</span>
                </div>
              </div>

              <h3 className="orp-section-label">주문 상품</h3>
              <ul className="orp-items">
                {items.map((item, idx) => (
                  <li key={`${item.sku}-${idx}`} className="orp-item">
                    <div className="orp-item-thumb-wrap">
                      {item.product?.image ? (
                        <img src={item.product.image} alt="" className="orp-item-thumb" />
                      ) : (
                        <div className="orp-item-thumb orp-item-thumb--empty" />
                      )}
                    </div>
                    <div className="orp-item-info">
                      <strong>{item.product?.name || item.sku}</strong>
                      <small>SKU: {item.sku}</small>
                      <small>수량: {item.quantity}</small>
                    </div>
                    <span className="orp-item-price">
                      {formatPrice(Number(item.product?.price || 0) * Number(item.quantity || 0))}
                    </span>
                  </li>
                ))}
              </ul>

              <div className="orp-total-row">
                <span>총 결제 금액</span>
                <strong>{formatPrice(order.total)}</strong>
              </div>
            </section>

            <section className="orp-card">
              <h2 className="orp-card-title">
                <span className="orp-card-icon">📦</span> 배송 정보
              </h2>
              <div className="orp-delivery-estimate">
                <span className="orp-delivery-icon">📅</span>
                <div>
                  <strong>예상 배송일</strong>
                  <span>{estimateDelivery(order.shippingFee)}</span>
                </div>
              </div>
              <div className="orp-address-block">
                <h4>배송 주소</h4>
                <p>{order.buyerName}</p>
                <p>{order.baseAddress}</p>
                {order.detailAddress ? <p>{order.detailAddress}</p> : null}
              </div>
            </section>

            <section className="orp-card">
              <h2 className="orp-card-title">다음 단계</h2>
              <ol className="orp-steps">
                <li>
                  <span className="orp-step-num">1</span>
                  <div>
                    <strong>주문 확인 이메일</strong>
                    <p>주문 세부 정보가 포함된 확인 이메일을 받으실 수 있습니다.</p>
                  </div>
                </li>
                <li>
                  <span className="orp-step-num">2</span>
                  <div>
                    <strong>주문 처리</strong>
                    <p>1-2 영업일 내에 주문을 처리하고 포장합니다.</p>
                  </div>
                </li>
                <li>
                  <span className="orp-step-num">3</span>
                  <div>
                    <strong>배송 시작</strong>
                    <p>배송이 시작되면 주적 번호를 이메일로 보내드립니다.</p>
                  </div>
                </li>
              </ol>
            </section>
          </>
        ) : (
          <>
            <section className="orp-hero">
              <div className="orp-icon orp-icon--fail">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </div>
              <h1 className="orp-title orp-title--fail">주문에 실패했습니다</h1>
              <p className="orp-subtitle">결제 처리 중 문제가 발생했습니다.</p>
              {errorMessage ? <p className="orp-error-detail">{errorMessage}</p> : null}
            </section>

            <section className="orp-card">
              <h2 className="orp-card-title">어떻게 해야 하나요?</h2>
              <ol className="orp-steps">
                <li>
                  <span className="orp-step-num">1</span>
                  <div>
                    <strong>장바구니 확인</strong>
                    <p>장바구니로 돌아가 상품과 수량을 확인해 주세요.</p>
                  </div>
                </li>
                <li>
                  <span className="orp-step-num">2</span>
                  <div>
                    <strong>결제 수단 확인</strong>
                    <p>카드 한도, 잔액 등 결제 수단에 문제가 없는지 확인해 주세요.</p>
                  </div>
                </li>
                <li>
                  <span className="orp-step-num">3</span>
                  <div>
                    <strong>다시 시도</strong>
                    <p>문제가 지속되면 다른 결제 수단을 사용해 보세요.</p>
                  </div>
                </li>
              </ol>
            </section>
          </>
        )}

        <div className="orp-actions">
          {success ? (
            <>
              <button className="orp-btn orp-btn--primary" onClick={() => navigate('/orders')}>
                주문 목록 보기
              </button>
              <button className="orp-btn orp-btn--secondary" onClick={() => navigate('/')}>
                계속 쇼핑하기
              </button>
            </>
          ) : (
            <button className="orp-btn orp-btn--primary" onClick={() => navigate('/cart')}>
              장바구니로 돌아가기
            </button>
          )}
        </div>

        <footer className="orp-footer">
          <h3>문의사항이 있으신가요?</h3>
          <div className="orp-footer-contacts">
            <div>
              <span className="orp-footer-icon">✉</span>
              <div>
                <strong>이메일</strong>
                <span>support@cider.com</span>
              </div>
            </div>
            <div>
              <span className="orp-footer-icon">📞</span>
              <div>
                <strong>전화</strong>
                <span>1-800-CIDER-1</span>
              </div>
            </div>
          </div>
        </footer>
      </main>
    </div>
  )
}

export default OrderResultPage
