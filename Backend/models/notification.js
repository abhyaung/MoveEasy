import { model } from "../db/dynamo.js";

// Fields: title, message, recipientType (Customer|DeliveryPartner|Admin),
// recipientEmail, status (Sent|Pending|Read)
export const Notification = model("Notification");
