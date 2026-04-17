// 장바구니 API — 인증된 사용자 본인 카트 CRUD
const express = require("express");
const authenticateToken = require("../middleware/authenticateToken");
const {
  addCartItem,
  getMyCart,
  updateCartItemQuantity,
  removeCartItem,
  clearCart,
} = require("../controllers/cartController");

const router = express.Router();

router.get("/api/cart", authenticateToken, getMyCart);
router.post("/api/cart/items", authenticateToken, addCartItem);
router.put("/api/cart/items/:productId", authenticateToken, updateCartItemQuantity);
router.delete("/api/cart/items/:productId", authenticateToken, removeCartItem);
router.delete("/api/cart", authenticateToken, clearCart);

module.exports = router;
