// 주문 API — 결제 성공 콜백 데이터 기반 주문 생성 (중복 체크 + 결제 검증 포함)
const mongoose = require("mongoose");
const Cart = require("../models/Cart");
const Order = require("../models/Order");
const {
  getDemoTrackingQuery,
  fetchSweetTrackerTrackingInfo,
  buildHistoryFromSweetTrackerPayload,
} = require("../utils/sweetTracker");

const RAW_PORTONE_SECRET = (process.env.PORTONE_API_SECRET || "").trim();
const PORTONE_API_SECRET = /^[\x20-\x7E]+$/.test(RAW_PORTONE_SECRET) ? RAW_PORTONE_SECRET : "";
const PORTONE_API_BASE = "https://api.portone.io";

const toSafeString = (value) => String(value || "").trim();

const generateOrderNumber = () => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  const rand = Math.floor(Math.random() * 900000) + 100000;
  return `ORD-${y}${m}${d}-${rand}`;
};

/**
 * PortOne V2 API로 결제 건을 조회하여 상태와 금액을 검증한다.
 * @returns {{ ok: boolean, payment?: object, error?: string }}
 */
const verifyPaymentWithPortOne = async (paymentId) => {
  if (!PORTONE_API_SECRET) {
    return { ok: false, error: "서버에 PORTONE_API_SECRET이 설정되지 않았습니다." };
  }
  try {
    const res = await fetch(`${PORTONE_API_BASE}/payments/${encodeURIComponent(paymentId)}`, {
      method: "GET",
      headers: {
        Authorization: `PortOne ${PORTONE_API_SECRET}`,
        "Content-Type": "application/json",
      },
    });
    if (!res.ok) {
      const body = await res.text();
      return { ok: false, error: `PortOne API ${res.status}: ${body}` };
    }
    const payment = await res.json();
    return { ok: true, payment };
  } catch (err) {
    return { ok: false, error: `PortOne API 호출 실패: ${err.message}` };
  }
};

// POST /api/orders/complete
const completeOrderAfterPayment = async (req, res) => {
  try {
    const userId = req.auth?.userId;
    if (!userId || !mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(401).json({ message: "인증에 실패했습니다.", error: "Invalid token payload" });
    }

    const {
      impUid,
      merchantUid,
      paymentMethod,
      shippingFee,
      buyerName,
      buyerTel,
      baseAddress,
      detailAddress,
      memo,
    } = req.body || {};

    if (!toSafeString(impUid) || !toSafeString(merchantUid)) {
      return res.status(400).json({ message: "결제 식별값이 누락되었습니다.", error: "Missing payment ids" });
    }

    if (!toSafeString(buyerName) || !toSafeString(buyerTel) || !toSafeString(baseAddress)) {
      return res.status(400).json({ message: "배송 정보가 누락되었습니다.", error: "Missing shipping fields" });
    }

    // ── 1. 주문 중복 체크 ──
    const existingByPayment = await Order.findOne({
      "payment.transactionId": toSafeString(impUid),
    }).lean();
    if (existingByPayment) {
      return res.status(409).json({
        message: "이미 처리된 결제입니다.",
        error: "Duplicate payment",
        orderNumber: existingByPayment.orderNumber,
      });
    }

    // ── 2. PortOne V2 결제 검증 ──
    const cart = await Cart.findOne({ user: userId }).populate("items.product", "name price image sku");
    if (!cart || !Array.isArray(cart.items) || cart.items.length === 0) {
      return res.status(400).json({ message: "주문할 장바구니 상품이 없습니다.", error: "Empty cart" });
    }

    const orderItems = cart.items
      .map((item) => {
        const product = item.product;
        const qty = Number(item.quantity || 0);
        const unitPrice = Number(product?.price || 0);
        if (!product?._id || qty < 1) return null;
        return {
          product: product._id,
          sku: toSafeString(item.sku || product.sku),
          name: toSafeString(product.name || item.sku),
          image: toSafeString(product.image),
          unitPrice,
          quantity: qty,
          lineTotal: unitPrice * qty,
        };
      })
      .filter(Boolean);

    if (orderItems.length === 0) {
      return res.status(400).json({ message: "유효한 주문 상품이 없습니다.", error: "Invalid cart items" });
    }

    const subtotal = orderItems.reduce((sum, item) => sum + Number(item.lineTotal || 0), 0);
    const safeShippingFee = Number.isFinite(Number(shippingFee)) ? Math.max(0, Number(shippingFee)) : 0;
    const expectedTotal = subtotal + safeShippingFee;

    // ── 2. PortOne V2 결제 검증 (API 시크릿 미설정 시 검증 건너뜀) ──
    let paymentVerified = false;
    let portonePayment = null;

    const verification = await verifyPaymentWithPortOne(toSafeString(impUid));
    if (verification.ok) {
      portonePayment = verification.payment;
      const portoneStatus = portonePayment.status;

      if (portoneStatus !== "PAID") {
        return res.status(400).json({
          message: `결제가 완료되지 않았습니다. (상태: ${portoneStatus})`,
          error: "Payment not paid",
        });
      }

      const paidAmount = Number(portonePayment.amount?.total ?? portonePayment.totalAmount ?? 0);
      if (paidAmount !== expectedTotal) {
        return res.status(400).json({
          message: `결제 금액이 일치하지 않습니다. (결제: ${paidAmount}원 / 주문: ${expectedTotal}원)`,
          error: "Amount mismatch",
        });
      }

      paymentVerified = true;
    }

    // ── 3. 주문 생성 ──
    const method = ["card", "kakao_pay", "naver_pay", "bank_transfer"].includes(paymentMethod)
      ? paymentMethod
      : "card";

    const order = await Order.create({
      orderNumber: generateOrderNumber(),
      user: userId,
      items: orderItems,
      pricing: {
        subtotal,
        shippingFee: safeShippingFee,
        discount: 0,
        total: expectedTotal,
      },
      shippingAddress: {
        recipientName: toSafeString(buyerName),
        phone: toSafeString(buyerTel),
        address: toSafeString(baseAddress),
        detailAddress: toSafeString(detailAddress),
        memo: toSafeString(memo),
      },
      status: "paid",
      payment: {
        method,
        status: "paid",
        transactionId: toSafeString(impUid),
        paidAt: portonePayment?.paidAt ? new Date(portonePayment.paidAt) : new Date(),
      },
    });

    cart.items = [];
    await cart.save();

    return res.status(201).json({
      message: "주문이 생성되었습니다.",
      orderId: order._id,
      orderNumber: order.orderNumber,
      merchantUid: toSafeString(merchantUid),
      impUid: toSafeString(impUid),
      paymentVerified,
    });
  } catch (error) {
    if (error?.code === 11000) {
      return res.status(409).json({ message: "주문번호가 중복되어 다시 시도해주세요.", error: error.message });
    }
    return res.status(500).json({ message: "주문 생성에 실패했습니다.", error: error.message });
  }
};

// GET /api/orders/my
const getMyOrders = async (req, res) => {
  try {
    const userId = req.auth?.userId;
    if (!userId || !mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(401).json({ message: "인증에 실패했습니다.", error: "Invalid token payload" });
    }

    const orders = await Order.find({ user: userId })
      .sort({ createdAt: -1 })
      .lean();

    return res.json({ orders });
  } catch (error) {
    return res.status(500).json({ message: "주문 목록을 불러오지 못했습니다.", error: error.message });
  }
};

// GET /api/orders (관리자 전용 — 전체 주문 조회)
const getAllOrders = async (req, res) => {
  try {
    const orders = await Order.find()
      .sort({ createdAt: -1 })
      .populate("user", "name email phone")
      .lean();

    return res.json({ orders });
  } catch (error) {
    return res.status(500).json({ message: "주문 목록을 불러오지 못했습니다.", error: error.message });
  }
};

// PATCH /api/orders/:orderId/status (관리자 전용 — 주문 상태 변경)
const updateOrderStatus = async (req, res) => {
  try {
    const { orderId } = req.params;
    const { status } = req.body || {};

    const validStatuses = ["pending", "paid", "preparing", "shipping_started", "shipped", "delivered", "cancelled"];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ message: `유효하지 않은 상태입니다: ${status}`, error: "Invalid status" });
    }

    const order = await Order.findByIdAndUpdate(orderId, { status }, { new: true }).lean();
    if (!order) {
      return res.status(404).json({ message: "주문을 찾을 수 없습니다.", error: "Not found" });
    }

    return res.json({ message: "주문 상태가 변경되었습니다.", order });
  } catch (error) {
    return res.status(500).json({ message: "상태 변경에 실패했습니다.", error: error.message });
  }
};

// GET /api/orders/:orderId/tracking
const getOrderTracking = async (req, res) => {
  try {
    const { orderId } = req.params;
    const order = await Order.findById(orderId)
      .select("orderNumber status items pricing tracking payment createdAt updatedAt shippingAddress")
      .lean();

    if (!order) {
      return res.status(404).json({ message: "주문을 찾을 수 없습니다.", error: "Not found" });
    }

    const stored = order.tracking || {};
    const storedHistory = Array.isArray(stored.history) ? stored.history : [];
    const baseTracking = {
      carrier: String(stored.carrier || "").trim(),
      trackingNumber: String(stored.trackingNumber || "").trim(),
      history: storedHistory,
    };

    const demoQuery = getDemoTrackingQuery(order.status);
    const apiKey = (process.env.SWEETTRACKER_API_KEY || "").trim();

    if (!demoQuery || !apiKey) {
      return res.json({ order: { ...order, tracking: baseTracking } });
    }

    const st = await fetchSweetTrackerTrackingInfo({
      apiKey,
      tCode: demoQuery.tCode,
      tInvoice: demoQuery.invoice,
    });

    if (!st.ok) {
      const hasStored = baseTracking.history.length > 0 || baseTracking.carrier || baseTracking.trackingNumber;
      return res.json({
        order: {
          ...order,
          tracking: {
            ...baseTracking,
            carrier: baseTracking.carrier || demoQuery.carrier,
            trackingNumber: baseTracking.trackingNumber || demoQuery.invoice,
            history: hasStored ? baseTracking.history : [],
            ...(hasStored ? {} : { lookupMessage: st.error }),
          },
        },
      });
    }

    const payload = st.data;
    const historyFromApi = buildHistoryFromSweetTrackerPayload(payload);
    const apiOk = payload.result === "Y" && historyFromApi.length > 0;

    if (apiOk) {
      return res.json({
        order: {
          ...order,
          tracking: {
            carrier: demoQuery.carrier,
            trackingNumber: demoQuery.invoice,
            history: historyFromApi,
          },
        },
      });
    }

    const hint =
      payload.msg ||
      (payload.result === "N"
        ? "스마트택배에서 해당 운송장의 단계 정보를 찾지 못했습니다. (미집화·만료 등)"
        : "조회된 배송 단계 정보가 없습니다.");

    const hasStored = baseTracking.history.length > 0 || baseTracking.carrier || baseTracking.trackingNumber;

    return res.json({
      order: {
        ...order,
        tracking: {
          ...baseTracking,
          carrier: baseTracking.carrier || demoQuery.carrier,
          trackingNumber: baseTracking.trackingNumber || demoQuery.invoice,
          history: hasStored ? baseTracking.history : [],
          ...(hasStored ? {} : { lookupMessage: hint }),
        },
      },
    });
  } catch (error) {
    return res.status(500).json({ message: "배송 조회에 실패했습니다.", error: error.message });
  }
};

// PUT /api/orders/:orderId/tracking (관리자 전용 — 배송 추적 정보 저장)
const updateOrderTracking = async (req, res) => {
  try {
    const { orderId } = req.params;
    const { carrier, trackingNumber, history } = req.body || {};

    const update = {};
    if (carrier !== undefined) update["tracking.carrier"] = String(carrier || "").trim();
    if (trackingNumber !== undefined) update["tracking.trackingNumber"] = String(trackingNumber || "").trim();
    if (Array.isArray(history)) update["tracking.history"] = history;

    const order = await Order.findByIdAndUpdate(orderId, { $set: update }, { new: true }).lean();
    if (!order) {
      return res.status(404).json({ message: "주문을 찾을 수 없습니다.", error: "Not found" });
    }

    return res.json({ message: "배송 정보가 업데이트되었습니다.", order });
  } catch (error) {
    return res.status(500).json({ message: "배송 정보 저장에 실패했습니다.", error: error.message });
  }
};

module.exports = {
  completeOrderAfterPayment,
  getMyOrders,
  getAllOrders,
  updateOrderStatus,
  getOrderTracking,
  updateOrderTracking,
};
