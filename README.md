# consigliere [![](https://img.shields.io/npm/v/consigliere.svg)](https://www.npmjs.com/package/consigliere)

🍝 A simple-to-use JSON logger. Quick to start, intuitive interface, rich with customisation.

```js
import { logger } from "consigliere";

logger.debug("Something just happened", { detail: "Something" });
// {"detail":"Something","message":"Something just happened","level":"debug"}

logger.error(new Error("Something must have gone horribly wrong"));
// {"message":"Something must have gone horribly wrong","stack":"Error: Something must have gone horribly wrong\n    at…","name":"Error","level":"error"}
```

![](https://user-images.githubusercontent.com/516342/134087468-7c45d5c6-dd07-4428-b6b2-76133817fdd4.gif)

Each level is a method. It accepts a subject and optional enrichment fields: `logger.info(subject, enrichment)`.

| Subject       | Record                                                                |
| ------------- | --------------------------------------------------------------------- |
| String        | `message`                                                             |
| Object        | Its fields                                                            |
| Error         | `message`, `name`, `stack`, `cause` and any other field the error has |
| Array         | `message`, items joined with a comma                                  |
| Anything else | `message`, the JSON representation                                    |

## Options

`logger` is ready to use. Create your own with `new Logger(options)`. All options are optional.

| Option          | Type                | Default                                                          | Purpose                               |
| --------------- | ------------------- | ---------------------------------------------------------------- | ------------------------------------- |
| `levels`        | `string[]`          | `trace`, `debug`, `verbose`, `info`, `warn`, `error`, `critical` | Ordered list of levels, lowest first  |
| `level`         | `string`            | First level                                                      | Minimal level to log                  |
| `device`        | `function`          | `console.log`                                                    | Where the record goes                 |
| `parser`        | `function`, `false` | `NORMALISE`                                                      | What the device receives              |
| `fields`        | `object`            | `{}`                                                             | Constant fields, added to each record |
| `dynamicFields` | `function`          | `() => ({})`                                                     | Fields computed for each record       |

`level`, `levels` and `device` can also be set on an existing logger. Use `Object.freeze(logger)` to prevent that.

## Levels

Anything below the minimal level is silent.

```js
import { Logger } from "consigliere";

const logger = new Logger({ level: "warn" });

logger.info("I have a message to relay"); // Nothing happens
logger.warn("Something worrying happened"); // Logs record

logger.level = "info";
logger.info("I have a message to relay"); // Logs record
```

Use your own levels. TypeScript knows which methods the logger has.

```ts
const levels = ["low", "medium", "high"] as const;
const logger = new Logger({ levels, level: "medium" });

logger.low("I have something to show you"); // Nothing happens
logger.high("Something worrying happened"); // Logs record
logger.error("Something must have gone horribly wrong"); // TypeScript error: "error" is not one of the levels
```

## Device

The device receives the parsed record. The level method returns what the device returns, so the result of an asynchronous device can be awaited.

```ts
const logger = new Logger({
  device: (json: string): boolean => navigator.sendBeacon("/log", json),
});
```

## Parser

The parser decides what the device receives. For `logger.info("Hello", { count: 1, tags: ["a"] })`:

| Parser             | Device receives                                                |
| ------------------ | -------------------------------------------------------------- |
| `NORMALISE`        | `'{"count":1,"tags":["a"],"message":"Hello","level":"info"}'`  |
| `RAW` or `false`   | `{ count: 1, tags: ["a"], message: "Hello", level: "info" }`   |
| `NORMALISE_VALUES` | `{ count: 1, tags: '["a"]', message: "Hello", level: "info" }` |

Or parse the record yourself. The level is available through `this`, for the parser and for the device.

```js
import { Logger } from "consigliere";

const logger = new Logger({
  fields: { application: "my-app" },
  parser: function ({ application, ...record }) {
    return JSON.stringify({
      application,
      level: this.level,
      records: [record],
    });
  },
});

logger.warn("Hello");
// {"application":"my-app","level":"warn","records":[{"message":"Hello","level":"warn"}]}
```

## Fields

```js
const logger = new Logger({
  fields: {
    application: "my-app",
    version: "0.0.1",
  },
  dynamicFields: () => ({
    uptime: performance.now(),
  }),
});
```

When the same field comes from more than one place, the more specific one wins: subject, then enrichment, then `dynamicFields`, then `fields`.
