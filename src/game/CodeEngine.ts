import * as acorn from 'acorn';
import * as walk from 'acorn-walk';

export interface ParseResult {
  success: boolean;
  error?: string;
  compiledFn?: (context: unknown) => void;
  tokenCount: number;
}

type AstNode = acorn.Node & {
  body: AstNode[];
  expression: AstNode;
  kind: string;
  declarations: AstNode[];
  id: AstNode;
  name: string;
  init: AstNode | null;
  test: AstNode;
  consequent: AstNode;
  alternate: AstNode | null;
  operator: string;
  argument: AstNode;
  left: AstNode;
  right: AstNode;
  callee: AstNode;
  arguments: AstNode[];
  computed: boolean;
  optional: boolean;
  object: AstNode;
  property: AstNode;
  value: unknown;
};
type BindingKind = 'var' | 'const';

const MAX_SOURCE_LENGTH = 5000;
const MAX_AST_NODES = 512;

interface ValidationScope {
  parent: ValidationScope | null;
  bindings: Map<string, BindingKind>;
  functionScope: boolean;
}

const ALLOWED_API_NAMES = [
  'setVelocity',
  'emitBullet',
  'deployTurret',
  'getEnemyX',
  'getEnemyY',
  'getX',
  'getY',
  'getTime',
  'getDamage',
  'getVariant',
  'setDamage',
  'sin',
  'cos',
  'abs',
  'tan',
  'atan2',
  'sqrt',
  'min',
  'max',
  'random',
] as const;

const MATH_CONSTANT_NAMES = [
  'E',
  'LN10',
  'LN2',
  'LOG10E',
  'LOG2E',
  'PI',
  'SQRT1_2',
  'SQRT2',
] as const;

const MATH_METHOD_NAMES = [
  'abs',
  'acos',
  'acosh',
  'asin',
  'asinh',
  'atan',
  'atanh',
  'atan2',
  'cbrt',
  'ceil',
  'clz32',
  'cos',
  'cosh',
  'exp',
  'expm1',
  'floor',
  'fround',
  'hypot',
  'imul',
  'log',
  'log10',
  'log1p',
  'log2',
  'max',
  'min',
  'pow',
  'random',
  'round',
  'sign',
  'sin',
  'sinh',
  'sqrt',
  'tan',
  'tanh',
  'trunc',
] as const;

const ALLOWED_APIS = new Set<string>(ALLOWED_API_NAMES);
const MATH_CONSTANTS = new Set<string>(MATH_CONSTANT_NAMES);
const MATH_METHODS = new Set<string>(MATH_METHOD_NAMES);
const RESERVED_BINDING_NAMES = new Set<string>([
  ...ALLOWED_API_NAMES,
  'Math',
  'arguments',
  'eval',
]);
const ALLOWED_UNARY_OPERATORS = new Set(['+', '-', '!']);
const ALLOWED_BINARY_OPERATORS = new Set([
  '+', '-', '*', '/', '%', '**',
  '<', '<=', '>', '>=',
  '==', '!=', '===', '!==',
]);
const ALLOWED_LOGICAL_OPERATORS = new Set(['&&', '||']);
const ALLOWED_ASSIGNMENT_OPERATORS = new Set(['=', '+=', '-=', '*=', '/=', '%=', '**=']);

const SAFE_MATH: Readonly<Record<string, unknown>> = Object.freeze(Object.assign(
  Object.create(null) as Record<string, unknown>,
  Object.fromEntries(
    [...MATH_CONSTANT_NAMES, ...MATH_METHOD_NAMES].map((name) => [name, Math[name]]),
  ),
));

function createRootScope(): ValidationScope {
  return {
    parent: null,
    bindings: new Map(),
    functionScope: true,
  };
}

function createBlockScope(parent: ValidationScope): ValidationScope {
  return {
    parent,
    bindings: new Map(),
    functionScope: false,
  };
}

function findFunctionScope(scope: ValidationScope): ValidationScope {
  let current = scope;
  while (!current.functionScope && current.parent) current = current.parent;
  return current;
}

function declareBinding(scope: ValidationScope, name: string, kind: BindingKind): string | null {
  if (RESERVED_BINDING_NAMES.has(name)) {
    return `Binding name "${name}" is reserved by the DSL.`;
  }

  const targetScope = kind === 'var' ? findFunctionScope(scope) : scope;
  const existing = targetScope.bindings.get(name);
  if (existing && (existing !== 'var' || kind !== 'var')) {
    return `Binding "${name}" is already declared in this scope.`;
  }

  targetScope.bindings.set(name, kind);
  return null;
}

function resolveBinding(scope: ValidationScope, name: string): BindingKind | null {
  let current: ValidationScope | null = scope;
  while (current) {
    const binding = current.bindings.get(name);
    if (binding) return binding;
    current = current.parent;
  }
  return null;
}

function validateStatement(node: AstNode, scope: ValidationScope): string | null {
  switch (node.type) {
    case 'Program':
      return validateStatements(node.body, scope);

    case 'BlockStatement':
      return validateStatements(node.body, createBlockScope(scope));

    case 'EmptyStatement':
      return null;

    case 'ExpressionStatement':
      return validateExpression(node.expression, scope);

    case 'VariableDeclaration': {
      if (node.kind !== 'var' && node.kind !== 'const') {
        return `Variable declaration kind "${node.kind}" is not allowed.`;
      }

      for (const declaration of node.declarations) {
        if (declaration.id?.type !== 'Identifier') {
          return 'Destructuring declarations are not allowed.';
        }

        const bindingError = declareBinding(scope, declaration.id.name, node.kind);
        if (bindingError) return bindingError;

        if (declaration.init) {
          const initializerError = validateExpression(declaration.init, scope);
          if (initializerError) return initializerError;
        }
      }
      return null;
    }

    case 'IfStatement': {
      const testError = validateExpression(node.test, scope);
      if (testError) return testError;

      const consequentError = validateStatement(node.consequent, scope);
      if (consequentError) return consequentError;

      return node.alternate ? validateStatement(node.alternate, scope) : null;
    }

    default:
      return `Statement "${node.type}" is not allowed in the bullet DSL.`;
  }
}

function validateStatements(nodes: AstNode[], scope: ValidationScope): string | null {
  for (const node of nodes) {
    const error = validateStatement(node, scope);
    if (error) return error;
  }
  return null;
}

function validateExpression(node: AstNode, scope: ValidationScope): string | null {
  switch (node.type) {
    case 'Literal':
      return (typeof node.value === 'number' && Number.isFinite(node.value)) || typeof node.value === 'boolean'
        ? null
        : 'Only finite numeric and boolean literals are allowed.';

    case 'Identifier':
      return resolveBinding(scope, node.name)
        ? null
        : `Identifier "${node.name}" is not declared or allowed by the DSL.`;

    case 'UnaryExpression':
      if (!ALLOWED_UNARY_OPERATORS.has(node.operator)) {
        return `Unary operator "${node.operator}" is not allowed.`;
      }
      return validateExpression(node.argument, scope);

    case 'BinaryExpression': {
      if (!ALLOWED_BINARY_OPERATORS.has(node.operator)) {
        return `Binary operator "${node.operator}" is not allowed.`;
      }
      return validateExpressionPair(node.left, node.right, scope);
    }

    case 'LogicalExpression': {
      if (!ALLOWED_LOGICAL_OPERATORS.has(node.operator)) {
        return `Logical operator "${node.operator}" is not allowed.`;
      }
      return validateExpressionPair(node.left, node.right, scope);
    }

    case 'ConditionalExpression': {
      const testError = validateExpression(node.test, scope);
      if (testError) return testError;
      return validateExpressionPair(node.consequent, node.alternate!, scope);
    }

    case 'AssignmentExpression': {
      if (!ALLOWED_ASSIGNMENT_OPERATORS.has(node.operator)) {
        return `Assignment operator "${node.operator}" is not allowed.`;
      }
      if (node.left?.type !== 'Identifier') {
        return 'Assignments may only target local variables.';
      }
      const binding = resolveBinding(scope, node.left.name);
      if (!binding) return `Assignment target "${node.left.name}" is not a local variable.`;
      if (binding === 'const') return `Cannot assign to const binding "${node.left.name}".`;
      return validateExpression(node.right, scope);
    }

    case 'CallExpression':
      return validateCallExpression(node, scope);

    case 'MemberExpression':
      return validateMathConstant(node);

    default:
      return `Expression "${node.type}" is not allowed in the bullet DSL.`;
  }
}

function validateExpressionPair(left: AstNode, right: AstNode, scope: ValidationScope): string | null {
  return validateExpression(left, scope) ?? validateExpression(right, scope);
}

function validateCallExpression(node: AstNode, scope: ValidationScope): string | null {
  if (node.optional) return 'Optional calls are not allowed.';

  if (node.callee?.type === 'Identifier') {
    if (!ALLOWED_APIS.has(node.callee.name)) {
      return `Call to "${node.callee.name}" is not allowed by the DSL.`;
    }
  } else if (node.callee?.type === 'MemberExpression') {
    const methodName = getStaticMathProperty(node.callee);
    if (!methodName || !MATH_METHODS.has(methodName)) {
      return 'Only allowlisted Math methods may be called.';
    }
  } else {
    return 'Only direct calls to allowlisted APIs or Math methods are allowed.';
  }

  for (const argument of node.arguments) {
    if (argument.type === 'SpreadElement') return 'Spread arguments are not allowed.';
    const argumentError = validateExpression(argument, scope);
    if (argumentError) return argumentError;
  }
  return null;
}

function validateMathConstant(node: AstNode): string | null {
  const propertyName = getStaticMathProperty(node);
  if (!propertyName) {
    return node.computed
      ? 'Computed member access is not allowed.'
      : 'Only direct access to allowlisted Math constants is allowed.';
  }
  return MATH_CONSTANTS.has(propertyName)
    ? null
    : `Math property "${propertyName}" is not an allowlisted constant.`;
}

function getStaticMathProperty(node: AstNode): string | null {
  if (
    node.type !== 'MemberExpression'
    || node.computed
    || node.optional
    || node.object?.type !== 'Identifier'
    || node.object.name !== 'Math'
    || node.property?.type !== 'Identifier'
  ) {
    return null;
  }
  return node.property.name;
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

export class CodeEngine {
  public static parseAndCompile(code: string): ParseResult {
    if (typeof code !== 'string' || code.length > MAX_SOURCE_LENGTH) {
      return {
        success: false,
        error: `Validation Error: Bullet code must be at most ${MAX_SOURCE_LENGTH} characters.`,
        tokenCount: 0,
      };
    }

    let ast: acorn.Node;
    try {
      ast = acorn.parse(code, { ecmaVersion: 2020 });
    } catch (error: unknown) {
      return { success: false, error: 'Syntax Error: ' + getErrorMessage(error), tokenCount: 0 };
    }

    let tokenCount = 0;
    try {
      walk.full(ast, () => {
        tokenCount++;
      });

      if (tokenCount > MAX_AST_NODES) {
        return {
          success: false,
          error: `Validation Error: Bullet code exceeds the ${MAX_AST_NODES}-node complexity limit.`,
          tokenCount,
        };
      }

      const validationError = validateStatement(ast as unknown as AstNode, createRootScope());
      if (validationError) {
        return { success: false, error: 'Validation Error: ' + validationError, tokenCount };
      }
    } catch (error: unknown) {
      return { success: false, error: 'Validation Error: ' + getErrorMessage(error), tokenCount };
    }

    try {
      const fn = new Function(
        ...ALLOWED_API_NAMES,
        'Math',
        `"use strict";\n${code}`,
      );
      let runtimeRandom = Math.random;
      const runtimeMath = Object.freeze(Object.assign(
        Object.create(null) as Record<string, unknown>,
        SAFE_MATH,
        { random: () => runtimeRandom() },
      ));

      const wrapper = function(context: unknown) {
        const runtimeContext = context && typeof context === 'object'
          ? context as Record<string, unknown>
          : {};
        const apiValues = ALLOWED_API_NAMES.map((name) => runtimeContext[name]);
        const previousRandom = runtimeRandom;
        runtimeRandom = typeof runtimeContext.random === 'function'
          ? runtimeContext.random as () => number
          : Math.random;
        try {
          fn(...apiValues, runtimeMath);
        } finally {
          runtimeRandom = previousRandom;
        }
      };

      return { success: true, compiledFn: wrapper, tokenCount };
    } catch (error: unknown) {
      return { success: false, error: 'Compilation Error: ' + getErrorMessage(error), tokenCount };
    }
  }
}
