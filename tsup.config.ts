import { defineConfig } from "tsup";

const shared = {
  target: "es6",
  splitting: false,
  sourcemap: false,
  minify: true,
  dts: true,
};

export default defineConfig([
  {
    ...shared,
    entry: ["src/index.ts"],
    esbuildOptions: (options) => {
      options.footer = {
        //Got this workaround for default export from this issue: https://github.com/egoist/tsup/issues/572
        js: "module.exports = module.exports.default;",
      };
    },
  },
  {
    ...shared,
    entry: ["src/formatter.ts"],
    format: ["cjs", "esm"],
  },
]);
