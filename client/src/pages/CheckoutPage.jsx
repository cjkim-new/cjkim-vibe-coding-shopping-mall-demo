// 주문(체크아웃) 페이지 — 배송/결제 입력 + 주문 요약
import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import TopNav from '../components/TopNav.jsx'
import { fetchMyCart } from '../api/cart.js'
import { completeOrderAfterPayment } from '../api/orders.js'
import { searchPostalAddress } from '../api/postal.js'
import { getStoredAuthToken } from '../api/users.js'
import './CheckoutPage.css'

const formatPrice = (n) => `₩${Number(n || 0).toLocaleString('ko-KR')}`
const PORTONE_STORE_ID = (import.meta.env.VITE_PORTONE_STORE_ID || '').trim()
const PORTONE_CHANNEL_KEY = (import.meta.env.VITE_PORTONE_CHANNEL_KEY || '').trim()

const toV2PayMethod = (method) => {
  switch (method) {
    case 'card':
      return 'CARD'
    case 'bank_transfer':
      return 'TRANSFER'
    case 'naver_pay':
    case 'kakao_pay':
      return 'EASY_PAY'
    default:
      return 'CARD'
  }
}

function CheckoutPage() {
  const navigate = useNavigate()
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [buyerName, setBuyerName] = useState('')
  const [buyerEmail, setBuyerEmail] = useState('')
  const [buyerTel, setBuyerTel] = useState('')
  const [shippingFee, setShippingFee] = useState(0)
  const [paymentMethod, setPaymentMethod] = useState('card')
  const [baseAddress, setBaseAddress] = useState('')
  const [detailAddress, setDetailAddress] = useState('')
  const [addressResults, setAddressResults] = useState([])
  const [addressError, setAddressError] = useState('')
  const [searchingAddress, setSearchingAddress] = useState(false)
  const [addressViewMode, setAddressViewMode] = useState('road')
  const [addressPage, setAddressPage] = useState(1)
  const [addressTotalPage, setAddressTotalPage] = useState(1)
  const [isPaying, setIsPaying] = useState(false)
  const detailAddressInputRef = useRef(null)

  useEffect(() => {
    let cancelled = false
    const load = async () => {
      const token = getStoredAuthToken()
      if (!token) {
        if (!cancelled) {
          setLoading(false)
          setError('로그인 후 주문을 진행할 수 있습니다.')
        }
        return
      }
      try {
        const cart = await fetchMyCart(token)
        if (!cancelled) setItems(Array.isArray(cart?.items) ? cart.items : [])
      } catch (e) {
        if (!cancelled) setError(e.message || '주문 정보를 불러오지 못했습니다.')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [])

  const subtotal = useMemo(
    () => items.reduce((sum, item) => sum + Number(item?.product?.price || 0) * Number(item.quantity || 0), 0),
    [items]
  )
  const totalQty = useMemo(() => items.reduce((sum, item) => sum + Number(item.quantity || 0), 0), [items])
  const itemCount = items.length
  const total = subtotal + shippingFee
  const orderName =
    items.length > 1
      ? `${items[0]?.product?.name || '상품'} 외 ${items.length - 1}건`
      : items[0]?.product?.name || '주문 상품'

  const handleSearchAddress = async () => {
    const keyword = String(baseAddress || '').trim()
    if (!keyword) {
      setAddressError('기본 주소에 검색어를 입력해주세요.')
      setAddressResults([])
      setAddressPage(1)
      setAddressTotalPage(1)
      return
    }
    setSearchingAddress(true)
    setAddressError('')
    try {
      const result = await searchPostalAddress(keyword, 1, 10)
      setAddressResults(result.items)
      setAddressPage(result.pagination.currentPage)
      setAddressTotalPage(result.pagination.totalPage)
      if (result.items.length === 0) {
        setAddressError('검색 결과가 없습니다. 다른 키워드로 다시 시도해주세요.')
      }
    } catch (e) {
      setAddressResults([])
      setAddressPage(1)
      setAddressTotalPage(1)
      setAddressError(e.message || '주소 검색에 실패했습니다.')
    } finally {
      setSearchingAddress(false)
    }
  }

  const handleSelectAddress = (item) => {
    const selected =
      addressViewMode === 'road'
        ? String(item?.roadAddress || item?.jibunAddress || '').trim()
        : String(item?.jibunAddress || item?.roadAddress || '').trim()
    if (!selected) return
    setBaseAddress(selected)
    setAddressResults([])
    setAddressPage(1)
    setAddressTotalPage(1)
    setAddressError('')
    window.requestAnimationFrame(() => {
      detailAddressInputRef.current?.focus()
    })
  }

  const handleLoadMoreAddress = async () => {
    const keyword = String(baseAddress || '').trim()
    if (!keyword || searchingAddress) return
    if (addressPage >= addressTotalPage) return
    setSearchingAddress(true)
    setAddressError('')
    try {
      const nextPage = addressPage + 1
      const result = await searchPostalAddress(keyword, nextPage, 10)
      setAddressResults((prev) => [...prev, ...result.items])
      setAddressPage(result.pagination.currentPage)
      setAddressTotalPage(result.pagination.totalPage)
    } catch (e) {
      setAddressError(e.message || '주소 검색에 실패했습니다.')
    } finally {
      setSearchingAddress(false)
    }
  }

  const handleRequestPay = async () => {
    const PortOne = window.PortOne
    if (!PortOne || typeof PortOne.requestPayment !== 'function') {
      window.alert('결제 모듈(PortOne V2)이 아직 로드되지 않았습니다. 잠시 후 다시 시도해주세요.')
      return
    }
    if (total <= 0) {
      window.alert('결제할 금액이 없습니다.')
      return
    }
    if (!buyerName.trim() || !buyerEmail.trim() || !buyerTel.trim()) {
      window.alert('이름, 이메일, 연락처를 모두 입력해주세요.')
      return
    }
    if (!baseAddress.trim()) {
      window.alert('기본 주소를 입력하거나 주소찾기를 통해 선택해주세요.')
      return
    }

    const paymentId = `payment_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`

    setIsPaying(true)
    try {
      const paymentRequest = {
        storeId: PORTONE_STORE_ID,
        channelKey: PORTONE_CHANNEL_KEY,
        paymentId,
        orderName,
        totalAmount: Number(total),
        currency: 'CURRENCY_KRW',
        payMethod: toV2PayMethod(paymentMethod),
        customer: {
          fullName: buyerName.trim(),
          email: buyerEmail.trim(),
          phoneNumber: buyerTel.trim(),
          address: {
            addressLine1: baseAddress.trim(),
            addressLine2: detailAddress.trim(),
          },
        },
        redirectUrl: `${window.location.origin}/checkout`,
      }

      if (paymentMethod === 'naver_pay') {
        paymentRequest.easyPay = { provider: 'NAVERPAY' }
      } else if (paymentMethod === 'kakao_pay') {
        paymentRequest.easyPay = { provider: 'KAKAOPAY' }
      }

      const response = await PortOne.requestPayment(paymentRequest)

      if (response.code != null) {
        navigate('/order-result', {
          state: {
            success: false,
            errorMessage: response.message || '결제가 취소되었거나 실패했습니다.',
          },
        })
        return
      }

      const token = getStoredAuthToken()
      if (!token) {
        navigate('/order-result', {
          state: { success: false, errorMessage: '로그인이 만료되어 주문을 생성할 수 없습니다.' },
        })
        return
      }

      const created = await completeOrderAfterPayment(
        {
          impUid: response.paymentId || paymentId,
          merchantUid: paymentId,
          paymentMethod,
          shippingFee,
          buyerName,
          buyerTel,
          baseAddress,
          detailAddress,
          memo: '',
        },
        token
      )

      navigate('/order-result', {
        state: {
          success: true,
          order: {
            orderNumber: created.orderNumber,
            createdAt: new Date().toISOString(),
            total,
            shippingFee,
            buyerName: buyerName.trim(),
            baseAddress: baseAddress.trim(),
            detailAddress: detailAddress.trim(),
          },
          items,
        },
      })
    } catch (e) {
      navigate('/order-result', {
        state: { success: false, errorMessage: e.message || '결제 처리 중 오류가 발생했습니다.' },
      })
    } finally {
      setIsPaying(false)
    }
  }

  return (
    <div className="home-layout">
      <TopNav cartCountOverride={itemCount} />

      <main className="checkout-page">
        <h1 className="checkout-title">주문 / 결제</h1>
        {loading ? <p>불러오는 중…</p> : null}
        {error ? <p className="checkout-error">{error}</p> : null}

        {!loading && !error ? (
          <section className="checkout-grid">
            <div className="checkout-left">
              <div className="checkout-steps" aria-label="진행 단계">
                <span className="checkout-step checkout-step--active">1 배송 정보</span>
                <span className="checkout-step">2 결제 수단</span>
                <span className="checkout-step">3 최종 확인</span>
              </div>

              <section className="checkout-card">
                <h2>배송 정보</h2>
                <div className="checkout-form-grid">
                  <label>
                    이름
                    <input type="text" placeholder="홍길동" value={buyerName} onChange={(e) => setBuyerName(e.target.value)} />
                  </label>
                </div>
                <div className="checkout-form-grid">
                  <label>
                    이메일
                    <input type="email" placeholder="hong@example.com" value={buyerEmail} onChange={(e) => setBuyerEmail(e.target.value)} />
                  </label>
                </div>
                <div className="checkout-form-grid">
                  <label>
                    연락처
                    <input type="tel" placeholder="010-1234-5678" value={buyerTel} onChange={(e) => setBuyerTel(e.target.value)} />
                  </label>
                </div>
                <div className="checkout-form-grid">
                  <label className="checkout-address-label">주소 *</label>
                  <div className="checkout-address-row">
                    <input
                      type="text"
                      placeholder="기본 주소(도로명, 지번, 건물명 일부)"
                      value={baseAddress}
                      onChange={(e) => setBaseAddress(e.target.value)}
                    />
                    <button
                      type="button"
                      className="checkout-address-find-btn"
                      onClick={handleSearchAddress}
                      disabled={searchingAddress}
                    >
                      {searchingAddress ? '검색중...' : '주소찾기'}
                    </button>
                  </div>
                  {addressError ? <p className="checkout-address-error">{addressError}</p> : null}
                  {addressResults.length > 0 ? (
                    <>
                      <div className="checkout-address-view-tabs">
                        <button
                          type="button"
                          className={addressViewMode === 'road' ? 'is-active' : ''}
                          onClick={() => setAddressViewMode('road')}
                        >
                          도로명
                        </button>
                        <button
                          type="button"
                          className={addressViewMode === 'jibun' ? 'is-active' : ''}
                          onClick={() => setAddressViewMode('jibun')}
                        >
                          지번
                        </button>
                      </div>

                      <ul className="checkout-address-results" aria-label="주소 검색 결과">
                        {addressResults.map((item, idx) => (
                          <li key={`${item.zipNo || 'z'}-${idx}`}>
                            <button type="button" onClick={() => handleSelectAddress(item)}>
                              <strong>[{item.zipNo || '우편번호 없음'}]</strong>
                              <span>
                                {addressViewMode === 'road'
                                  ? item.roadAddress || item.jibunAddress
                                  : item.jibunAddress || item.roadAddress}
                              </span>
                              {addressViewMode === 'road' && item.jibunAddress ? (
                                <small>지번: {item.jibunAddress}</small>
                              ) : null}
                              {addressViewMode === 'jibun' && item.roadAddress ? (
                                <small>도로명: {item.roadAddress}</small>
                              ) : null}
                            </button>
                          </li>
                        ))}
                      </ul>

                      {addressPage < addressTotalPage ? (
                        <button
                          type="button"
                          className="checkout-address-more-btn"
                          onClick={handleLoadMoreAddress}
                          disabled={searchingAddress}
                        >
                          {searchingAddress ? '불러오는 중...' : '검색 결과 더보기'}
                        </button>
                      ) : null}
                    </>
                  ) : null}
                  <input
                    ref={detailAddressInputRef}
                    type="text"
                    placeholder="상세 주소"
                    value={detailAddress}
                    onChange={(e) => setDetailAddress(e.target.value)}
                  />
                </div>
              </section>

              <section className="checkout-card">
                <h2>배송 방법</h2>
                <label className="checkout-radio-row">
                  <input
                    type="radio"
                    name="shippingMethod"
                    checked={shippingFee === 0}
                    onChange={() => setShippingFee(0)}
                  />
                  <span>일반 배송 (영업일 기준 5-7일)</span>
                  <strong>무료</strong>
                </label>
                <label className="checkout-radio-row">
                  <input
                    type="radio"
                    name="shippingMethod"
                    checked={shippingFee === 15000}
                    onChange={() => setShippingFee(15000)}
                  />
                  <span>빠른 배송 (영업일 기준 2-3일)</span>
                  <strong>{formatPrice(15000)}</strong>
                </label>
                <label className="checkout-radio-row">
                  <input
                    type="radio"
                    name="shippingMethod"
                    checked={shippingFee === 25000}
                    onChange={() => setShippingFee(25000)}
                  />
                  <span>당일/익일 배송 (다음 영업일 도착)</span>
                  <strong>{formatPrice(25000)}</strong>
                </label>
              </section>

              <section className="checkout-card">
                <h2>결제 정보</h2>
                <div className="checkout-pay-methods">
                  <label>
                    <input
                      type="radio"
                      name="paymentMethod"
                      checked={paymentMethod === 'card'}
                      onChange={() => setPaymentMethod('card')}
                    />
                    신용/체크카드
                  </label>
                  <label>
                    <input
                      type="radio"
                      name="paymentMethod"
                      checked={paymentMethod === 'naver_pay'}
                      onChange={() => setPaymentMethod('naver_pay')}
                    />
                    네이버페이
                  </label>
                  <label>
                    <input
                      type="radio"
                      name="paymentMethod"
                      checked={paymentMethod === 'kakao_pay'}
                      onChange={() => setPaymentMethod('kakao_pay')}
                    />
                    카카오페이
                  </label>
                  <label>
                    <input
                      type="radio"
                      name="paymentMethod"
                      checked={paymentMethod === 'bank_transfer'}
                      onChange={() => setPaymentMethod('bank_transfer')}
                    />
                    계좌이체
                  </label>
                </div>

                <div className="checkout-form-grid">
                  <label>
                    카드 번호
                    <input type="text" placeholder="1234 5678 9012 3456" />
                  </label>
                </div>
                <div className="checkout-form-grid checkout-form-grid--2">
                  <label>
                    유효기간
                    <input type="text" placeholder="MM/YY" />
                  </label>
                  <label>
                    CVV
                    <input type="text" placeholder="123" />
                  </label>
                </div>
                <div className="checkout-form-grid">
                  <label>
                    카드 소유자명
                    <input type="text" placeholder="홍길동" />
                  </label>
                </div>
              </section>
            </div>

            <aside className="checkout-summary">
              <h2>주문 요약</h2>
              <div className="checkout-summary-items">
                {items.map((item, idx) => (
                  <article key={`${item.sku}-${item.product?._id || idx}`} className="checkout-summary-item">
                    <div className="checkout-summary-thumb-wrap">
                      {item.product?.image ? (
                        <img src={item.product.image} alt="" className="checkout-summary-thumb" />
                      ) : null}
                    </div>
                    <div>
                      <p>{item.product?.name || item.sku}</p>
                      <small>{item.sku}</small>
                    </div>
                    <strong>{formatPrice(Number(item.product?.price || 0) * Number(item.quantity || 0))}</strong>
                  </article>
                ))}
              </div>

              <div className="checkout-summary-row">
                <span>상품 금액 ({totalQty}개)</span>
                <strong>{formatPrice(subtotal)}</strong>
              </div>
              <div className="checkout-summary-row">
                <span>배송비</span>
                <strong>{shippingFee === 0 ? '무료' : formatPrice(shippingFee)}</strong>
              </div>
              <div className="checkout-summary-total">
                <span>총 결제금액</span>
                <strong>{formatPrice(total)}</strong>
              </div>

              <button type="button" className="checkout-place-order" onClick={handleRequestPay} disabled={isPaying}>
                {isPaying ? '결제 진행 중...' : '주문하기'}
              </button>
            </aside>
          </section>
        ) : null}
      </main>
    </div>
  )
}

export default CheckoutPage
