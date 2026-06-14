import express from "express";
import cors from "cors";
import bodyParser from "body-parser";

import customerRoutes from "./routes/customerRoutes.js";
import bookingRoutes from "./routes/bookingRoutes.js";
import customerSupportRoutes from "./routes/customerSupportRoutes.js";
import deliveryPartnerRoutes from "./routes/deliveryPartnerRoutes.js";
import paymentRoutes from "./routes/paymentRoutes.js";
import serviceRoutes from "./routes/serviceRoutes.js";
import pricingRoutes from "./routes/pricingRoutes.js";
import adminUserRoutes from "./routes/adminUserRoutes.js";
import vehicleRoutes from "./routes/vehicleRoutes.js";
import feedbackRoutes from "./routes/feedbackRoutes.js";
import notificationRoutes from "./routes/notificationRoutes.js";

// The Express app, with no server binding and no DB side effects, so it can be
// shared by the local server (server.js) and the Lambda handler (lambda.js).
const app = express();

app.use(cors());
app.use(express.json());
app.use(bodyParser.json());

// Lightweight health check (handy for uptime checks and load-balancer probes).
app.get("/", (req, res) => res.json({ status: "ok", service: "moveeasy-api" }));

app.use(customerRoutes);
app.use(bookingRoutes);
app.use(customerSupportRoutes);
app.use(deliveryPartnerRoutes);
app.use(paymentRoutes);
app.use(serviceRoutes);
app.use(pricingRoutes);
app.use(adminUserRoutes);
app.use(vehicleRoutes);
app.use(feedbackRoutes);
app.use(notificationRoutes);

export default app;
