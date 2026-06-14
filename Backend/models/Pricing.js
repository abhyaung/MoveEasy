import { model } from "../db/dynamo.js";

// Fields: origin, destination, distance, duration, mode, vehicletype,
// ratePerMile, totalCost
export const Pricing = model("Pricing");
