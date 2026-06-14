import { model } from "../db/dynamo.js";

// Fields: totalCost, name, cardNumber, expiryDate, cvv, orderId, Bookingid
export const payment = model("payment");
