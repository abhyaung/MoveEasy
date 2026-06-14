// Lightweight Mongoose-compatible adapter over the AWS SDK v3 DynamoDB DocumentClient.
// Exposes just the subset of the Mongoose API the controllers use, so the rest of
// the codebase keeps working unchanged. Every item is keyed by a String `_id`
// (kept as the partition key so API responses stay shape-compatible with the
// previous MongoDB/Mongoose responses that the frontend reads via `record._id`).
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import {
  DynamoDBDocumentClient,
  GetCommand,
  PutCommand,
  DeleteCommand,
  ScanCommand,
  UpdateCommand,
} from "@aws-sdk/lib-dynamodb";
import { randomUUID } from "crypto";

const region = process.env.AWS_REGION || "us-east-1";
const clientConfig = { region };
// DYNAMODB_ENDPOINT lets you point at DynamoDB Local for offline testing.
if (process.env.DYNAMODB_ENDPOINT) clientConfig.endpoint = process.env.DYNAMODB_ENDPOINT;

const baseClient = new DynamoDBClient(clientConfig);
export const ddb = DynamoDBDocumentClient.from(baseClient, {
  marshallOptions: { removeUndefinedValues: true },
});

export const TABLE_PREFIX = process.env.DYNAMODB_TABLE_PREFIX || "moveeasy_";
export const COUNTER_TABLE = `${TABLE_PREFIX}counters`;

// Models register their table here on import so db/index.js can create the tables.
export const registry = [];

// Translate a Mongoose-style equality query ({ field: value, ... }) into a
// DynamoDB scan FilterExpression. Only equality is needed by these controllers.
function buildFilter(query = {}) {
  const keys = Object.keys(query);
  if (!keys.length) return {};
  const names = {};
  const values = {};
  const expr = keys
    .map((k, i) => {
      names[`#k${i}`] = k;
      values[`:v${i}`] = query[k];
      return `#k${i} = :v${i}`;
    })
    .join(" AND ");
  return {
    FilterExpression: expr,
    ExpressionAttributeNames: names,
    ExpressionAttributeValues: values,
  };
}

async function scanItems(tableName, query, limitOne = false) {
  const filter = buildFilter(query);
  const items = [];
  let ExclusiveStartKey;
  do {
    const out = await ddb.send(
      new ScanCommand({ TableName: tableName, ExclusiveStartKey, ...filter }),
    );
    if (out.Items) items.push(...out.Items);
    ExclusiveStartKey = out.LastEvaluatedKey;
    if (limitOne && items.length) break;
  } while (ExclusiveStartKey);
  return items;
}

// Atomic auto-increment counter (replaces Mongoose pre-save hooks such as Bookingid).
async function nextSequence(name) {
  const out = await ddb.send(
    new UpdateCommand({
      TableName: COUNTER_TABLE,
      Key: { _id: name },
      UpdateExpression: "ADD #seq :one",
      ExpressionAttributeNames: { "#seq": "seq" },
      ExpressionAttributeValues: { ":one": 1 },
      ReturnValues: "UPDATED_NEW",
    }),
  );
  return out.Attributes.seq;
}

export function model(name, options = {}) {
  const { timestamps = true, autoIncrement } = options;
  const tableName = `${TABLE_PREFIX}${name}`;
  registry.push({ name, tableName });

  class Model {
    constructor(data = {}) {
      Object.assign(this, data);
    }

    async save() {
      if (!this._id) this._id = randomUUID();
      if (autoIncrement && this[autoIncrement] === undefined) {
        this[autoIncrement] = await nextSequence(tableName);
      }
      const now = new Date().toISOString();
      if (timestamps) {
        if (!this.createdAt) this.createdAt = now;
        this.updatedAt = now;
      }
      await ddb.send(new PutCommand({ TableName: tableName, Item: { ...this } }));
      return this;
    }

    static async create(data) {
      return new Model(data).save();
    }

    static async findById(id) {
      if (id === undefined || id === null) return null;
      const { Item } = await ddb.send(
        new GetCommand({ TableName: tableName, Key: { _id: String(id) } }),
      );
      return Item ? new Model(Item) : null;
    }

    static async find(query = {}) {
      const items = await scanItems(tableName, query);
      return items.map((i) => new Model(i));
    }

    static async findOne(query = {}) {
      const items = await scanItems(tableName, query, true);
      return items.length ? new Model(items[0]) : null;
    }

    static async findByIdAndUpdate(id, update = {}, _opts = {}) {
      const existing = await Model.findById(id);
      if (!existing) return null;
      const merged = { ...existing, ...update, _id: existing._id };
      if (timestamps) merged.updatedAt = new Date().toISOString();
      await ddb.send(new PutCommand({ TableName: tableName, Item: merged }));
      return new Model(merged);
    }

    static async findOneAndUpdate(query, update = {}, opts = {}) {
      const existing = await Model.findOne(query);
      if (!existing) return null;
      return Model.findByIdAndUpdate(existing._id, update, opts);
    }

    static async findByIdAndDelete(id) {
      const existing = await Model.findById(id);
      if (!existing) return null;
      await ddb.send(new DeleteCommand({ TableName: tableName, Key: { _id: String(id) } }));
      return existing;
    }
  }

  Object.defineProperty(Model, "name", { value: name });
  return Model;
}
