import { log } from "../log/index.ts";
import type { Device, Parser } from "../log/index.ts";
import { isPlainObject } from "../isPrimitive/index.ts";
import { NORMALISE } from "../parsers/index.ts";
import { LEVELS } from "../levels/index.ts";
import type { DefaultLevels } from "../levels/index.ts";

type LoggerLevelMethod = (
  subject: any,
  enrichment?: Record<string, any>,
) => any;

type LoggerPublicShape<Levels extends readonly string[]> = {
  [K in Levels[number]]: LoggerLevelMethod;
} & {
  toString: () => string;
  level: Levels[number];
  levels: Levels;
  device: Device;
};

type LoggerOptions<Levels extends readonly string[]> = {
  levels?: Levels;
  level?: Levels[number];
  device?: Device;
  parser?: false | Parser;
  fields?: Record<string, any>;
  dynamicFields?: () => Record<string, any>;
};

type LoggerConstructor = {
  new <Levels extends readonly string[] = DefaultLevels[]>(
    options?: LoggerOptions<Levels>,
  ): LoggerPublicShape<Levels>;
};

export type Logger<Levels extends readonly string[] = DefaultLevels[]> =
  LoggerPublicShape<Levels>;

/** Properties the runtime reads to probe an object. They are not log levels */
const PROBES: readonly string[] = Object.freeze(["then", "toJSON"]);

/**
 * Logger implementation. Can be used to create multiple loggers with different settings.
 */
const LoggerClass = class Logger<
  Levels extends readonly string[] = DefaultLevels[],
> {
  #levels!: Levels;
  #minimal: number = 0;
  #device: Device = console.log;
  #parser: false | Parser = NORMALISE;
  #fields!: Record<string, any>;
  #dynamicFields!: () => Record<string, any>;
  constructor({
    levels = LEVELS as readonly string[] as Levels,
    level = levels.at(0),
    device = console.log,
    parser = NORMALISE,
    fields = {},
    dynamicFields = () => ({}),
  }: LoggerOptions<Levels> = {}) {
    this.#setDevice(device);
    this.#setLevels(levels);
    this.#setLevel(level!);
    this.#setParser(parser);
    this.#setFields(fields);
    this.#setDynamicFields(dynamicFields);

    return new Proxy(this, {
      get(logger: Logger<Levels>, prop: string | symbol) {
        if (typeof prop !== "string") {
          return;
        }
        switch (prop) {
          case "toString":
            return () => `Logger(${logger.#levels[logger.#minimal]})`;
          case "level":
            return logger.#levels[logger.#minimal];
          case "levels":
            return logger.#levels;
          case "device":
            return logger.#device;
        }

        const index = logger.#levels.indexOf(prop);
        if (index !== -1) {
          // If the level is below the minimal level, return a no-op function
          if (index < logger.#minimal) return () => Promise.resolve(undefined);
          return log.bind({
            level: prop,
            device: logger.#device,
            parser: logger.#parser,
            fields: logger.#fields,
            dynamicFields: logger.#dynamicFields,
          });
        }

        // Members every object has (valueOf, constructor, hasOwnProperty...)
        if (prop in Object.prototype) {
          return Reflect.get(logger, prop);
        }

        // Probes by the runtime: promise resolution and JSON serialisation
        if (PROBES.includes(prop)) {
          return undefined;
        }

        throw new RangeError(
          `Logger level must be one of [${logger.#levels.join(
            ",",
          )}]. Instead got [${prop}].`,
        );
      },
      set(logger: any, prop: string | symbol, value): boolean {
        if (Object.isFrozen(logger)) {
          return true;
        }

        switch (prop) {
          case "level":
            logger.#setLevel(value);
            break;
          case "levels":
            logger.#setLevels(value);
            break;
          case "device":
            logger.#setDevice(value);
            break;
          default:
            throw new Error(
              "Setting properties is only allowed for [level,levels,device]",
            );
        }
        return true;
      },
    }) as this;
  }

  #setLevel(level: Levels[number]): void {
    const index = this.#levels.indexOf(level);
    if (index === -1) {
      throw new RangeError(
        `level must be one of [${this.#levels.join(
          ",",
        )}]. Instead got [${level}].`,
      );
    }
    this.#minimal = index;
  }

  #setLevels(levels: Levels): void {
    if (!Array.isArray(levels)) {
      throw new TypeError(
        `levels must be an array, instead got ${typeof levels} (${levels})`,
      );
    }

    if (levels.some((level) => typeof level !== "string")) {
      throw new TypeError(
        `levels must be an array of strings, instead got ${levels.map(
          (level) => typeof level,
        )} (${levels.join(", ")})`,
      );
    }

    // Keep the current level when the new levels have it
    const current = this.#levels?.[this.#minimal];
    this.#levels = levels;
    this.#minimal = Math.max(0, levels.indexOf(current));
  }

  #setParser(parser: false | Parser): void {
    if (parser !== false && typeof parser !== "function") {
      throw new TypeError(
        `parser must be a function or the boolean "false", instead got ${typeof parser} (${parser})`,
      );
    }
    this.#parser = parser;
  }

  #setDevice(device: Device): void {
    if (typeof device !== "function") {
      throw new TypeError(
        `device must be a function, instead got ${typeof device} (${device})`,
      );
    }
    this.#device = device;
  }

  #setFields(fields: Record<string, any>): void {
    if (!isPlainObject(fields)) {
      throw new TypeError(
        `fields must be an object, instead got ${typeof fields} (${fields})`,
      );
    }
    this.#fields = fields;
  }

  #setDynamicFields(dynamicFields: () => Record<string, any>): void {
    if (typeof dynamicFields !== "function") {
      throw new TypeError(
        `dynamicFields must be a function, instead got ${typeof dynamicFields} (${dynamicFields})`,
      );
    }
    this.#dynamicFields = dynamicFields;
  }
};

export const Logger = LoggerClass as unknown as LoggerConstructor;
