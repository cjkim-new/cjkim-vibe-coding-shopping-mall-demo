// 상품 API — 조회는 공개, 생성·수정·삭제는 관리자 JWT 필요
const express = require("express");
const authenticateToken = require("../middleware/authenticateToken");
const requireAdmin = require("../middleware/requireAdmin");
const {
  createProduct,
  getProducts,
  getProductById,
  updateProduct,
  deleteProduct,
} = require("../controllers/productController");

const router = express.Router();

router.get("/api/products", getProducts);
router.get("/api/products/:id", getProductById);
router.post("/api/products", authenticateToken, requireAdmin, createProduct);
router.put("/api/products/:id", authenticateToken, requireAdmin, updateProduct);
router.delete("/api/products/:id", authenticateToken, requireAdmin, deleteProduct);

module.exports = router;
