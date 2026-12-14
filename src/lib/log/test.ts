import { describe, test, before, beforeEach, after } from "node:test";
import { deepEqual, equal } from "node:assert/strict";
import { log } from "./index.ts";
import type { LogContext } from "./index.ts";
import { NORMALISE, NORMALISE_VALUES, RAW } from "../parsers/index.ts";
import { Logger } from "../../index.ts";

interface ExtendedError extends Error {
  [key: string]: any;
}
let logger: Logger;

const console_log = console.log;
const calls: any[] = [];
const lastLog = (): any => calls.at(-1).at(0);
let context: (obj?: Object) => LogContext;

describe("logger", () => {
  before(async () => {
    console.log = function (...args: any[]) {
      calls.push(args);
    };
    context = (obj?: Object): LogContext =>
      Object.assign(
        {
          level: "info" as LogContext["level"],
          device: console.log,
          parser: NORMALISE,
          fields: {},
          dynamicFields: () => ({}),
        },
        obj || {},
      );
  });
  beforeEach(() => {
    calls.length = 0;
  });
  after(() => {
    console.log = console_log;
  });

  test("Logs string message and enrichment", () => {
    log.call(context(), "Hello", { key: "Value" });
    deepEqual(JSON.parse(lastLog()), {
      level: "info",
      message: "Hello",
      key: "Value",
    });
  });
  test("Logs objects", () => {
    log.call(context(), { key: "Value" });
    deepEqual(JSON.parse(lastLog()), {
      level: "info",
      key: "Value",
    });
  });
  test("Parses error and enrichment", () => {
    const error = new TypeError("Something must have gone horribly wrong", {
      cause: new Error("Something went wrong before this"),
    });
    Object.defineProperties(error, {
      info: { get: () => "Information", enumerable: false },
      hidden: { get: () => "Hidden", enumerable: false },
      visible: { get: () => "Visible", enumerable: true },
    });
    (error as ExtendedError).unregistered = "Unregistered";
    log.call(context(), error, { key: "Value" });
    deepEqual(JSON.parse(lastLog()), {
      level: "info",
      message: "Something must have gone horribly wrong",
      name: "TypeError",
      stack: error.stack,
      key: "Value",
      cause: "Something went wrong before this",
      info: "Information",
      visible: "Visible",
      unregistered: "Unregistered",
    });
  });
  test("Coerces arrays", () => {
    log.call(context(), [1, 2, 3]);
    deepEqual(JSON.parse(lastLog()), {
      level: "info",
      message: "1, 2, 3",
    });
  });
  test("Coerces other things into strings", () => {
    log.call(
      context(),
      new Map([
        ["a", 1],
        ["b", 2],
      ]),
      { key: "Value" },
    );
    deepEqual(JSON.parse(lastLog()), {
      level: "info",
      message: "{}",
      key: "Value",
    });
  });
  test("Normalises nested fields", () => {
    log.call(context(), { key: { key: "Value" } });
    deepEqual(JSON.parse(lastLog()), {
      level: "info",
      key: {
        key: "Value",
      },
    });
  });
  test("Normalises array items", () => {
    log.call(context(), [{ key: "Value" }, { key: "Value" }]);
    deepEqual(JSON.parse(lastLog()), {
      level: "info",
      message: "[object Object], [object Object]",
    });
  });
  test("Keeps enrichment when the error does not define the field", () => {
    log.call(context(), new Error("boom"), { details: "ctx", code: "E1" });
    const record = JSON.parse(lastLog());
    equal(record.details, "ctx");
    equal(record.code, "E1");
  });
  test("Error record holds no undefined fields", () => {
    log.call(context({ parser: RAW }), new Error("boom"));
    deepEqual(Object.keys(lastLog()).sort(), [
      "level",
      "message",
      "name",
      "stack",
    ]);
  });
  test("Uses a primitive toJSON result as the message", () => {
    log.call(context(), new Date(0));
    deepEqual(JSON.parse(lastLog()), {
      level: "info",
      message: "1970-01-01T00:00:00.000Z",
    });
  });
  test("Marks circular references and keeps the rest of the record", () => {
    const circular: Record<string, any> = { name: "loop" };
    circular.self = circular;
    log.call(context(), "Hello", { circular });
    deepEqual(JSON.parse(lastLog()), {
      level: "info",
      message: "Hello",
      circular: { name: "loop", self: "[Circular]" },
    });
  });
  test("Does not mark repeated references as circular", () => {
    const shared = { key: "Value" };
    log.call(context(), "Hello", { first: shared, second: shared });
    deepEqual(JSON.parse(lastLog()), {
      level: "info",
      message: "Hello",
      first: { key: "Value" },
      second: { key: "Value" },
    });
  });
  test("Logs BigInt values as strings", () => {
    log.call(context(), "Hello", { big: 10n });
    deepEqual(JSON.parse(lastLog()), {
      level: "info",
      message: "Hello",
      big: "10",
    });
  });
  test("Logs objects without a prototype", () => {
    const subject = Object.assign(Object.create(null), { key: "Value" });
    log.call(context(), subject);
    deepEqual(JSON.parse(lastLog()), {
      level: "info",
      key: "Value",
    });
  });
  test("Expands errors nested in the record", () => {
    const error = new TypeError("inner");
    log.call(context(), "Hello", { error });
    deepEqual(JSON.parse(lastLog()).error, {
      message: "inner",
      name: "TypeError",
      stack: error.stack,
    });
  });
  test("serves the raw record", () => {
    const record = { key: "Value" };
    log.call(context({ parser: RAW }), record);
    deepEqual(lastLog(), {
      level: "info",
      ...record,
    });
  });
  test("serves the normalised record", () => {
    log.call(context({ parser: NORMALISE_VALUES }), "hello", { key: "Value" });
    deepEqual(lastLog(), {
      level: "info",
      message: "hello",
      key: "Value",
    });
  });
});
