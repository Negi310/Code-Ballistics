declare module 'js-interpreter' {
  class Interpreter {
    constructor(code: string, initFunc?: (interpreter: Interpreter, globalObject: unknown) => void);
    run(): boolean;
    step(): boolean;
    setProperty(obj: unknown, name: string, value: unknown): void;
    createNativeFunction(func: (...args: unknown[]) => unknown): unknown;
    value: unknown;
  }
  export = Interpreter;
}
