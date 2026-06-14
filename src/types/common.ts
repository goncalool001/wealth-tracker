/** Fields every stored document carries. Timestamps are epoch milliseconds. */
export interface BaseDoc {
  id: string;
  createdAt: number;
  updatedAt: number;
}

/** Shape accepted when creating a document (server/service manages id + timestamps). */
export type CreateInput<T extends BaseDoc> = Omit<T, keyof BaseDoc>;

/** Shape accepted when updating a document (partial domain fields). */
export type UpdateInput<T extends BaseDoc> = Partial<CreateInput<T>>;

/** A value paired with its original currency, before conversion to the base currency. */
export interface Money {
  amount: number;
  currency: string;
}
