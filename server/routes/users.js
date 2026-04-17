// 유저 API — 경로를 /api/users 로 고정 (app.use(router) 만 사용, 마운트 접두사 없음)
const express = require("express");
const authenticateToken = require("../middleware/authenticateToken");
const {
  loginUser,
  createUser,
  getCurrentUser,
  getUsers,
  getUserById,
  updateUser,
  deleteUser,
} = require("../controllers/userController");

const router = express.Router();

// /api/users/login, /api/users/me 은 :id 보다 먼저 등록
router.post("/api/users/login", loginUser);
router.post("/api/users", createUser);
router.get("/api/users", getUsers);
router.get("/api/users/me", authenticateToken, getCurrentUser);
router.get("/api/users/:id", getUserById);
router.put("/api/users/:id", updateUser);
router.delete("/api/users/:id", deleteUser);

module.exports = router;
