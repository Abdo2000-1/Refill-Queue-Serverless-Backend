import type { SQSHandler } from "aws-lambda";
import { DynamoStore } from "./aws";
import { processRefill } from "./processor";

export const handler: SQSHandler = async (event) => {
  const store = new DynamoStore();
  for (const record of event.Records) {
    const { id } = JSON.parse(record.body) as { id: string };
    await processRefill(id, store);
  }
};
