// 장바구니 API — 사용자별 카트 CRUD
const mongoose = require("mongoose");
const Cart = require("../models/Cart");
const Product = require("../models/Product");

// userId 기준으로 장바구니를 조회하고, 없으면 생성
const getOrCreateCart = async (userId) => {
  let cart = await Cart.findOne({ user: userId });
  if (!cart) {
    cart = await Cart.create({ user: userId, items: [] });
  }
  return cart;
};

// 공통 조회 응답용 — 상품 상세 일부와 함께 반환
const loadCartForResponse = async (userId) =>
  Cart.findOne({ user: userId }).populate("items.product", "name price image category sku");

// POST /api/cart/items — 상품 추가 (이미 있으면 수량 증가)
const addCartItem = async (req, res) => {
  try {
    const userId = req.auth?.userId;
    if (!userId || !mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(401).json({ message: "인증에 실패했습니다.", error: "Invalid token payload" });
    }

    const { productId, sku, quantity } = req.body;
    const qty = quantity === undefined ? 1 : Number(quantity);

    if (!Number.isInteger(qty) || qty < 1) {
      return res.status(400).json({ message: "수량은 1 이상의 정수여야 합니다.", error: "Invalid quantity" });
    }

    // productId 우선, 없으면 sku 로 검색
    let product = null;
    if (productId && mongoose.Types.ObjectId.isValid(productId)) {
      product = await Product.findById(productId);
    } else if (sku && String(sku).trim() !== "") {
      product = await Product.findOne({ sku: String(sku).trim() });
    }

    if (!product) {
      return res.status(404).json({ message: "상품을 찾을 수 없습니다.", error: "Product not found" });
    }

    const cart = await getOrCreateCart(userId);
    const index = cart.items.findIndex((it) => String(it.product) === String(product._id));

    if (index >= 0) {
      cart.items[index].quantity += qty;
      cart.items[index].sku = product.sku;
    } else {
      cart.items.push({
        product: product._id,
        sku: product.sku,
        quantity: qty,
      });
    }

    await cart.save();
    const populated = await loadCartForResponse(userId);
    return res.status(200).json(populated);
  } catch (error) {
    return res.status(500).json({ message: "장바구니에 상품을 추가하지 못했습니다.", error: error.message });
  }
};

// GET /api/cart — 내 장바구니 조회
const getMyCart = async (req, res) => {
  try {
    const userId = req.auth?.userId;
    if (!userId || !mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(401).json({ message: "인증에 실패했습니다.", error: "Invalid token payload" });
    }

    const cart = await getOrCreateCart(userId);
    const populated = await Cart.findById(cart._id).populate("items.product", "name price image category sku");
    return res.status(200).json(populated);
  } catch (error) {
    return res.status(500).json({ message: "장바구니를 불러오지 못했습니다.", error: error.message });
  }
};

// PUT /api/cart/items/:productId — 특정 상품 수량 변경
const updateCartItemQuantity = async (req, res) => {
  try {
    const userId = req.auth?.userId;
    if (!userId || !mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(401).json({ message: "인증에 실패했습니다.", error: "Invalid token payload" });
    }

    const { productId } = req.params;
    const { quantity } = req.body;
    if (!mongoose.Types.ObjectId.isValid(productId)) {
      return res.status(400).json({ message: "잘못된 상품 ID 입니다.", error: "Invalid product id" });
    }

    const qty = Number(quantity);
    if (!Number.isInteger(qty) || qty < 1) {
      return res.status(400).json({ message: "수량은 1 이상의 정수여야 합니다.", error: "Invalid quantity" });
    }

    const cart = await getOrCreateCart(userId);
    const index = cart.items.findIndex((it) => String(it.product) === String(productId));
    if (index < 0) {
      return res.status(404).json({ message: "장바구니에 해당 상품이 없습니다.", error: "Cart item not found" });
    }

    cart.items[index].quantity = qty;
    await cart.save();
    const populated = await loadCartForResponse(userId);
    return res.status(200).json(populated);
  } catch (error) {
    return res.status(500).json({ message: "장바구니 수량을 수정하지 못했습니다.", error: error.message });
  }
};

// DELETE /api/cart/items/:productId — 특정 상품 제거
const removeCartItem = async (req, res) => {
  try {
    const userId = req.auth?.userId;
    if (!userId || !mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(401).json({ message: "인증에 실패했습니다.", error: "Invalid token payload" });
    }

    const { productId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(productId)) {
      return res.status(400).json({ message: "잘못된 상품 ID 입니다.", error: "Invalid product id" });
    }

    const cart = await getOrCreateCart(userId);
    const before = cart.items.length;
    cart.items = cart.items.filter((it) => String(it.product) !== String(productId));
    if (before === cart.items.length) {
      return res.status(404).json({ message: "장바구니에 해당 상품이 없습니다.", error: "Cart item not found" });
    }

    await cart.save();
    const populated = await loadCartForResponse(userId);
    return res.status(200).json(populated);
  } catch (error) {
    return res.status(500).json({ message: "장바구니 상품을 삭제하지 못했습니다.", error: error.message });
  }
};

// DELETE /api/cart — 장바구니 비우기
const clearCart = async (req, res) => {
  try {
    const userId = req.auth?.userId;
    if (!userId || !mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(401).json({ message: "인증에 실패했습니다.", error: "Invalid token payload" });
    }

    const cart = await getOrCreateCart(userId);
    cart.items = [];
    await cart.save();
    return res.status(200).json(cart);
  } catch (error) {
    return res.status(500).json({ message: "장바구니를 비우지 못했습니다.", error: error.message });
  }
};

module.exports = {
  addCartItem,
  getMyCart,
  updateCartItemQuantity,
  removeCartItem,
  clearCart,
};
