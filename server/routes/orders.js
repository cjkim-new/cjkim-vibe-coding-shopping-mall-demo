// 주문 API — 결제 완료 후 주문 생성 + 내 주문 조회 + 관리자 주문 관리
const express = require("express");
const authenticateToken = require("../middleware/authenticateToken");
const requireAdmin = require("../middleware/requireAdmin");
const { completeOrderAfterPayment, getMyOrders, getAllOrders, updateOrderStatus, getOrderTracking, updateOrderTracking } = require("../controllers/orderController");

const router = express.Router();

router.get("/api/orders/my", authenticateToken, getMyOrders);
router.get("/api/orders", authenticateToken, requireAdmin, getAllOrders);
router.get("/api/orders/:orderId/tracking", authenticateToken, getOrderTracking);
router.patch("/api/orders/:orderId/status", authenticateToken, requireAdmin, updateOrderStatus);
router.put("/api/orders/:orderId/tracking", authenticateToken, requireAdmin, updateOrderTracking);
router.post("/api/orders/complete", authenticateToken, completeOrderAfterPayment);

module.exports = router;
