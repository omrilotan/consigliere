import { errorRecord } from "../errorFields/index.ts";
import { stringify } from "../stringify/index.ts";
import { isPlainObject, isPrimitive } from "../isPrimitive/index.ts";
import { NORMALISE, RAW } from "../parsers/index.ts";

/** The "this" reference of parser and device functions */
export interface RecordContext<
  Levels extends readonly string[] = readonly string[],
> {
  level: Levels[number];
}

export type Parser = (this: RecordContext, input: Record<string, any>) => any;

export type Device = (
  this: RecordContext,
  message?: any,
  ...optionalParams: any[]
) => any;

export interface LogContext<
  Levels extends readonly string[] = readonly string[],
> extends RecordContext<Levels> {
  device: Device;
  parser: Parser | false;
  fields: Record<string, any>;
  dynamicFields: () => Record<string, any>;
}

/**
 * Log to the configured device, using parser, with enrichment. Filter according to level.
 */
export function log(this: LogContext, subject: any, enrichment = {}): any {
  const context: RecordContext = {
    level: this.level,
  };

  const parser = getParser(this);

  const output = parser.call(context, {
    ...this.fields,
    ...this.dynamicFields?.(),
    ...enrichment,
    ...toRecord(subject),
    level: this.level,
  });

  return this.device.call(context, output);
}

/**
 * Turn the log subject to record fields
 */
function toRecord(subject: any): Record<string, any> {
  if (!isPrimitive(subject) && typeof subject.toJSON === "function") {
    return fromValue(subject.toJSON());
  }
  return fromValue(subject);
}

function fromValue(value: any): Record<string, any> {
  if (isPrimitive(value)) {
    return { message: value };
  }
  if (value instanceof Error) {
    return errorRecord(value);
  }
  if (Array.isArray(value)) {
    return { message: value.join(", ") };
  }
  if (isPlainObject(value)) {
    return { ...value };
  }
  return { message: stringify(value) };
}

/**
 * Use the appropriate parser for the logger
 */
function getParser({ parser }: LogContext): Parser {
  if (parser === false) {
    return RAW;
  }
  if (typeof parser === "function") {
    return parser;
  }

  return NORMALISE;
}
