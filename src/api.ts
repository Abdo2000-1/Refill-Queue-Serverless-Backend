import { awsLambdaRequestHandler } from "@trpc/server/adapters/aws-lambda";
import { DynamoStore, SqsQueue } from "./aws";
import { appRouter } from "./router";

export const handler = awsLambdaRequestHandler({
  router: appRouter,
  createContext: () => ({ store: new DynamoStore(), queue: new SqsQueue() }),
});
