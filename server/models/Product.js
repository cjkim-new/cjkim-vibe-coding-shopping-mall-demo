// 상품 컬렉션 스키마 — 상품 등록용 (sku 유니크, 설명은 선택)
const mongoose = require("mongoose");

const productSchema = new mongoose.Schema(
  {
    sku: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    price: {
      type: Number,
      required: true,
      min: 0,
    },
    // 예: 상의, 하의, 아우터 등 (자유 문자열)
    category: {
      type: String,
      required: true,
      trim: true,
    },
    // 이미지 URL 또는 저장 경로
    image: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      required: false,
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("Product", productSchema);
