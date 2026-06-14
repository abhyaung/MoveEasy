import { model } from "../db/dynamo.js";

// Fields: type ('ticket' | 'feedback'), content, email
export const Feedback = model("feedback");
