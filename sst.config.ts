/// <reference path="./.sst/platform/config.d.ts" />

export default $config({
  app(input) {
    return {
      name: "refill-queue",
      removal: input?.stage === "production" ? "retain" : "remove",
      home: "aws",
    };
  },
  async run() {
    // DynamoDB table that stores refill requests
    const table = new sst.aws.Dynamo("Requests", {
      fields: { id: "string" },
      primaryIndex: { hashKey: "id" },
    });

    // SQS queue between the API and the background worker
    const queue = new sst.aws.Queue("RefillQueue");

    // Worker Lambda: consumes messages from the queue
    queue.subscribe({
      handler: "src/worker.handler",
      link: [table],
    });

    // API Lambda: tRPC served through a Lambda function URL
    const api = new sst.aws.Function("Api", {
      handler: "src/api.handler",
      url: true,
      link: [table, queue],
    });

    return { api: api.url };
  },
});
