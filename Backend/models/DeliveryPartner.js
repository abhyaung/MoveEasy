import { model } from "../db/dynamo.js";

// Fields: firstname, lastname, email (unique), phoneno, password, licenseno,
// vehicleno, vehicletype (car|moped|cycle|Truck|cybertruck), paymentid
export const delivery = model("delivery");
