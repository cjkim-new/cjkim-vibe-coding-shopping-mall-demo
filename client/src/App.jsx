// 앱 라우팅 — 메인 / 로그인 / 회원가입
import { Routes, Route } from 'react-router-dom'
import PrivateRoute from './components/PrivateRoute.jsx'
import HomePage from './pages/HomePage.jsx'
import CartPage from './pages/CartPage.jsx'
import LoginPage from './pages/LoginPage.jsx'
import SignUpPage from './pages/SignUpPage.jsx'
import ProductDetailPage from './pages/ProductDetailPage.jsx'
import CheckoutPage from './pages/CheckoutPage.jsx'
import OrderResultPage from './pages/OrderResultPage.jsx'
import MyOrdersPage from './pages/MyOrdersPage.jsx'
import AdminPage from './pages/admin/AdminPage.jsx'
import AdminOrdersPage from './pages/admin/AdminOrdersPage.jsx'
import AdminProductsLayout from './pages/admin/AdminProductsLayout.jsx'
import AdminProductListPage from './pages/admin/AdminProductListPage.jsx'
import AdminProductRegisterPage from './pages/admin/AdminProductRegisterPage.jsx'
import ShippingTrackingPage from './pages/admin/ShippingTrackingPage.jsx'
import './App.css'

function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/products/:productId" element={<ProductDetailPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/signup" element={<SignUpPage />} />

      {/* 로그인 필수 */}
      <Route path="/cart" element={<PrivateRoute><CartPage /></PrivateRoute>} />
      <Route path="/checkout" element={<PrivateRoute><CheckoutPage /></PrivateRoute>} />
      <Route path="/order-result" element={<PrivateRoute><OrderResultPage /></PrivateRoute>} />
      <Route path="/orders" element={<PrivateRoute><MyOrdersPage /></PrivateRoute>} />

      {/* 관리자 전용 */}
      <Route path="/admin" element={<PrivateRoute adminOnly><AdminPage /></PrivateRoute>} />
      <Route path="/admin/orders" element={<PrivateRoute adminOnly><AdminOrdersPage /></PrivateRoute>} />
      <Route path="/admin/orders/:orderId/tracking" element={<PrivateRoute adminOnly><ShippingTrackingPage /></PrivateRoute>} />
      <Route path="/admin/products" element={<PrivateRoute adminOnly><AdminProductsLayout /></PrivateRoute>}>
        <Route index element={<AdminProductListPage />} />
        <Route path="register" element={<AdminProductRegisterPage />} />
      </Route>
    </Routes>
  )
}

export default App
