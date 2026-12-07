import { ConditionalCheckFailedException, DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, GetCommand, PutCommand, UpdateCommand } from "@aws-sdk/lib-dynamodb";
import { SQSClient, SendMessageCommand } from "@aws-sdk/client-sqs";
import { Resource } from "sst";
import type { Queue, RefillRequest, RefillStatus, Store } from "./types";

const doc = DynamoDBDocumentClient.from(new DynamoDBClient({}));
const sqs = new SQSClient({});

export class DynamoStore implements Store {
  async put(request: RefillRequest) {
    await doc.send(new PutCommand({ TableName: Resource.Requests.name, Item: request }));
  }

  async get(id: string) {
    const res = await doc.send(new GetCommand({ TableName: Resource.Requests.name, Key: { id } }));
    return res.Item as RefillRequest | undefined;
  }

  async transition(id: string, from: RefillStatus, to: RefillStatus) {
    try {
      const res = await doc.send(
        new UpdateCommand({
          TableName: Resource.Requests.name,
          Key: { id },
          UpdateExpression: "SET #s = :to, updatedAt = :now",
          ConditionExpression: "#s = :from",
          ExpressionAttributeNames: { "#s": "status" },
          ExpressionAttributeValues: { ":from": from, ":to": to, ":now": new Date().toISOString() },
          ReturnValues: "ALL_NEW",
        }),
      );
      return res.Attributes as RefillRequest;
    } catch (e) {
      if (e instanceof ConditionalCheckFailedException) return undefined; // already processed
      throw e;
    }
  }
}

export class SqsQueue implements Queue {
  async send(message: { id: string }) {
    await sqs.send(
      new SendMessageCommand({
        QueueUrl: Resource.RefillQueue.url,
        MessageBody: JSON.stringify(message),
      }),
    );
  }
}
