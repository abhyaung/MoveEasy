import { model } from "../db/dynamo.js";

// Fields: firstname, lastname, Addressline, email, password, serviceid
export const Customer = model("customers");
