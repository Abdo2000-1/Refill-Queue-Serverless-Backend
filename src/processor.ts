import type { RefillRequest, Store } from "./types";

// Demo rule only: these always go to a clinician instead of being auto-approved
const NEEDS_CLINICIAN = new Set(["oxycodone", "adderall", "xanax", "tramadol"]);

export async function processRefill(
  id: string,
  store: Store,
): Promise<RefillRequest | undefined> {
  const request = await store.get(id);
  if (!request || request.status !== "PENDING") return undefined; // idempotent: SQS can deliver twice

  const next = NEEDS_CLINICIAN.has(request.medication.toLowerCase())
    ? "NEEDS_REVIEW"
    : "APPROVED";
  return store.transition(id, "PENDING", next);
}
