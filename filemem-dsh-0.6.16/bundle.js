// rc1host root-level bundle entry (2026-12-04, the sc package shape:
// the app-side plugin loader resolves the package-root bundle.js).
// The inlined build lives in the dist-js/ layout so the vendored
// dsh-llm's module-level createRequire(import.meta.url,
// '../package.json') version read keeps resolving to the package
// root. The host-instance schemastery posture: dist-js/bundle.js is
// built with --external:@deepseek-ai/schemastery, so its bare imports
// resolve at runtime through the host plugins-layer bridge
// (plugins/node_modules/@deepseek-ai -> the host tree) to the HOST
// schemastery — the engine settings form walks a host-instance schema.
export * from "./dist-js/bundle.js";
