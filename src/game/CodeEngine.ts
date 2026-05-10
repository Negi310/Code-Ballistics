import * as acorn from 'acorn';
import * as walk from 'acorn-walk';

export interface ParseResult {
  success: boolean;
  error?: string;
  compiledFn?: (context: any) => void;
  tokenCount: number;
}

export class CodeEngine {
  public static parseAndCompile(code: string): ParseResult {
    let ast: acorn.Node;
    try {
      ast = acorn.parse(code, { ecmaVersion: 2020 });
    } catch (e: any) {
      return { success: false, error: 'Syntax Error: ' + e.message, tokenCount: 0 };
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
      MemberExpression(node: any) {
        // Prevent access to __proto__, constructor, prototype, etc.
        if (node.property.type === 'Identifier') {
          const name = node.property.name;
          if (['constructor', '__proto__', 'prototype'].includes(name)) {
            isSafe = false;
            errorMessage = `Access to forbidden property: ${name}`;
          }
        }
      },
      CallExpression(node: any) {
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
      `);
      
      // Return a wrapper that automatically provides the Math object
      const wrapper = function(this: any, context: any) {
        fn.call(context, Math);
      };

      return { success: true, compiledFn: wrapper, tokenCount };
    } catch (e: any) {
      return { success: false, error: 'Compilation Error: ' + e.message, tokenCount };
    }
  }
}
