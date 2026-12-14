export type ErrorFields =
  | "message"
  | "stack"
  | "code"
  | "name"
  | "fileName"
  | "lineNumber"
  | "columnNumber"
  | "address"
  | "dest"
  | "errno"
  | "info"
  | "path"
  | "port"
  | "syscall"
  | "opensslErrorStack"
  | "function"
  | "library"
  | "reason"
  | "details"
  | "description";

/** A list of common error getters and properties */
export const ERROR_FIELDS: readonly ErrorFields[] = Object.freeze([
  // Error native getters
  "message",
  "stack",
  "code",

  // inherited (not own property)
  "name",

  // non standard browser fields
  "fileName",
  "lineNumber",
  "columnNumber",

  // SystemError
  "address",
  "dest",
  "errno",
  "info",
  "path",
  "port",
  "syscall",

  // OpenSSL error properties
  "opensslErrorStack",
  "function",
  "library",
  "reason",

  // custom
  "details",
  "description",
]);

/**
 * Collect the loggable fields of an error: own enumerable properties, the defined common error fields, and the cause
 */
export function errorRecord(error: Error): Record<string, any> {
  const record: Record<string, any> = { ...error };
  for (const field of ERROR_FIELDS) {
    const value = (error as Record<string, any>)[field];
    if (typeof value !== "undefined") {
      record[field] = value;
    }
  }
  const cause = getCause(error);
  if (typeof cause !== "undefined") {
    record.cause = cause;
  }
  return record;
}

/**
 * Get a string representation of cause property of an error
 */
function getCause(error: Error): string | undefined {
  if (!("cause" in error)) {
    return undefined;
  }
  const { cause } = error;
  if (cause instanceof Error) {
    return cause === error ? "[Circular]" : cause.message;
  }
  return typeof cause === "undefined" ? cause : String(cause);
}
