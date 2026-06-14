import serverlessExpress from "@vendia/serverless-express";
import app from "./app.js";

// AWS Lambda entrypoint. The DynamoDB tables are pre-created at deploy time
// (see scripts/init-tables.mjs), so there is no DB setup on cold start — the
// handler just proxies API Gateway events into the Express app. Credentials and
// AWS_REGION are provided automatically by the Lambda execution role.
export const handler = serverlessExpress({ app });
