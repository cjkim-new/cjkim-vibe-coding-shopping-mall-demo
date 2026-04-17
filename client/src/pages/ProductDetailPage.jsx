// 상품 상세 — 홈 카드 클릭 시 진입 (GET /api/products/:id)
import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { addCartItem } from '../api/cart.js'
import { fetchAllProducts, fetchProductById } from '../api/products.js'
import { getStoredAuthToken } from '../api/users.js'
import './ProductDetailPage.css'

const formatPrice = (n) => `₩${Number(n || 0).toLocaleString('ko-KR')}`

function ProductDetailPage() {
  const navigate = useNavigate()
  const { productId } = useParams()
  const [product, setProduct] = useState(null)
  const [related, setRelated] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [qty, setQty] = useState(1)
  const [cartMessage, setCartMessage] = useState('')
  const [addingToCart, setAddingToCart] = useState(false)

  useEffect(() => {
    let cancelled = false
    const load = async () => {
      setLoading(true)
      setError('')
      try {
        const [one, all] = await Promise.all([
          fetchProductById(productId),
          fetchAllProducts(),
        ])
        if (cancelled) return
        setProduct(one)
        setRelated(all.filter((p) => p._id !== one._id).slice(0, 4))
      } catch (e) {
        if (!cancelled) {
          setError(e.message || '상품 정보를 불러오지 못했습니다.')
          setProduct(null)
          setRelated([])
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [productId])

  const ratingText = useMemo(() => '4.8 (124 reviews)', [])

  // ADD TO BAG — 장바구니 API 연결
  const handleAddToBag = async () => {
    setCartMessage('')
    const token = getStoredAuthToken()
    if (!token) {
      setCartMessage('로그인 후 장바구니에 담을 수 있습니다.')
      return
    }

    setAddingToCart(true)
    try {
      await addCartItem(
        {
          productId: product._id,
          sku: product.sku,
          quantity: qty,
        },
        token
      )
      setCartMessage('장바구니에 담았습니다.')
    } catch (e) {
      setCartMessage(e.message || '장바구니 담기에 실패했습니다.')
    } finally {
      setAddingToCart(false)
    }
  }

  if (loading) {
    return <div className="pd-state">상품 정보를 불러오는 중…</div>
  }

  if (error || !product) {
    return (
      <div className="pd-state">
        <p>{error || '상품을 찾을 수 없습니다.'}</p>
        <Link to="/">메인으로 돌아가기</Link>
      </div>
    )
  }

  return (
    <div className="pd-page">
      <header className="pd-top">
        <button type="button" className="pd-back" onClick={() => navigate(-1)} aria-label="뒤로가기">
          ←
        </button>
        <h1 className="pd-top-title">{product.name}</h1>
        <div className="pd-top-actions">♡</div>
      </header>

      <main className="pd-main">
        <section className="pd-left">
          <div className="pd-main-image-wrap">
            {product.image ? <img src={product.image} alt={product.name} className="pd-main-image" /> : null}
          </div>
        </section>

        <section className="pd-right">
          <div className="pd-badges">
            <span className="pd-badge pd-badge--new">NEW</span>
            <span className="pd-badge pd-badge--sale">SALE</span>
          </div>
          <h2 className="pd-name">{product.name}</h2>
          <p className="pd-rating">⭐ {ratingText}</p>
          <div className="pd-price-row">
            <strong className="pd-price">{formatPrice(product.price)}</strong>
          </div>

          <div className="pd-qty-row">
            <span>Quantity</span>
            <div className="pd-qty">
              <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))}>
                −
              </button>
              <span>{qty}</span>
              <button type="button" onClick={() => setQty((q) => q + 1)}>
                +
              </button>
            </div>
          </div>

          <button type="button" className="pd-add-btn" onClick={handleAddToBag} disabled={addingToCart}>
            {addingToCart ? 'ADDING…' : 'ADD TO BAG'}
          </button>
          {cartMessage ? <p className="pd-cart-message">{cartMessage}</p> : null}
          <button type="button" className="pd-wish-btn">
            ADD TO WISHLIST
          </button>
        </section>
      </main>

      <section className="pd-desc">
        <nav className="pd-tabs">
          <button type="button" className="pd-tab pd-tab--active">
            Description
          </button>
          <button type="button" className="pd-tab">
            Reviews
          </button>
          <button type="button" className="pd-tab">
            Shipping & Returns
          </button>
        </nav>
        <p>{product.description || '상세 설명이 아직 등록되지 않았습니다.'}</p>
      </section>

      {related.length > 0 ? (
        <section className="pd-related">
          <h3>You might also like</h3>
          <div className="pd-related-grid">
            {related.map((item) => (
              <Link key={item._id} to={`/products/${item._id}`} className="pd-related-card">
                <div className="pd-related-image-wrap">
                  {item.image ? <img src={item.image} alt={item.name} className="pd-related-image" /> : null}
                </div>
                <p className="pd-related-name">{item.name}</p>
                <p className="pd-related-price">{formatPrice(item.price)}</p>
              </Link>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  )
}

export default ProductDetailPage
