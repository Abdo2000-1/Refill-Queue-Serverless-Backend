# refill-queue

A small serverless backend for medication refill requests (telehealth-style).
Built with **TypeScript, tRPC, AWS Lambda, SQS, DynamoDB and SST v3**.

## How it works

1. `POST refill.request` (tRPC mutation, served by the **Api** Lambda) validates input with Zod, saves a `PENDING` request in DynamoDB, and sends a message to an **SQS** queue.
2. The **Worker** Lambda consumes the queue and runs `processRefill`: normal medications become `APPROVED`, a small demo list becomes `NEEDS_REVIEW`.
3. `GET refill.status` returns the current status of a request.

The worker is idempotent: it only moves a request out of `PENDING` using a DynamoDB conditional update, so a duplicate SQS delivery does nothing.

## Structure

- `sst.config.ts`: infrastructure (Dynamo table, queue, queue subscriber, API function URL)
- `src/router.ts`: tRPC router
- `src/api.ts`: Lambda handler for the tRPC router
- `src/worker.ts`: SQS-triggered Lambda handler
- `src/processor.ts`: refill decision logic
- `src/aws.ts`: DynamoDB and SQS implementations
- `test/refill.test.ts`: Vitest tests using in-memory fakes (no AWS needed)

## Run

```bash
npm install
npm test            # unit tests, no AWS account needed
npm run typecheck
```

## Deploy (needs an AWS account and configured credentials)

```bash
npx sst deploy --stage dev     # prints the API URL
# or live-develop: npx sst dev
```

## Try it

```bash
URL=<api url from deploy output>

curl -X POST "$URL/refill.request" \
  -H "content-type: application/json" \
  -d '{"patientId":"p1","medication":"Metformin"}'

curl -G "$URL/refill.status" --data-urlencode 'input={"id":"<id from above>"}'
```

Remove everything when done: `npx sst remove --stage dev`.
