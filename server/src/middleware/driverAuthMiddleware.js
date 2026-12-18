
const jwt = require("jsonwebtoken");
const Driver = require("../models/Driver");

const driverAuthMiddleware = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        message: "Driver authentication required.",
      });
    }

    const token = authHeader.split(" ")[1];

    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET || "cab-booking-secret"
    );

    if (decoded.role !== "driver") {
      return res.status(403).json({
        message: "Driver access only.",
      });
    }

    const driver = await Driver.findById(decoded.id).select("-password");

    if (!driver) {
      return res.status(401).json({
        message: "Driver account not found.",
      });
    }

    req.driver = driver;
    next();
  } catch (error) {
    return res.status(401).json({
      message: "Invalid or expired driver token.",
    });
  }
};

module.exports = driverAuthMiddleware;
