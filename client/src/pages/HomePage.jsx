// 쇼핑몰 메인 — 공통 TopNav + 히어로 + 상품 카드
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import TopNav from '../components/TopNav.jsx'
import { fetchAllProducts } from '../api/products.js'
import './HomePage.css'

function HomePage() {
  const [products, setProducts] = useState([])

  // 메인 카드용 상품 전체 조회
  useEffect(() => {
    let cancelled = false
    const loadProducts = async () => {
      try {
        const items = await fetchAllProducts()
        if (!cancelled) setProducts(Array.isArray(items) ? items : [])
      } catch {
        if (!cancelled) setProducts([])
      }
    }
    loadProducts()
    return () => {
      cancelled = true
    }
  }, [])

  return (
    <div className="home-layout">
      <TopNav />

      <main className="home-main">
        <section className="home-hero">
          <h1 className="home-hero-title">NEW ARRIVALS</h1>
          <p className="home-hero-desc">최신 트렌드를 만나보고 나만의 스타일을 완성하세요</p>
          <button type="button" className="home-hero-cta">
            SHOP NOW
          </button>
        </section>

        <section className="home-categories" aria-label="카테고리">
          {products.length === 0 ? (
            <article className="home-cat-card">
              <div className="home-cat-placeholder" aria-hidden>
                <span className="home-cat-emoji">👗</span>
              </div>
              <h2 className="home-cat-label">등록된 상품이 없습니다</h2>
            </article>
          ) : (
            products.map((p) => (
              <Link key={p._id} to={`/products/${p._id}`} className="home-cat-link">
                <article className="home-cat-card">
                  <div className="home-cat-placeholder" aria-hidden>
                    {p.image ? (
                      <img src={p.image} alt="" className="home-cat-image" />
                    ) : (
                      <span className="home-cat-emoji">👗</span>
                    )}
                  </div>
                  <h2 className="home-cat-label">{p.name}</h2>
                  <p className="home-cat-price">₩{Number(p.price || 0).toLocaleString('ko-KR')}</p>
                </article>
              </Link>
            ))
          )}
        </section>
      </main>
    </div>
  )
}

export default HomePage
