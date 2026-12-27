// An expected problem, with a code that programs and AI assistants can act on.

import type { Check } from "../core/types";

export type ErrorCode =
  | "PROFILE_MISSING"
  | "RESTAURANT_NOT_FOUND"
  | "DISH_NOT_FOUND"
  | "ORDER_NOT_FOUND"
  | "INVALID_QUANTITY"
  | "DIFFERENT_RESTAURANT"
  | "CART_EMPTY"
  | "BLOCKED"
  | "CONFIRMATION_INVALID"
  | "CONFIRMATION_EXPIRED"
  | "CANNOT_CANCEL"
  | "TABLE_NOT_FOUND"
  | "TABLE_FULL"
  | "TABLE_CLOSED"
  | "NOT_ALLOWED";

export class ServiceError extends Error {
  constructor(
    readonly code: ErrorCode,
    message: string,
    readonly checks: Check[] = [], // the checks that failed, if any
  ) {
    super(message);
  }
}
