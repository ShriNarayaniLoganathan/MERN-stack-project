
require("dotenv").config();

const express = require("express");
const cors = require("cors");

const connectDatabase = require("./src/config/database");

const app = express();

app.use(cors());
app.use(express.json());

app.use("/api/auth", require("./src/routes/authRoutes"));
app.use("/api/rides", require("./src/routes/rideRoutes"));
app.use("/api/drivers", require("./src/routes/driverRoutes"));
app.use("/api/admin", require("./src/routes/adminRoutes"));

app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Cab Booking Backend Running",
  });
});

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    await connectDatabase();

    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Server startup failed:", error.message);
    process.exit(1);
  }
};

startServer();
