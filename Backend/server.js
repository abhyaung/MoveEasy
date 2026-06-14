import dotenv from "dotenv";
import app from "./app.js";
import connectDB from "./db/index.js";

// Local / long-running host entrypoint. Creates any missing DynamoDB tables,
// then starts listening. (On Lambda we use lambda.js instead and pre-create
// the tables, so table creation never happens in the request path.)
dotenv.config();

const PORT = process.env.PORT || 3001;

connectDB()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Server is running on port ${PORT}`);
    });
  })
  .catch((error) => {
    console.log("Startup failed", error);
    process.exit(1);
  });
