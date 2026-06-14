import { model } from "../db/dynamo.js";

// Fields: vehicletype (car|moped|cycle|Truck|cybertruck, unique), pricing (Number)
export const Vehicle = model("vehicle");
