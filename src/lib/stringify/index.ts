import { errorRecord } from "../errorFields/index.ts";

/**
 * Parse input to JSON string or cast to string representation
 */
export function stringify(input: any, space?: string): string {
  try {
    return JSON.stringify(input, createReplacer(), space);
  } catch (error) {
    return `${input}`;
  }
}

/**
 * Create a JSON replacer for values JSON can not hold: circular references, BigInt, and errors
 */
function createReplacer(): (this: any, key: string, value: any) => any {
  // The chain of objects from the root to the current value: what JSON walks into (holders) and where it came from (sources)
  const holders: object[] = [];
  const sources: object[] = [];

  return function (this: any, key: string, value: any): any {
    if (typeof value === "bigint") {
      return value.toString();
    }
    if (value === null || typeof value !== "object") {
      return value;
    }
    while (holders.length > 0 && holders.at(-1) !== this) {
      holders.pop();
      sources.pop();
    }
    if (sources.includes(value)) {
      return "[Circular]";
    }
    const output = value instanceof Error ? errorRecord(value) : value;
    holders.push(output);
    sources.push(value);
    return output;
  };
}
