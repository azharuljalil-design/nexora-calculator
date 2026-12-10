type Token = { kind: "number" | "name" | "symbol"; text: string };
/** Powers associate right; signed exponents are unary expressions. Trigonometry uses radians. */
export function evaluateExpression(expression: string): number {
  if (expression.length > 2000) throw new Error("Use an expression of at most 2,000 characters.");
  const tokens: Token[] = [];
  let source = expression.trim();
  while (source) {
    const match = /^(?:(\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?|([a-zA-Z]+)|([()+*/^\-]))/.exec(source);
    if (!match) throw new Error("Invalid number or unsupported character.");
    tokens.push({ kind: match[1] ? "number" : match[2] ? "name" : "symbol", text: match[0].toLowerCase() });
    source = source.slice(match[0].length).trimStart();
  }
  let cursor = 0;
  const take = (symbol: string) => tokens[cursor]?.text === symbol ? (cursor++, true) : false;
  function finite(value: number): number {
    if (!Number.isFinite(value)) throw new Error("The expression has no finite real result. Check division by zero and function domains.");
    return value;
  }
  function atom(): number {
    if (take("(")) { const value = sum(); if (!take(")")) throw new Error("Mismatched parentheses."); return value; }
    const token = tokens[cursor++];
    if (!token) throw new Error("Incomplete expression.");
    if (token.kind === "number") return finite(Number(token.text));
    if (token.text === "pi") return Math.PI;
    const functions: Record<string, (x: number) => number> = { sin: Math.sin, cos: Math.cos, tan: Math.tan, sqrt: Math.sqrt, log: Math.log10, ln: Math.log };
    const fn = functions[token.text];
    if (!fn || !take("(")) throw new Error("Use a supported function followed by parentheses, for example sin(pi/2).");
    const value = sum();
    if (!take(")")) throw new Error("Mismatched parentheses.");
    if (token.text === "tan") {
      const halfTurn = Math.PI / 2;
      const nearest = Math.round(value / halfTurn);
      if (Number.isSafeInteger(nearest) && nearest % 2 !== 0 && value === nearest * halfTurn) {
        throw new Error("Tangent is undefined at odd multiples of π/2.");
      }
    }
    return finite(fn(value));
  }
  function power(): number { const base = atom(); return take("^") ? finite(base ** unary()) : base; }
  function unary(): number { return take("+") ? unary() : take("-") ? -unary() : power(); }
  function product(): number { let value = unary(); while (cursor < tokens.length) { if (take("*")) value = finite(value * unary()); else if (take("/")) value = finite(value / unary()); else break; } return value; }
  function sum(): number { let value = product(); while (cursor < tokens.length) { if (take("+")) value = finite(value + product()); else if (take("-")) value = finite(value - product()); else break; } return value; }
  const result = sum();
  if (cursor !== tokens.length) throw new Error("Use explicit multiplication, for example 2*pi.");
  return result;
}
