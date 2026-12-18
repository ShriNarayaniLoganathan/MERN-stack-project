
const jwt = require("jsonwebtoken");
const Admin = require("../models/Admin");
const Driver = require("../models/Driver");
const Ride = require("../models/Ride");

const generateToken = (admin) => {
  return jwt.sign(
    {
      id: admin._id,
      role: "admin",
    },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
  );
};

// Admin Login
const adminLogin = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required",
      });
    }

    const admin = await Admin.findOne({
      email: email.toLowerCase(),
    });

    if (!admin || !(await admin.comparePassword(password))) {
      return res.status(401).json({
        success: false,
        message: "Invalid admin credentials",
      });
    }

    res.status(200).json({
      success: true,
      message: "Admin login successful",
      token: generateToken(admin),
      admin: {
        id: admin._id,
        name: admin.name,
        email: admin.email,
        role: admin.role,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Admin Dashboard Statistics
const getAdminDashboard = async (req, res) => {
  try {
    const vehicleTypes = ["Mini", "Sedan", "SUV", "Auto", "Bike", "SheRide"];

    const totalDrivers = await Driver.countDocuments();
    const onlineDrivers = await Driver.countDocuments({ isOnline: true });
    const availableDrivers = await Driver.countDocuments({
      isOnline: true,
      isAvailable: true,
    });
    const busyDrivers = await Driver.countDocuments({
      isOnline: true,
      isAvailable: false,
    });

    const totalRides = await Ride.countDocuments();
    const completedRides = await Ride.countDocuments({
      status: "completed",
    });
    const cancelledRides = await Ride.countDocuments({
      status: "cancelled",
    });

    const vehicleCounts = await Promise.all(
      vehicleTypes.map(async (type) => ({
        type,
        count: await Driver.countDocuments({ cabType: type }),
      }))
    );

    res.status(200).json({
      success: true,
      stats: {
        totalDrivers,
        onlineDrivers,
        offlineDrivers: totalDrivers - onlineDrivers,
        availableDrivers,
        busyDrivers,
        totalRides,
        completedRides,
        cancelledRides,
        vehicleCounts,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

module.exports = {
  adminLogin,
  getAdminDashboard,
};
