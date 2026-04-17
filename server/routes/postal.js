// 우편번호 API — 주소 키워드 검색
const express = require("express");
const { searchPostalAddress } = require("../controllers/postalController");

const router = express.Router();

router.get("/api/postal/search", searchPostalAddress);

module.exports = router;
