export type Primitive =
  string | number | bigint | boolean | symbol | null | undefined;

/** Check whether a value is primitive */
export const isPrimitive = (value: any): value is Primitive =>
  value === null || !["function", "object"].includes(typeof value);

/** Check whether a value is a plain object, with or without a prototype */
export const isPlainObject = (value: any): value is Record<string, any> =>
  Object.prototype.toString.call(value) === "[object Object]";
