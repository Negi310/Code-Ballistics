declare module 'js-interpreter' {
  class Interpreter {
    constructor(code: string, initFunc?: (interpreter: Interpreter, globalObject: any) => void);
    run(): boolean;
    step(): boolean;
    setProperty(obj: any, name: string, value: any): void;
    createNativeFunction(func: Function): any;
    value: any;
  }
  export = Interpreter;
}
