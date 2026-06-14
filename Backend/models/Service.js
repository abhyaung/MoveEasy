import { model } from "../db/dynamo.js";

// Fields: serviceid (client-provided, unique), vehicletype
export const service = model("service");
