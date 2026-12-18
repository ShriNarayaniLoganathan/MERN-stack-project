
const Ride = require("../models/Ride");
const Driver = require("../models/Driver");
const { calculateFare, getStatusMeta } = require("../utils/fare");
const { getRouteDistance } = require("../utils/googleMaps");

const assignDriver = async (cabType) => {
  const driver = await Driver.findOneAndUpdate(
    {
      cabType,
      isOnline: true,
      isAvailable: true,
    },
    {
      $set: { isAvailable: false },
    },
    {
      new: true,
      sort: { "location.updatedAt": -1 },
    }
  );

  return driver;
};

const estimateRide = async (req, res, next) => {
  try {
    const { pickup, dropoff, cabType } = req.body;

    if (!pickup || !dropoff || !cabType) {
      return res.status(400).json({
        message: "Pickup, dropoff, and cab type are required.",
      });
    }

    const route = await getRouteDistance(pickup, dropoff);

    const fare = calculateFare({
      cabType,
      distanceKm: route.distanceKm,
    });

    res.json({
      ...fare,
      distanceKm: route.distanceKm,
      duration: route.duration,
      encodedPolyline: route.encodedPolyline,
    });
  } catch (error) {
    next(error);
  }
};

const bookRide = async (req, res, next) => {
  try {
    const { pickup, dropoff, cabType, bookedFor } = req.body;

    if (
      !pickup?.address ||
      !dropoff?.address ||
      typeof pickup?.lat !== "number" ||
      typeof pickup?.lng !== "number" ||
      typeof dropoff?.lat !== "number" ||
      typeof dropoff?.lng !== "number" ||
      !cabType
    ) {
      return res.status(400).json({
        message: "Pickup, dropoff, and cab type are required.",
      });
    }

    const route = await getRouteDistance(pickup, dropoff);
    const distanceKm = route.distanceKm;

    const fare = calculateFare({
      cabType,
      distanceKm,
    });

    const assignedDriver = await assignDriver(cabType);

    if (!assignedDriver) {
      return res.status(409).json({
        message: "No online and available driver found for this cab type.",
      });
    }

    const status = "driver_assigned";
    const liveLocation = getStatusMeta(status);

    const driver = {
      name: assignedDriver.name,
      cabType: assignedDriver.cabType,
      vehicle: assignedDriver.vehicleModel,
      plateNumber: assignedDriver.vehicleNumber,
      phone: assignedDriver.phone,
    };

    const ride = await Ride.create({
      user: req.user._id,
      driverId: assignedDriver._id,
      pickup,
      dropoff,
      cabType,
      distanceKm,
      estimatedFare: fare.estimatedFare,
      finalFare: fare.estimatedFare,
      bookedFor: bookedFor || new Date(),
      status,
      driver,
      liveLocation,
    });

    res.status(201).json({
      ride,
      fareBreakdown: fare.fareBreakdown,
      distanceKm,
      duration: route.duration,
      encodedPolyline: route.encodedPolyline,
    });
  } catch (error) {
    next(error);
  }
};

const getUserRides = async (req, res, next) => {
  try {
    const requestedUserId = req.params.userId;

    if (
      requestedUserId &&
      requestedUserId !== String(req.user._id)
    ) {
      return res.status(403).json({
        message: "You can only view your own rides.",
      });
    }

    const rides = await Ride.find({
      user: req.user._id,
    }).sort({ createdAt: -1 });

    res.json(rides);
  } catch (error) {
    next(error);
  }
};

// Passengers can only cancel eligible rides.
// Drivers handle all ride progress updates.
const updateRideStatus = async (req, res, next) => {
  try {
    const { status } = req.body;

    if (status !== "cancelled") {
      return res.status(403).json({
        message:
          "Passengers can only cancel rides. Only drivers can update ride progress.",
      });
    }

    const ride = await Ride.findOne({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!ride) {
      return res.status(404).json({
        message: "Ride not found.",
      });
    }
    if (!["completed", "cancelled"].includes(ride.status)) {
      return res.status(400).json({
        message: "Only completed or cancelled rides can be deleted.",
      });
    }

    if (!["booked", "driver_assigned"].includes(ride.status)) {
      return res.status(400).json({
        message: "This ride can no longer be cancelled.",
      });
    }

    ride.status = "cancelled";
    ride.liveLocation = getStatusMeta("cancelled");

    await ride.save();

    if (ride.driverId) {
      await Driver.findByIdAndUpdate(ride.driverId, {
        $set: { isAvailable: true },
      });
    }

    res.json(ride);
  } catch (error) {
    next(error);
  }
};

const deleteRide = async (req, res, next) => {
  try {
    const ride = await Ride.findOne({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!ride) {
      return res.status(404).json({
        message: "Ride not found.",
      });
    }

    await ride.deleteOne();

    res.json({
      message: "Ride deleted successfully.",
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  estimateRide,
  bookRide,
  getUserRides,
  updateRideStatus,
  deleteRide,
};
