import {
  DynamoDBClient,
  CreateTableCommand,
  DescribeTableCommand,
  waitUntilTableExists,
} from "@aws-sdk/client-dynamodb";
import dotenv from "dotenv";
import { registry, COUNTER_TABLE } from "./dynamo.js";

dotenv.config();

const region = process.env.AWS_REGION || "us-east-1";
const clientConfig = { region };
if (process.env.DYNAMODB_ENDPOINT) clientConfig.endpoint = process.env.DYNAMODB_ENDPOINT;
const client = new DynamoDBClient(clientConfig);

// Create the table on first run if it does not already exist. All tables use a
// single String partition key `_id` and on-demand (PAY_PER_REQUEST) billing, so
// there is nothing to provision and idle cost is zero.
const ensureTable = async (tableName) => {
  try {
    await client.send(new DescribeTableCommand({ TableName: tableName }));
    return;
  } catch (err) {
    if (err.name !== "ResourceNotFoundException") throw err;
  }
  await client.send(
    new CreateTableCommand({
      TableName: tableName,
      AttributeDefinitions: [{ AttributeName: "_id", AttributeType: "S" }],
      KeySchema: [{ AttributeName: "_id", KeyType: "HASH" }],
      BillingMode: "PAY_PER_REQUEST",
    }),
  );
  await waitUntilTableExists({ client, maxWaitTime: 60 }, { TableName: tableName });
  console.log(`Created DynamoDB table: ${tableName}`);
};

const connectDB = async () => {
  try {
    const tables = [...registry.map((r) => r.tableName), COUNTER_TABLE];
    for (const t of tables) await ensureTable(t);
    console.log(`DynamoDB ready (region: ${region}, ${tables.length} tables)`);
  } catch (error) {
    console.log("DynamoDB initialization FAILED ", error);
    process.exit(1);
  }
};

export default connectDB;
