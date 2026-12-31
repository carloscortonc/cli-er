# Features

## Help generation
`cli-er` will include by default a help option (`-h`/`--help`), which will generate help on the current location (scoped). Some features include:
- Document negated option aliases.
- Options from parent scopes will also be documented, in the same way it is implemented when parsing arguments.
- Enable override of `Usage` section for commands.
- Use of `process.stdout.columns` to format the help and line-breaks appropriately.

## Routing
A "location" is calculated and returned by [`Cli.parse`](/reference/api#parseargs): this is the route to the final invocable command.
With this location, the [`Cli.run`](/reference/api#runargs) method generates a list of candidate files to execute and forward the parsed options. For each element of the location list (`[...rest, element]`):
1. `{...rest}/{element}/index` file.
2. `{...rest}/{element}` file.
3. The name of the entrypoint file

For all of these candidates, only the two from the last element are imported with default import, the rest with named import (the name of the last element).  
For single commands, the location is prefixed with [`CliOptions.rootCommand`](/reference/cli-options#rootcommand), if declared as string.

### Example
If the location is `["nms", "cmd"]` for an entryfile `cli.js`, the list of candidates (in order) will be:
1. `/nms/cmd/index.js` - default import
2. `/nms/cmd.js` - default import
3. `/nms/index.js` - named import  (`cmd`)
4. `/nms.js` - named import  (`cmd`)
5. `/index.js` - named import  (`cmd`)
6. `/cli.js` - named import  (`cmd`)

## Lifecycle hooks
Hooks can be defined and triggered when using `Cli.run()`:

```
Cli.run()
  ↓
hooks.beforeParse()
  ↓
parseArguments()
  ↓
hooks.afterParse()
  ↓
  ├─ version/help/error → exit
  └─ continue to execution
  ↓
hooks.beforeExecute()
  ↓
command.action() / script-execution
  ↓
hooks.afterExecute()
```

Some rules:

- `hooks.beforeExecute` **always** gets called before action/script
- `hooks.afterExecute` gets called after action/script. If `hooks.beforeExecute` thows an error, action/script will be skipped, but this hook will **always** get called

This enables features like:
- Logging/Telemetry
- Authentication handling
- Resource cleanup
- Update checks/notifications

Check the [hooks example](/examples/hooks) for a use case.

## Plugins
Plugins allow registering a set of hooks with related functionality. The plugin is a way to encapsulate them:

```typescript
interface Plugin {
  name: string;
  init?: (cli: Cli) => void | Promise<void>;
  hooks?: Hooks;
}
```

When declared, `CliOptions.hooks` are integrated into a "global" plugin which gets the first order position, followed by all `CliOptions.plugins`.

Apart from the hook-rules declared above, one thing to keep in mind is the order for all plugin's beforeExecute/afterExecute hooks:
- All `beforeExecute` hooks are run in order, synchronously.  If a hook throws an error, the rest of `beforeExecute` hooks do not get called. The library tracks which were run (even if an exception was thrown)
- Those plugins with `beforeExecute` hook that did not run will not get their `afterExecute` called. All the rest will.

Check the [plugin example](/examples/plugin) for a use case.

## Configuration file support
A list of configuration file names can be used, so its contents will be processed when using [`Cli.run`](/reference/api#runargs).  
Starting from the current directory where the cli is invoked (`process.cwd()`), the program will search up a file matching the provided list.
The default format support is `JSON`, but a parser may be provided to manage other formats:

```typescript
import { parse } from 'ini'; // https://github.com/npm/ini

new Cli(definition, {
  configFile: {
    names: [".npmrc", "npmrc"],
    parse: (content) => parse(content),
  },
}).run();
```

## Environment-variable prefix support
A [prefix](/reference/cli-options#envprefix) for environment variables can be provided, so those with such prefix will extracted into options and used inside [`Cli.run`](/reference/api#runargs).  
The final option key is the result of stripping the prefix and transforming to lowercase.

> `envPrefix` extracted options have **HIGHER** precedence over `configFile` parsed options

```typescript
// process.env: { RPI_USER: "uservalue", RPI_IP: "ipvalue" }

const c = new Cli(definition, { envPrefix: "RPI_"} ).run();

// Final options will include:
// { user: "uservalue", ip: "ipvalue"}
```


## Intl support
To internationalize library messages, the [`CliOptions.messages`](/reference/cli-options#messages) can be used to override the default messages. Check the [intl-cli example](/examples/intl-cli) for a use case.  
`CliOptions.messages` can be also be used to specify descriptions for element's definition. For this, the key must be the full route to such element, followed by `".description"`, e.g:
```javascript
new Cli({
  nms: {
    options: {
      cmd: {
        debug: { type: "boolean"}
      }
    }
  }
}, {
  messages: {
    "nms.description": "Namespace",
    "nms.cmd.description": "Command",
    "nms.cmd.debug.description": "Option",
  }
})
```

## Bash completion
`cli-er` includes a command to generate bash-completions for the cli. This can be configured through [`CliOptions.completion`](/reference/cli-options#completion), to change the name of such command, or to disable this behaviour.  
You can check [here](https://github.com/carloscortonc/cli-er/blob/develop/examples/docker/completions.sh) the generated script for docker example.
> The script was tested with `bash` version 3.2.57 and `zsh` version 5.9.

## Debug logger
`cli-er` ships with an static debug logger, similar to [debug](https://www.npmjs.com/package/debug) package:

- Instantiate a logger for a given namespace.
- The value of `process.env.DEBUG` is checked to determine if logs should be generated, looking for a comma-separated list of enabled namespaces. It supports "*" and "namespace*" format.
- The logs are sent to `stderr`.
- The log format is `{namespace} {message}\n`.

```typescript
// cli.js
const debug = Cli.debug("cliname");

debug("Some message");
```

And then:

```sh
$ DEBUG=cliname node cli.js
# cliname Some message
```

Check the [debug-logger example](/examples/debug-logger) for a use case.

## Debug mode
When active, the library will generate debug logs warning about problems, deprecations or suggestions. Two types exist:
- `WARN`: to indicated misused or deprecated options.
- `TRACE`: information related to the execution (like the list of considered files to invoke).

If any `WARN` log is generated, the `exitCode` will be set to `1`, so a simple validation-workflow can be built with this.
To see how to enable it check [`CliOptions.debug`](/reference/cli-options#debug).

## Output formatters

Import the formatters you need from `cli-er/formatter`. Each function returns a string, so you can
choose where to print or save it. The main CLI entry point does not load the formatters.

```ts
import { json, table, tree } from "cli-er/formatter";

const packages = [
  { name: "web", version: "1.0.0" },
  { name: "api", version: "2.0.1" },
];

console.log(json(packages));
console.log(table(packages));
// ┌──────┬─────────┐
// │ name │ version │
// ├──────┼─────────┤
// │ web  │ 1.0.0   │
// │ api  │ 2.0.1   │
// └──────┴─────────┘

console.log(tree([{ label: "packages", children: [{ label: "web" }, { label: "api" }] }]));
// packages
// ├── web
// └── api
```

- `json(value)` uses two spaces for indentation and returns an empty string if `JSON.stringify` returns `undefined`.
- `table(rows)` collects column names in first-seen order. Missing and null values leave a blank cell. Use plain text for alignment. Widths are measured in JavaScript string units.
- `tree(roots)` accepts a list of nodes with a string `label` and optional `children`.

## Typescript support
You can check [this example](/examples/ts-cli) on how to write a full typescript cli application. Some features are:
- [Typed command options](/reference/api#typing-commands-options): utility to infer the type of the final options for a command.
- [Typed namespace options](/reference/api#typing-namespaces-options): utility to infer the type of the final options for a namespace.