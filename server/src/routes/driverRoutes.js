
const express = require("express");

const {
  registerDriver,
  loginDriver,
  updateDriverLocation,
  getAssignedRides,
  updateAssignedRideStatus,
} = require("../controllers/driverController");

const driverAuthMiddleware = require("../middleware/driverAuthMiddleware");

const router = express.Router();

router.post("/register", registerDriver);
router.post("/login", loginDriver);
router.get("/me", driverAuthMiddleware, (req, res) => {
  res.json({ driver: req.driver });
});
router.put("/location", driverAuthMiddleware, updateDriverLocation);
router.get("/my-rides", driverAuthMiddleware, getAssignedRides);
router.put("/my-rides/:id/status",driverAuthMiddleware,updateAssignedRideStatus);

module.exports = router;
