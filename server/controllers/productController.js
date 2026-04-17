// 상품 API — Product 모델 CRUD
const mongoose = require("mongoose");
const Product = require("../models/Product");

const PRODUCT_FIELDS = ["sku", "name", "price", "category", "image", "description"];

// 요청 body 에서 허용 필드만 골라 객체로 만든다 (부분 수정용)
const pickProductPayload = (body) => {
  const payload = {};
  for (const key of PRODUCT_FIELDS) {
    if (Object.prototype.hasOwnProperty.call(body, key)) {
      payload[key] = body[key];
    }
  }
  return payload;
};

// MongoDB duplicate key (예: sku 유니크 위반)
const isDuplicateKeyError = (error) => error && error.code === 11000;

// POST /api/products — 필수 필드 검증 후 생성
const createProduct = async (req, res) => {
  try {
    const { sku, name, price, category, image, description } = req.body;

    const missing = [];
    if (sku === undefined || sku === null || String(sku).trim() === "") missing.push("sku");
    if (name === undefined || name === null || String(name).trim() === "") missing.push("name");
    if (price === undefined || price === null || Number.isNaN(Number(price))) missing.push("price");
    if (category === undefined || category === null || String(category).trim() === "")
      missing.push("category");
    if (image === undefined || image === null || String(image).trim() === "") missing.push("image");

    if (missing.length > 0) {
      return res.status(400).json({
        message: "상품 등록에 필요한 값이 없습니다.",
        error: `필수: ${missing.join(", ")}`,
      });
    }

    const priceNum = Number(price);
    if (priceNum < 0) {
      return res.status(400).json({
        message: "가격이 올바르지 않습니다.",
        error: "price must be >= 0",
      });
    }

    const doc = {
      sku: String(sku).trim(),
      name: String(name).trim(),
      price: priceNum,
      category: String(category).trim(),
      image: String(image).trim(),
    };
    if (description !== undefined && description !== null && String(description).trim() !== "") {
      doc.description = String(description).trim();
    }

    const product = await Product.create(doc);
    return res.status(201).json(product);
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      return res.status(409).json({
        message: "이미 사용 중인 SKU 입니다.",
        error: "Duplicate sku",
      });
    }
    return res.status(400).json({
      message: "상품을 등록하지 못했습니다.",
      error: error.message,
    });
  }
};

// GET /api/products — 목록 (기본 페이지당 2개, all=true면 전체)
const getProducts = async (req, res) => {
  try {
    const all = String(req.query.all || "").toLowerCase() === "true";
    if (all) {
      const items = await Product.find().sort({ createdAt: -1 });
      return res.status(200).json({
        items,
        pagination: {
          page: 1,
          limit: items.length || 1,
          totalItems: items.length,
          totalPages: 1,
        },
      });
    }

    const pageRaw = Number(req.query.page);
    const page = Number.isInteger(pageRaw) && pageRaw > 0 ? pageRaw : 1;
    const limit = 2;
    const skip = (page - 1) * limit;

    const [totalItems, products] = await Promise.all([
      Product.countDocuments(),
      Product.find().sort({ createdAt: -1 }).skip(skip).limit(limit),
    ]);

    const totalPages = Math.max(1, Math.ceil(totalItems / limit));

    return res.status(200).json({
      items: products,
      pagination: {
        page,
        limit,
        totalItems,
        totalPages,
      },
    });
  } catch (error) {
    return res.status(500).json({
      message: "상품 목록을 불러오지 못했습니다.",
      error: error.message,
    });
  }
};

// GET /api/products/:id — 단건 (MongoDB ObjectId)
const getProductById = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        message: "잘못된 상품 ID 입니다.",
        error: "Invalid product id",
      });
    }

    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({
        message: "상품을 찾을 수 없습니다.",
        error: "Product not found",
      });
    }

    return res.status(200).json(product);
  } catch (error) {
    return res.status(500).json({
      message: "상품을 불러오지 못했습니다.",
      error: error.message,
    });
  }
};

// PUT /api/products/:id — 허용 필드만 부분 갱신
const updateProduct = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        message: "잘못된 상품 ID 입니다.",
        error: "Invalid product id",
      });
    }

    const raw = pickProductPayload(req.body);
    if (Object.keys(raw).length === 0) {
      return res.status(400).json({
        message: "갱신할 필드를 보내 주세요.",
        error: "Empty update body",
      });
    }

    const updatePayload = { ...raw };

    if (Object.prototype.hasOwnProperty.call(updatePayload, "sku")) {
      if (updatePayload.sku === null || String(updatePayload.sku).trim() === "") {
        return res.status(400).json({
          message: "SKU 는 비울 수 없습니다.",
          error: "Invalid sku",
        });
      }
      updatePayload.sku = String(updatePayload.sku).trim();
    }
    if (Object.prototype.hasOwnProperty.call(updatePayload, "name")) {
      if (updatePayload.name === null || String(updatePayload.name).trim() === "") {
        return res.status(400).json({
          message: "상품 이름은 비울 수 없습니다.",
          error: "Invalid name",
        });
      }
      updatePayload.name = String(updatePayload.name).trim();
    }
    if (Object.prototype.hasOwnProperty.call(updatePayload, "category")) {
      if (updatePayload.category === null || String(updatePayload.category).trim() === "") {
        return res.status(400).json({
          message: "카테고리는 비울 수 없습니다.",
          error: "Invalid category",
        });
      }
      updatePayload.category = String(updatePayload.category).trim();
    }
    if (Object.prototype.hasOwnProperty.call(updatePayload, "image")) {
      if (updatePayload.image === null || String(updatePayload.image).trim() === "") {
        return res.status(400).json({
          message: "이미지는 비울 수 없습니다.",
          error: "Invalid image",
        });
      }
      updatePayload.image = String(updatePayload.image).trim();
    }
    if (Object.prototype.hasOwnProperty.call(updatePayload, "price")) {
      const p = Number(updatePayload.price);
      if (Number.isNaN(p) || p < 0) {
        return res.status(400).json({
          message: "가격이 올바르지 않습니다.",
          error: "Invalid price",
        });
      }
      updatePayload.price = p;
    }
    if (Object.prototype.hasOwnProperty.call(updatePayload, "description")) {
      if (updatePayload.description === null || updatePayload.description === "") {
        updatePayload.description = undefined;
      } else {
        updatePayload.description = String(updatePayload.description).trim();
      }
    }

    const updated = await Product.findByIdAndUpdate(req.params.id, updatePayload, {
      new: true,
      runValidators: true,
    });

    if (!updated) {
      return res.status(404).json({
        message: "상품을 찾을 수 없습니다.",
        error: "Product not found",
      });
    }

    return res.status(200).json(updated);
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      return res.status(409).json({
        message: "이미 사용 중인 SKU 입니다.",
        error: "Duplicate sku",
      });
    }
    return res.status(400).json({
      message: "상품을 수정하지 못했습니다.",
      error: error.message,
    });
  }
};

// DELETE /api/products/:id — 삭제
const deleteProduct = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        message: "잘못된 상품 ID 입니다.",
        error: "Invalid product id",
      });
    }

    const deleted = await Product.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({
        message: "상품을 찾을 수 없습니다.",
        error: "Product not found",
      });
    }

    return res.status(200).json({
      message: "상품이 삭제되었습니다.",
      product: deleted,
    });
  } catch (error) {
    return res.status(500).json({
      message: "상품을 삭제하지 못했습니다.",
      error: error.message,
    });
  }
};

module.exports = {
  createProduct,
  getProducts,
  getProductById,
  updateProduct,
  deleteProduct,
};
