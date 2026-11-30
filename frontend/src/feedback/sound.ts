// Platform shim. Metro resolves `./sound` to `sound.web.ts` (web) or
// `sound.native.ts` (iOS/Android); this base file lets tsc and any
// non-platform bundler resolve the import. Do not add platform logic here.
export * from "./sound.web";
