import { describe, expect, it } from "vitest";
import { processRefill } from "../src/processor";
import { appRouter } from "../src/router";
import type { Context, Queue, RefillRequest, RefillStatus, Store } from "../src/types";

class MemoryStore implements Store {
  items = new Map<string, RefillRequest>();
  async put(r: RefillRequest) { this.items.set(r.id, r); }
  async get(id: string) { return this.items.get(id); }
  async transition(id: string, from: RefillStatus, to: RefillStatus) {
    const r = this.items.get(id);
    if (!r || r.status !== from) return undefined;
    const updated = { ...r, status: to, updatedAt: new Date().toISOString() };
    this.items.set(id, updated);
    return updated;
  }
}

class MemoryQueue implements Queue {
  messages: { id: string }[] = [];
  async send(m: { id: string }) { this.messages.push(m); }
}

function setup() {
  const store = new MemoryStore();
  const queue = new MemoryQueue();
  const ctx: Context = { store, queue };
  return { store, queue, caller: appRouter.createCaller(ctx) };
}

describe("refill.request", () => {
  it("saves a PENDING request and enqueues it", async () => {
    const { store, queue, caller } = setup();
    const r = await caller.refill.request({ patientId: "p1", medication: "Metformin" });
    expect(r.status).toBe("PENDING");
    expect(store.items.get(r.id)).toEqual(r);
    expect(queue.messages).toEqual([{ id: r.id }]);
  });

  it("rejects invalid input", async () => {
    const { caller } = setup();
    await expect(caller.refill.request({ patientId: "", medication: "x" })).rejects.toThrow();
  });
});

describe("refill.status", () => {
  it("returns NOT_FOUND for an unknown id", async () => {
    const { caller } = setup();
    await expect(
      caller.refill.status({ id: "3f2c1a9e-8d4b-4c6e-9a1f-0b7d5e2c4a11" }),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
  });
});

describe("processRefill (worker logic)", () => {
  it("approves a normal medication", async () => {
    const { store, caller } = setup();
    const r = await caller.refill.request({ patientId: "p1", medication: "Metformin" });
    expect((await processRefill(r.id, store))?.status).toBe("APPROVED");
  });

  it("sends controlled medications to review", async () => {
    const { store, caller } = setup();
    const r = await caller.refill.request({ patientId: "p1", medication: "Adderall" });
    expect((await processRefill(r.id, store))?.status).toBe("NEEDS_REVIEW");
  });

  it("is idempotent when the same message is delivered twice", async () => {
    const { store, caller } = setup();
    const r = await caller.refill.request({ patientId: "p1", medication: "Metformin" });
    await processRefill(r.id, store);
    expect(await processRefill(r.id, store)).toBeUndefined();
    expect((await store.get(r.id))?.status).toBe("APPROVED");
  });
});
