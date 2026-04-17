// 유저 API 요청/응답 처리 (DB 접근은 User 모델 사용)
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");

// 비밀번호 해시 강도 (bcrypt salt rounds)
const BCRYPT_SALT_ROUNDS = 10;

// JWT 만료 (.env 의 JWT_EXPIRES_IN, 예: 7d, 24h)
const jwtExpiresIn = () => process.env.JWT_EXPIRES_IN || "7d";

// 로그인 성공 시 Access Token(JWT) 발급 — 이후 API는 Authorization: Bearer <token>
const generateAccessToken = (user) => {
  const payload = {
    sub: String(user._id),
    email: user.email,
    user_type: user.user_type,
  };
  const token = jwt.sign(payload, process.env.JWT_SECRET, {
    expiresIn: jwtExpiresIn(),
  });
  const decoded = jwt.decode(token);
  const expiresAt =
    decoded && decoded.exp ? new Date(decoded.exp * 1000).toISOString() : null;
  return { token, expiresAt };
};

// 평문 비밀번호 → DB 저장용 해시
const hashPassword = (plain) => bcrypt.hash(String(plain), BCRYPT_SALT_ROUNDS);

// 로그인 실패 시 동일 메시지 (이메일 존재 여부 노출 방지)
const loginAuthError = (res) =>
  res.status(401).json({
    message: "로그인 실패",
    error: "이메일 또는 비밀번호가 올바르지 않습니다.",
  });

// POST /api/users/login — 이메일·비밀번호 검증 후 JWT 발급
const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (
      email === undefined ||
      email === null ||
      String(email).trim() === "" ||
      password === undefined ||
      password === null ||
      String(password) === ""
    ) {
      return res.status(400).json({
        message: "로그인 실패",
        error: "이메일과 비밀번호를 모두 입력해 주세요.",
      });
    }

    if (!process.env.JWT_SECRET) {
      console.error("JWT_SECRET is not set. Check your .env file.");
      return res.status(500).json({
        message: "로그인 처리 중 오류가 발생했습니다.",
        error: "Server configuration error",
      });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail });

    if (!user) {
      return loginAuthError(res);
    }

    const passwordOk = await bcrypt.compare(String(password), user.password);
    if (!passwordOk) {
      return loginAuthError(res);
    }

    const { token, expiresAt } = generateAccessToken(user);

    const userWithoutPassword = await User.findById(user._id).select("-password");

    return res.status(200).json({
      message: "로그인에 성공했습니다.",
      token,
      tokenType: "Bearer",
      expiresAt,
      user: userWithoutPassword,
    });
  } catch (error) {
    return res.status(500).json({
      message: "로그인 처리 중 오류가 발생했습니다.",
      error: error.message,
    });
  }
};

// POST /api/users — 유저 생성 (스키마 필드만 사용해 DB에 저장, 비밀번호는 해시 후 저장·응답 제외)
const createUser = async (req, res) => {
  try {
    const { email, name, password, user_type, address, phone } = req.body;

    if (password === undefined || password === null || String(password) === "") {
      return res.status(400).json({
        message: "Failed to create user",
        error: "Password is required",
      });
    }

    const hashedPassword = await hashPassword(password);

    const payload = {
      email,
      name,
      password: hashedPassword,
      user_type: user_type ?? "customer",
    };

    if (address !== undefined && address !== null && String(address).trim() !== "") {
      payload.address = String(address).trim();
    }
    if (phone !== undefined && phone !== null && String(phone).trim() !== "") {
      payload.phone = String(phone).trim();
    }

    const user = await User.create(payload);
    const createdUser = await User.findById(user._id).select("-password");

    return res.status(201).json(createdUser);
  } catch (error) {
    return res.status(400).json({
      message: "Failed to create user",
      error: error.message,
    });
  }
};

// GET /api/users/me — Bearer 토큰으로 본인 프로필 조회 (authenticateToken 필요)
const getCurrentUser = async (req, res) => {
  try {
    const { userId } = req.auth;

    if (!userId || !mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(401).json({
        message: "인증에 실패했습니다.",
        error: "Invalid token payload",
      });
    }

    const user = await User.findById(userId).select("-password");
    if (!user) {
      return res.status(404).json({
        message: "사용자를 찾을 수 없습니다.",
        error: "User not found",
      });
    }

    return res.status(200).json(user);
  } catch (error) {
    return res.status(500).json({
      message: "사용자 정보를 불러오지 못했습니다.",
      error: error.message,
    });
  }
};

// GET /api/users — 목록 (최신순, 비밀번호 제외)
const getUsers = async (req, res) => {
  try {
    const users = await User.find().select("-password").sort({ createdAt: -1 });
    return res.status(200).json(users);
  } catch (error) {
    return res.status(500).json({
      message: "Failed to fetch users",
      error: error.message,
    });
  }
};

// GET /api/users/:id — 단건 조회
const getUserById = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid user id" });
    }

    const user = await User.findById(req.params.id).select("-password");
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    return res.status(200).json(user);
  } catch (error) {
    return res.status(500).json({
      message: "Failed to fetch user",
      error: error.message,
    });
  }
};

// PUT /api/users/:id — 전체 필드 갱신 (스키마 검증 적용, 비밀번호 변경 시에만 해시)
const updateUser = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid user id" });
    }

    const updatePayload = { ...req.body };
    if (Object.prototype.hasOwnProperty.call(updatePayload, "password")) {
      const nextPassword = updatePayload.password;
      if (nextPassword === undefined || nextPassword === null || String(nextPassword) === "") {
        delete updatePayload.password;
      } else {
        updatePayload.password = await hashPassword(nextPassword);
      }
    }

    const updatedUser = await User.findByIdAndUpdate(req.params.id, updatePayload, {
      new: true,
      runValidators: true,
    }).select("-password");

    if (!updatedUser) {
      return res.status(404).json({ message: "User not found" });
    }

    return res.status(200).json(updatedUser);
  } catch (error) {
    return res.status(400).json({
      message: "Failed to update user",
      error: error.message,
    });
  }
};

// DELETE /api/users/:id — 삭제
const deleteUser = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid user id" });
    }

    const deletedUser = await User.findByIdAndDelete(req.params.id);
    if (!deletedUser) {
      return res.status(404).json({ message: "User not found" });
    }

    return res.status(200).json({ message: "User deleted successfully" });
  } catch (error) {
    return res.status(500).json({
      message: "Failed to delete user",
      error: error.message,
    });
  }
};

module.exports = {
  loginUser,
  createUser,
  getCurrentUser,
  getUsers,
  getUserById,
  updateUser,
  deleteUser,
};
