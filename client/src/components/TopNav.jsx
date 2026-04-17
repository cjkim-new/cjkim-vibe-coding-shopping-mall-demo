// 공통 상단 네비게이션 — 로그인/환영/어드민/장바구니 배지 포함
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { fetchMyCart } from '../api/cart.js'
import { clearStoredAuthToken, fetchCurrentUser, getStoredAuthToken } from '../api/users.js'
import '../pages/HomePage.css'

function IconSearch() {
  return (
    <svg className="home-nav-icon" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M15.5 14h-.79l-.28-.27A6.471 6.471 0 0016 9.5 6.5 6.5 0 109.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"
      />
    </svg>
  )
}

function IconHeart() {
  return (
    <svg className="home-nav-icon" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
      />
    </svg>
  )
}

function IconUser() {
  return (
    <svg className="home-nav-icon home-nav-icon--sm" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"
      />
    </svg>
  )
}

function IconBag() {
  return (
    <svg className="home-nav-icon" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M18 6h-2c0-2.21-1.79-4-4-4S8 3.79 8 6H6c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2zm-6-2c1.1 0 2 .9 2 2h-4c0-1.1.9-2 2-2zm6 16H6V8h2v2h2V8h8v2h2V8h2v12z"
      />
    </svg>
  )
}

function TopNav({ cartCountOverride }) {
  const navigate = useNavigate()
  const [currentUser, setCurrentUser] = useState(null)
  const [userReady, setUserReady] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [cartCount, setCartCount] = useState(0)
  const menuRef = useRef(null)

  useEffect(() => {
    let cancelled = false
    const loadUser = async () => {
      const token = getStoredAuthToken()
      if (!token) {
        if (!cancelled) {
          setCurrentUser(null)
          setUserReady(true)
        }
        return
      }
      try {
        const user = await fetchCurrentUser(token)
        if (!cancelled) setCurrentUser(user || null)
      } catch {
        if (!cancelled) setCurrentUser(null)
      } finally {
        if (!cancelled) setUserReady(true)
      }
    }
    loadUser()
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (typeof cartCountOverride === 'number') return
    let cancelled = false
    const loadCartCount = async () => {
      const token = getStoredAuthToken()
      if (!token) {
        if (!cancelled) setCartCount(0)
        return
      }
      try {
        const cart = await fetchMyCart(token)
        const items = Array.isArray(cart?.items) ? cart.items : []
        if (!cancelled) setCartCount(items.length)
      } catch {
        if (!cancelled) setCartCount(0)
      }
    }
    loadCartCount()
    return () => {
      cancelled = true
    }
  }, [cartCountOverride])

  useEffect(() => {
    if (!menuOpen) return
    const handlePointerDown = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false)
      }
    }
    document.addEventListener('pointerdown', handlePointerDown)
    return () => document.removeEventListener('pointerdown', handlePointerDown)
  }, [menuOpen])

  const handleLogout = () => {
    clearStoredAuthToken()
    setCurrentUser(null)
    setMenuOpen(false)
    setCartCount(0)
    navigate('/', { replace: true })
  }

  const token = getStoredAuthToken()
  const hasTokenWhileLoading = !userReady && token
  const isAdmin = currentUser?.user_type === 'admin'
  const displayName =
    currentUser?.name != null && String(currentUser.name).trim() !== ''
      ? String(currentUser.name).trim()
      : currentUser?.email
        ? String(currentUser.email).split('@')[0]
        : '고객'

  const shownCartCount =
    typeof cartCountOverride === 'number' ? Math.max(0, cartCountOverride) : Math.max(0, cartCount)

  return (
    <header className="home-nav">
      <div className="home-nav-inner">
        <Link to="/" className="home-nav-logo">
          CIDER
        </Link>

        <nav className="home-nav-links" aria-label="주요 메뉴">
          <a href="#new" className="home-nav-link">
            신상품
          </a>
          <a href="#clothing" className="home-nav-link">
            의류
          </a>
          <a href="#acc" className="home-nav-link">
            액세서리
          </a>
          <a href="#sale" className="home-nav-link home-nav-link--sale">
            세일
          </a>
        </nav>

        <div className="home-nav-search">
          <IconSearch />
          <input type="search" placeholder="검색" className="home-nav-search-input" aria-label="상품 검색" />
        </div>

        <div className="home-nav-actions">
          <button type="button" className="home-nav-icon-btn" aria-label="위시리스트">
            <IconHeart />
          </button>

          {!userReady && hasTokenWhileLoading ? (
            <span className="home-nav-user-slot home-nav-user-slot--loading" aria-hidden>
              …
            </span>
          ) : !userReady ? (
            <Link to="/login" className="home-nav-login">
              <IconUser />
              로그인
            </Link>
          ) : currentUser ? (
            <div className="home-user-menu" ref={menuRef}>
              <button
                type="button"
                className="home-user-menu-trigger home-user-menu-trigger--nav"
                aria-expanded={menuOpen}
                aria-haspopup="true"
                aria-controls="home-user-dropdown"
                id="home-user-menu-button"
                onClick={() => setMenuOpen((o) => !o)}
              >
                <span>{displayName}님 환영합니다</span>
                <svg
                  className={`home-user-chevron${menuOpen ? ' home-user-chevron--open' : ''}`}
                  width="10"
                  height="10"
                  viewBox="0 0 12 12"
                  aria-hidden="true"
                >
                  <path fill="currentColor" d="M6 8L1 3h10L6 8z" />
                </svg>
              </button>
              {menuOpen ? (
                <div
                  id="home-user-dropdown"
                  className="home-user-dropdown"
                  role="menu"
                  aria-labelledby="home-user-menu-button"
                >
                  <Link to="/orders" className="home-user-dropdown-item" role="menuitem" onClick={() => setMenuOpen(false)}>
                    주문 목록 보기
                  </Link>
                  <button type="button" className="home-user-dropdown-item" role="menuitem" onClick={handleLogout}>
                    로그아웃
                  </button>
                </div>
              ) : null}
            </div>
          ) : (
            <Link to="/login" className="home-nav-login">
              <IconUser />
              로그인
            </Link>
          )}

          {userReady && isAdmin ? (
            <Link to="/admin" className="home-nav-admin">
              어드민
            </Link>
          ) : null}

          <Link to="/cart" className="home-nav-cart" aria-label={`장바구니, 상품 ${shownCartCount}개`}>
            <IconBag />
            {shownCartCount > 0 ? <span className="home-nav-cart-badge">{shownCartCount}</span> : null}
          </Link>
        </div>
      </div>
    </header>
  )
}

export default TopNav
