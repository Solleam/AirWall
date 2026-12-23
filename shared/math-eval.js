/** CSP-safe recursive-descent expression parser shared by Calculator and OmniBox. */
export function evaluateMathExpression(raw) {
  const src = String(raw || '')
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/−/g, '-')
    .replace(/\s+/g, '');

  if (!src) return null;
  let pos = 0;

  const peek = () => src[pos] || '';

  function parseNumber() {
    const start = pos;
    let sawDot = false;
    while (pos < src.length) {
      const ch = src[pos];
      if (ch >= '0' && ch <= '9') {
        pos++;
      } else if (ch === '.' && !sawDot) {
        sawDot = true;
        pos++;
      } else {
        break;
      }
    }
    if (pos === start || src.slice(start, pos) === '.') {
      throw new Error('Invalid number');
    }
    let val = Number(src.slice(start, pos));
    if (peek() === '%') {
      pos++;
      val /= 100;
    }
    return val;
  }

  function parseFactor() {
    if (peek() === '+') {
      pos++;
      return parseFactor();
    }
    if (peek() === '-') {
      pos++;
      return -parseFactor();
    }
    if (peek() === '(') {
      pos++;
      const val = parseExpr();
      if (peek() !== ')') throw new Error('Missing )');
      pos++;
      if (peek() === '%') {
        pos++;
        return val / 100;
      }
      return val;
    }
    return parseNumber();
  }

  function parseTerm() {
    let left = parseFactor();
    while (peek() === '*' || peek() === '/') {
      const op = src[pos++];
      const right = parseFactor();
      if (op === '*') left *= right;
      else {
        if (right === 0) throw new Error('Division by zero');
        left /= right;
      }
    }
    return left;
  }

  function parseExpr() {
    let left = parseTerm();
    while (peek() === '+' || peek() === '-') {
      const op = src[pos++];
      const right = parseTerm();
      left = op === '+' ? left + right : left - right;
    }
    return left;
  }

  const value = parseExpr();
  if (pos !== src.length || !Number.isFinite(value)) {
    throw new Error('Invalid expression');
  }
  return Number(value.toPrecision(12));
}
