// 장바구니 페이지 — 공통 TopNav + 주문 목록/요약 표시
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { fetchMyCart, removeCartItem, updateCartItemQuantity } from '../api/cart.js'
import TopNav from '../components/TopNav.jsx'
import { getStoredAuthToken } from '../api/users.js'
import './CartPage.css'

const formatPrice = (n) => `₩${Number(n || 0).toLocaleString('ko-KR')}`

function CartPage() {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [busyProductId, setBusyProductId] = useState('')

  useEffect(() => {
    let cancelled = false
    const load = async () => {
      const token = getStoredAuthToken()
      if (!token) {
        if (!cancelled) {
          setLoading(false)
          setError('로그인 후 장바구니를 확인할 수 있습니다.')
        }
        return
      }
      try {
        const cart = await fetchMyCart(token)
        if (!cancelled) setItems(Array.isArray(cart?.items) ? cart.items : [])
      } catch (e) {
        if (!cancelled) setError(e.message || '장바구니를 불러오지 못했습니다.')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [])

  const token = getStoredAuthToken()

  const subtotal = items.reduce(
    (sum, item) => sum + Number(item?.product?.price || 0) * Number(item.quantity || 0),
    0
  )
  const totalQty = items.reduce((sum, item) => sum + Number(item.quantity || 0), 0)
  const itemCount = items.length

  const syncFromCartResponse = (cart) => {
    setItems(Array.isArray(cart?.items) ? cart.items : [])
  }

  const handleQtyChange = async (item, nextQty) => {
    if (!token || !item?.product?._id || nextQty < 1) return
    setBusyProductId(String(item.product._id))
    try {
      const cart = await updateCartItemQuantity(item.product._id, nextQty, token)
      syncFromCartResponse(cart)
    } catch (e) {
      setError(e.message || '수량 변경에 실패했습니다.')
    } finally {
      setBusyProductId('')
    }
  }

  const handleDelete = async (item) => {
    if (!token || !item?.product?._id) return
    setBusyProductId(String(item.product._id))
    try {
      const cart = await removeCartItem(item.product._id, token)
      syncFromCartResponse(cart)
    } catch (e) {
      setError(e.message || '삭제에 실패했습니다.')
    } finally {
      setBusyProductId('')
    }
  }

  return (
    <div className="home-layout">
      <TopNav cartCountOverride={itemCount} />

      <main className="cart-page">
      {loading ? <p>불러오는 중…</p> : null}
      {error ? <p style={{ color: '#b91c1c' }}>{error}</p> : null}

      {!loading && !error && items.length === 0 ? <p>장바구니가 비어 있습니다.</p> : null}

      {!loading && !error && items.length > 0 ? (
        <section className="cart-grid">
          <div className="cart-list">
            {items.map((item) => {
              const productId = String(item.product?._id || '')
              const isBusy = busyProductId === productId
              return (
                <article key={`${item.sku}-${productId || 'x'}`} className="cart-card">
                  <div className="cart-row">
                    <div className="cart-thumb-wrap">
                      {item.product?.image ? <img src={item.product.image} alt="" className="cart-thumb" /> : null}
                    </div>
                    <div>
                      <p className="cart-name">{item.product?.name || item.sku}</p>
                      <p className="cart-sku">SKU: {item.sku}</p>
                      <p className="cart-unit-price">{formatPrice(item.product?.price)}</p>
                    </div>
                    <p className="cart-total">{formatPrice(Number(item.product?.price || 0) * Number(item.quantity || 0))}</p>
                  </div>

                  <div className="cart-actions">
                    <div className="cart-qty">
                      <button
                        type="button"
                        disabled={isBusy || item.quantity <= 1}
                        onClick={() => handleQtyChange(item, Number(item.quantity || 1) - 1)}
                      >
                        −
                      </button>
                      <span>{item.quantity}</span>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleQtyChange(item, Number(item.quantity || 1) + 1)}
                      >
                        +
                      </button>
                    </div>
                    <button type="button" className="cart-delete" disabled={isBusy} onClick={() => handleDelete(item)}>
                      삭제
                    </button>
                  </div>
                </article>
              )
            })}
          </div>

          <aside className="cart-summary">
            <h2>주문 요약</h2>
            <div className="cart-sum-row">
              <span>상품 수량 ({totalQty}개)</span>
              <strong>{formatPrice(subtotal)}</strong>
            </div>
            <div className="cart-sum-row">
              <span>배송비</span>
              <strong style={{ color: '#16a34a' }}>무료</strong>
            </div>
            <div className="cart-sum-row cart-sum-row--total">
              <span>총 결제금액</span>
              <strong>{formatPrice(subtotal)}</strong>
            </div>
            <Link to="/checkout" className="cart-checkout">
              결제하기
            </Link>
            <Link to="/" className="cart-continue">
              쇼핑 계속하기
            </Link>
          </aside>
        </section>
      ) : null}
      </main>
    </div>
  )
}

export default CartPage
