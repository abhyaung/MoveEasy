import { model } from "../db/dynamo.js";

// Fields: ticketid (client-provided, unique), remarks, actiontaken (Boolean)
export const customersupport = model("customersupport");
