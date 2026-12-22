// The part of Node's WebAssembly the core's wrapper uses: TypeScript declares it only together with the browser's types.
declare namespace WebAssembly {
  interface Module {
    readonly opaque: never;
  }
  const Module: new (bytes: Uint8Array) => Module;
  const Instance: new (module: Module) => { readonly exports: Record<string, unknown> };
  interface Memory {
    readonly buffer: ArrayBuffer;
  }
}
