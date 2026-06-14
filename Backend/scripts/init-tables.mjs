// One-off: create all DynamoDB tables this service needs (idempotent).
// Run once before/at deploy so Lambda never creates tables in the request path:
//   node scripts/init-tables.mjs
// Honors AWS_REGION and DYNAMODB_TABLE_PREFIX from the environment.
import "../models/AdminUser.js";
import "../models/Booking.js";
import "../models/Customer.js";
import "../models/customersupport.js";
import "../models/DeliveryPartner.js";
import "../models/feedback.js";
import "../models/notification.js";
import "../models/payment.js";
import "../models/Pricing.js";
import "../models/Service.js";
import "../models/vehicle.js";
import connectDB from "../db/index.js";

await connectDB();
console.log("Table initialization complete.");
process.exit(0);
