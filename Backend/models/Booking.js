import { model } from "../db/dynamo.js";

// Bookingid is an auto-incrementing human-friendly number (replaces the old
// Mongoose pre('save') hook); the adapter assigns it atomically on create.
// Fields include: vehicletype, Name, phoneno, email, pickup/drop address fields,
// dateTime, ReceiverName, Receiverphoneno, serviceid, pricing, totalCost, status.
export const Booking = model("booking", { autoIncrement: "Bookingid" });
