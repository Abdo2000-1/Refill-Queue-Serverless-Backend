export type RefillStatus = "PENDING" | "APPROVED" | "NEEDS_REVIEW";

export interface RefillRequest {
  id: string;
  patientId: string;
  medication: string;
  status: RefillStatus;
  createdAt: string;
  updatedAt: string;
}

export interface Store {
  put(request: RefillRequest): Promise<void>;
  get(id: string): Promise<RefillRequest | undefined>;
  /** Moves a request between statuses only if it is currently in `from`. */
  transition(
    id: string,
    from: RefillStatus,
    to: RefillStatus,
  ): Promise<RefillRequest | undefined>;
}

export interface Queue {
  send(message: { id: string }): Promise<void>;
}

export interface Context {
  store: Store;
  queue: Queue;
}
