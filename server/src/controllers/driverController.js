const jwt = require("jsonwebtoken");
const Driver = require("../models/Driver");
const Ride = require("../models/Ride");
const createDriverToken = (id) =>
  jwt.sign(
    { id, role: "driver" },
    process.env.JWT_SECRET || "cab-booking-secret",
    { expiresIn: "7d" }
  );

const sanitizeDriver = (driver) => ({
  id: driver._id,
  name: driver.name,
  email: driver.email,
  phone: driver.phone,
  cabType: driver.cabType,
  vehicleModel: driver.vehicleModel,
  vehicleNumber: driver.vehicleNumber,
  isOnline: driver.isOnline,
  isAvailable: driver.isAvailable,
});

const registerDriver = async (req, res, next) => {
  try {
    const {
      name,
      email,
      password,
      phone,
      cabType,
      vehicleModel,
      vehicleNumber,
    } = req.body;

    if (
      !name ||
      !email ||
      !password ||
      !phone ||
      !cabType ||
      !vehicleModel ||
      !vehicleNumber
    ) {
      return res.status(400).json({
        message: "All driver and vehicle details are required.",
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        message: "Password must contain at least 6 characters.",
      });
    }

    const existingDriver = await Driver.findOne({
      $or: [
        { email: email.toLowerCase() },
        { vehicleNumber: vehicleNumber.toUpperCase() },
      ],
    });

    if (existingDriver) {
      return res.status(409).json({
        message: "Driver email or vehicle number already exists.",
      });
    }

    const driver = await Driver.create({
      name,
      email,
      password,
      phone,
      cabType,
      vehicleModel,
      vehicleNumber,
    });

    const token = createDriverToken(driver._id);

    res.status(201).json({
      token,
      driver: sanitizeDriver(driver),
    });
  } catch (error) {
    next(error);
  }
};

const loginDriver = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        message: "Email and password are required.",
      });
    }

    const driver = await Driver.findOne({
      email: email.toLowerCase(),
    });

    if (!driver || !(await driver.comparePassword?.(password))) {
      return res.status(401).json({
        message: "Invalid driver email or password.",
      });
    }

    const token = createDriverToken(driver._id);

    res.json({
      token,
      driver: sanitizeDriver(driver),
    });
  } catch (error) {
    next(error);
  }
};


const updateDriverLocation = async (req, res, next) => {
  try {
    const { lat, lng } = req.body;

    if (
      typeof lat !== "number" ||
      typeof lng !== "number" ||
      !Number.isFinite(lat) ||
      !Number.isFinite(lng) ||
      lat < -90 ||
      lat > 90 ||
      lng < -180 ||
      lng > 180
    ) {
      return res.status(400).json({
        message: "Valid GPS latitude and longitude are required.",
      });
    }

    const driver = await Driver.findByIdAndUpdate(
      req.driver._id,
      {
        $set: {
          "location.lat": lat,
          "location.lng": lng,
          "location.updatedAt": new Date(),
          isOnline: true,
        },
      },
      { new: true }
    ).select("-password");

    res.json({
      message: "Driver location updated successfully.",
      location: driver.location,
      isOnline: driver.isOnline,
    });
  } catch (error) {
    next(error);
  }
};


const updateAssignedRideStatus = async (req, res, next) => {
  try {
    const { status } = req.body;

    const allowedTransitions = {
      driver_assigned: "on_the_way",
      on_the_way: "in_progress",
      in_progress: "completed",
    };

    const ride = await Ride.findOne({
      _id: req.params.id,
      driverId: req.driver._id,
    });

    if (!ride) {
      return res.status(404).json({
        message: "Assigned ride not found.",
      });
    }

    const nextStatus = allowedTransitions[ride.status];

    if (!nextStatus || status !== nextStatus) {
      return res.status(400).json({
        message: `Invalid status update. Next status must be ${nextStatus || "none"}.`,
      });
    }

    ride.status = status;
    await ride.save();

    if (status === "completed") {
      await Driver.findByIdAndUpdate(req.driver._id, {
        $set: { isAvailable: true },
      });
    }

    res.json({
      message: "Ride status updated successfully.",
      ride,
    });
  } catch (error) {
    next(error);
  }
};

const getAssignedRides = async (req, res, next) => {
  try {
    const rides = await Ride.find({
      driverId: req.driver._id,
      status: {
        $in: ["driver_assigned", "on_the_way", "in_progress"],
      },
    })
      .populate("user", "name email")
      .sort({ createdAt: -1 });

    res.json(rides);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  registerDriver,
  loginDriver,
  updateDriverLocation,
  getAssignedRides,
  updateAssignedRideStatus,
};
