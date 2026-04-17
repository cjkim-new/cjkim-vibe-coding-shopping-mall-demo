// Express 서버 진입점: MongoDB 연결 후 API 제공
const dotenv = require("dotenv");
dotenv.config();

const dns = require("dns");
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const userRouter = require("./routes/users");
const productRouter = require("./routes/products");
const cartRouter = require("./routes/carts");
const postalRouter = require("./routes/postal");
const orderRouter = require("./routes/orders");

const app = express();
// Heroku 등 프록시 뒤에서 req.ip, req.secure 가 X-Forwarded-* 헤더를 신뢰하도록 설정
app.set("trust proxy", 1);
const PORT = process.env.PORT || 5000;

/** Atlas 연결 문자열이 있으면 우선 사용, 없을 때만 로컬(MONGODB_URI 또는 기본값) */
const DEFAULT_LOCAL_MONGODB_URI = "mongodb://127.0.0.1:27017/cjkim-shopping-mall";
const atlasUrl = (process.env.MONGODB_ATLAS_URL || "").trim();
const localUrl = (process.env.MONGODB_URI || "").trim();
const MONGODB_URI = atlasUrl || localUrl || DEFAULT_LOCAL_MONGODB_URI;
const mongoSourceLabel = atlasUrl ? "Atlas" : localUrl ? "local (MONGODB_URI)" : "local (default)";

// Atlas(mongodb+srv://) 사용 시 시스템 DNS가 SRV 레코드 조회를 거부(ECONNREFUSED)하는 환경 대비
// MONGODB_DNS_SERVERS(쉼표구분)가 있으면 그걸 쓰고, 없으면 기본적으로 Google/Cloudflare Public DNS 사용
if (MONGODB_URI.startsWith("mongodb+srv://")) {
  const fallbackDns = (process.env.MONGODB_DNS_SERVERS || "8.8.8.8,1.1.1.1")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  if (fallbackDns.length > 0) {
    dns.setServers(fallbackDns);
  }
}

// CORS — Vite(5173·5174 등)에서 오는 요청 허용
// CORS_ORIGIN 미설정: 요청의 Origin 을 그대로 허용(origin: true, credentials 대응)
// CORS_ORIGIN 설정 시: 쉼표로 구분한 목록만 허용
const parseOrigins = (value) =>
  (value || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

const allowList = parseOrigins(process.env.CORS_ORIGIN);

const corsOptions =
  allowList.length === 0
    ? {
        origin: true,
        credentials: true,
        methods: ["GET", "HEAD", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
        allowedHeaders: ["Content-Type", "Authorization"],
        optionsSuccessStatus: 204,
      }
    : {
        origin(origin, callback) {
          if (!origin || allowList.includes(origin)) {
            callback(null, true);
            return;
          }
          callback(new Error(`CORS blocked for origin: ${origin}`));
        },
        credentials: true,
        methods: ["GET", "HEAD", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
        allowedHeaders: ["Content-Type", "Authorization"],
        optionsSuccessStatus: 204,
      };

app.use(cors(corsOptions));
// 상품 이미지를 data URL 로 보낼 수 있어 본문 크기 여유 확보
app.use(express.json({ limit: "12mb" }));
// 유저 API — POST /api/users/login(로그인), POST /api/users(회원가입) 등 (routes/users.js)
app.use(userRouter);
// 상품 API — Product 스키마(sku·name·price·category·image·description) 기준 CRUD (routes/products.js)
app.use(productRouter);
// 장바구니 API — 사용자별 카트 조회/추가/수정/삭제 (routes/carts.js)
app.use(cartRouter);
// 우편번호 API — 기본주소 검색 (routes/postal.js)
app.use(postalRouter);
// 주문 API — 결제 후 주문 생성 (routes/orders.js)
app.use(orderRouter);

// 루트: 서버 동작 확인용
app.get("/", (req, res) => {
  res.json({
    message: "Shopping mall demo server is running",
  });
});

// 헬스 체크 (모니터링·배포 확인용)
app.get("/health", (req, res) => {
  res.status(200).json({
    status: "ok",
    uptime: process.uptime(),
  });
});

// DB 연결 성공 후에만 HTTP 서버 기동
const startServer = async () => {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log(`Connected to MongoDB (${mongoSourceLabel})`);

    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
      console.log(
        "  → POST /api/users/login, GET /api/users/me (Bearer), POST /api/users, GET /api/users"
      );
      console.log(
        "  → GET/POST /api/products, GET/PUT/DELETE /api/products/:id (쓰기는 관리자 Bearer)"
      );
      console.log(
        "  → GET /api/cart, POST /api/cart/items, PUT/DELETE /api/cart/items/:productId, DELETE /api/cart"
      );
    });
  } catch (error) {
    console.error("Failed to connect to MongoDB:", error.message);
    process.exit(1);
  }
};

startServer();
