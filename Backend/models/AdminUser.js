import { model } from "../db/dynamo.js";

// Fields: firstname, lastname, email (unique — enforced in controller), password
export const AdminUser = model("admin");
