import { booleanAttribute } from "@angular/core";

/**
 * `<button harButton loading>` yazımını `true` sayar; `undefined` olduğu gibi kalır ki
 * gruptan gelen varsayılan ile kullanıcının verdiği `false` birbirinden ayrılsın.
 */
export const optionalBoolean = (value: unknown): boolean | undefined =>
  value === undefined || value === null ? undefined : booleanAttribute(value);
