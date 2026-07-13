import * as acorn from 'acorn';
import * as walk from 'acorn-walk';
import type { BulletScriptContext } from './entities/BulletState';

const getErrorMessage = (error: unknown): string => error instanceof Error ? error.message : String(error);

export interface ParseResult {
  success: boolean;
  error?: string;
  compiledFn?: (context: BulletScriptContext) => void;
  tokenCount: number;
}

export class CodeEngine {
  public static parseAndCompile(code: string): ParseResult {
    let ast: acorn.Node;
    try {
      ast = acorn.parse(code, { ecmaVersion: 2020, locations: true });
    } catch (error: unknown) {
      return { success: false, error: `Syntax Error: ${getErrorMessage(error)}`, tokenCount: 0 };
    }

    const tokens = [...acorn.tokenizer(code, { ecmaVersion: 2020, locations: true })];
    for (let index = 0; index < tokens.length - 1; index++) {
      const token = tokens[index];
      const nextToken = tokens[index + 1];
      const semicolonLine = token.loc?.end.line;
      if (token.type.label === ';' && semicolonLine !== undefined && semicolonLine === nextToken.loc?.start.line) {
        return {
          success: false,
          error: `Format Error: line ${semicolonLine} must end after ";". Insert a newline before the next statement.`,
          tokenCount: tokens.length,
        };
      }
    }

    let isSafe = true;
    let errorMessage = '';
    let tokenCount = 0;

    // Count total nodes as token count approximation
    walk.full(ast, () => {
      tokenCount++;
    });

    // acorn-walk allows us to visit each node.
    walk.simple(ast, {
      WhileStatement() {
        isSafe = false;
        errorMessage = 'While loops are not allowed to prevent infinite loops.';
      },
      ForStatement() {
        isSafe = false;
        errorMessage = 'For loops are not allowed to prevent infinite loops.';
      },
      DoWhileStatement() {
        isSafe = false;
        errorMessage = 'Do-while loops are not allowed to prevent infinite loops.';
      },
      MemberExpression(node: acorn.MemberExpression) {
        // Prevent access to __proto__, constructor, prototype, etc.
        if (node.property.type === 'Identifier') {
          const name = node.property.name;
          if (['constructor', '__proto__', 'prototype'].includes(name)) {
            isSafe = false;
            errorMessage = `Access to forbidden property: ${name}`;
          }
        }
      },
      CallExpression(node: acorn.CallExpression) {
        // Prevent generic eval, setTimeout, etc. if called directly
        if (node.callee.type === 'Identifier') {
          const name = node.callee.name;
          if (['eval', 'setTimeout', 'setInterval', 'Function'].includes(name)) {
            isSafe = false;
            errorMessage = `Forbidden function call: ${name}`;
          }
        }
      }
    });

    if (!isSafe) {
      return { success: false, error: errorMessage, tokenCount };
    }

    try {
      // Create a function that executes the code with `this` bound to the context.
      // Using `with(this)` allows the user to omit `this.` for properties.
      // We pass `Math` explicitly to ensure it's easily available.
      const fn = new Function('Math', `
        with(this) {
          ${code}
        }
      `) as (this: BulletScriptContext, math: Math) => void;
      
      // Return a wrapper that automatically provides the Math object
      const wrapper = function(this: BulletScriptContext, context: BulletScriptContext) {
        fn.call(context, Math);
      };

      return { success: true, compiledFn: wrapper, tokenCount };
    } catch (error: unknown) {
      return { success: false, error: `Compilation Error: ${getErrorMessage(error)}`, tokenCount };
    }
  }
}
