// Authorization: Bearer <JWT> 검증 후 req.auth 에 userId 등 설정
const jwt = require("jsonwebtoken");

const authenticateToken = (req, res, next) => {
  const authHeader = req.headers.authorization;
  const token =
    authHeader && authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : null;

  if (!token) {
    return res.status(401).json({
      message: "인증이 필요합니다.",
      error: "Access token is missing",
    });
  }

  if (!process.env.JWT_SECRET) {
    return res.status(500).json({
      message: "서버 설정 오류",
      error: "Server configuration error",
    });
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.auth = {
      userId: payload.sub,
      email: payload.email,
      user_type: payload.user_type,
    };
    next();
  } catch (err) {
    const expired = err.name === "TokenExpiredError";
    return res.status(401).json({
      message: "인증에 실패했습니다.",
      error: expired ? "Token expired" : "Invalid or malformed token",
    });
  }
};

module.exports = authenticateToken;
