// 주문 컬렉션 스키마 — 주문 시점 상품/금액 스냅샷 저장
const mongoose = require("mongoose");

const orderItemSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },
    // 주문 시점 sku/name/price 를 함께 저장해 상품 변경과 분리
    sku: {
      type: String,
      required: true,
      trim: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    image: {
      type: String,
      required: false,
      trim: true,
      default: "",
    },
    unitPrice: {
      type: Number,
      required: true,
      min: 0,
    },
    quantity: {
      type: Number,
      required: true,
      min: 1,
    },
    lineTotal: {
      type: Number,
      required: true,
      min: 0,
    },
  },
  {
    _id: false,
  }
);

const orderSchema = new mongoose.Schema(
  {
    // 화면/고객센터에서 쓰기 쉬운 주문번호
    orderNumber: {
      type: String,
      required: true,
      unique: true,
      index: true,
      trim: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    items: {
      type: [orderItemSchema],
      required: true,
      validate: {
        validator: (v) => Array.isArray(v) && v.length > 0,
        message: "주문 상품은 최소 1개 이상이어야 합니다.",
      },
    },
    pricing: {
      subtotal: {
        type: Number,
        required: true,
        min: 0,
      },
      shippingFee: {
        type: Number,
        required: true,
        min: 0,
        default: 0,
      },
      discount: {
        type: Number,
        required: true,
        min: 0,
        default: 0,
      },
      total: {
        type: Number,
        required: true,
        min: 0,
      },
    },
    shippingAddress: {
      recipientName: {
        type: String,
        required: true,
        trim: true,
      },
      phone: {
        type: String,
        required: true,
        trim: true,
      },
      address: {
        type: String,
        required: true,
        trim: true,
      },
      detailAddress: {
        type: String,
        required: false,
        trim: true,
        default: "",
      },
      memo: {
        type: String,
        required: false,
        trim: true,
        default: "",
      },
    },
    status: {
      type: String,
      required: true,
      enum: ["pending", "paid", "preparing", "shipping_started", "shipped", "delivered", "cancelled"],
      default: "pending",
      index: true,
    },
    tracking: {
      carrier: {
        type: String,
        trim: true,
        default: "",
      },
      trackingNumber: {
        type: String,
        trim: true,
        default: "",
      },
      history: [
        {
          location: { type: String, trim: true, default: "" },
          timestamp: { type: Date },
          status: { type: String, trim: true, default: "" },
          description: { type: String, trim: true, default: "" },
          _id: false,
        },
      ],
    },
    payment: {
      method: {
        type: String,
        required: true,
        enum: ["card", "bank_transfer", "vbank", "kakao_pay", "naver_pay"],
        default: "card",
      },
      status: {
        type: String,
        required: true,
        enum: ["ready", "paid", "failed", "cancelled", "refunded"],
        default: "ready",
      },
      transactionId: {
        type: String,
        required: false,
        trim: true,
        default: "",
      },
      paidAt: {
        type: Date,
        required: false,
        default: null,
      },
    },
  },
  {
    timestamps: true,
  }
);

orderSchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.model("Order", orderSchema);
