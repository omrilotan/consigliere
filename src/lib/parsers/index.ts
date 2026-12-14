import { isPrimitive } from "../isPrimitive/index.ts";
import type { Primitive } from "../isPrimitive/index.ts";
import { stringify } from "../stringify/index.ts";

/**
 * Return input as is
 */
export const RAW = (input: any): any => input;

/**
 * Normalise input to string. Primitive values pass as they are
 */
export function NORMALISE(input: any): Primitive {
  if (isPrimitive(input)) {
    return input;
  }
  if (input instanceof Date) {
    return input.toUTCString();
  }

  return stringify(input);
}

/**
 * Normalise input to object with string values
 */
export const NORMALISE_VALUES = (input: Object): Object =>
  Object.fromEntries(
    Object.entries(input).map(([key, value]) => [key, NORMALISE(value)]),
  );
