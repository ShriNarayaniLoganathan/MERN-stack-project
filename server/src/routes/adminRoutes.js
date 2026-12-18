
const express = require("express");
const router = express.Router();

const {
  adminLogin,
  getAdminDashboard,
} = require("../controllers/adminController");

const adminAuthMiddleware = require("../middleware/adminAuthMiddleware");

router.post("/login", adminLogin);

router.get(
  "/dashboard",
  adminAuthMiddleware,
  getAdminDashboard
);

module.exports = router;
