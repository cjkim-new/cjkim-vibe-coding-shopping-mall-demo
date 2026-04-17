// authenticateToken 이후 — JWT 가 아니라 DB 의 user_type 으로 관리자 여부 판단
// (로그인 후 MongoDB 에서 admin 으로 바꾼 경우에도 재로그인 없이 반영됨)
const mongoose = require("mongoose");
const User = require("../models/User");

const requireAdmin = async (req, res, next) => {
  try {
    const userId = req.auth?.userId;

    if (!userId || !mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(403).json({
        message: "관리자만 접근할 수 있습니다.",
        error: "Forbidden",
      });
    }

    const user = await User.findById(userId).select("user_type");
    if (!user || user.user_type !== "admin") {
      return res.status(403).json({
        message: "관리자만 접근할 수 있습니다.",
        error: "Forbidden",
      });
    }

    next();
  } catch (err) {
    return res.status(500).json({
      message: "권한 확인 중 오류가 발생했습니다.",
      error: err.message,
    });
  }
};

module.exports = requireAdmin;
