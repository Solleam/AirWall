/** CSP-safe recursive-descent expression parser for AirWall Calculator. */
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

export function mountCalculator(container, ctx) {
  const { lang, showToast } = ctx;
  const zh = lang === 'zh-CN';

  let expression = '';
  let lastResult = '0';
  let justEvaluated = false;
  const history = [];

  const layout = document.createElement('div');
  layout.className = 'calc-layout';

  const shell = document.createElement('div');
  shell.className = 'calc-shell';

  const display = document.createElement('div');
  display.className = 'calc-display';
  const exprEl = document.createElement('div');
  exprEl.className = 'calc-expr';
  const resEl = document.createElement('div');
  resEl.className = 'calc-result';
  resEl.textContent = '0';
  display.append(exprEl, resEl);

  const keysGrid = document.createElement('div');
  keysGrid.className = 'calc-keys';

  const KEYS = [
    { label: 'C', type: 'op', action: 'clear' },
    { label: '(', type: 'op', val: '(' },
    { label: ')', type: 'op', val: ')' },
    { label: '÷', type: 'op', val: '÷' },
    { label: '7', val: '7' },
    { label: '8', val: '8' },
    { label: '9', val: '9' },
    { label: '×', type: 'op', val: '×' },
    { label: '4', val: '4' },
    { label: '5', val: '5' },
    { label: '6', val: '6' },
    { label: '−', type: 'op', val: '−' },
    { label: '1', val: '1' },
    { label: '2', val: '2' },
    { label: '3', val: '3' },
    { label: '+', type: 'op', val: '+' },
    { label: '0', val: '0' },
    { label: '.', val: '.' },
    { label: '⌫', type: 'op', action: 'back' },
    { label: '=', type: 'eq', action: 'eq' }
  ];

  const historyBox = document.createElement('aside');
  historyBox.className = 'calc-history';
  const histHead = document.createElement('div');
  histHead.className = 'calc-history-head';
  const histTitle = document.createElement('span');
  histTitle.textContent = zh ? '计算历史' : 'History';
  const copyBtn = document.createElement('button');
  copyBtn.type = 'button';
  copyBtn.className = 'sticky-mini-btn';
  copyBtn.textContent = zh ? '复制结果' : 'Copy';
  histHead.append(histTitle, copyBtn);

  const histList = document.createElement('div');
  histList.className = 'calc-history-list';
  historyBox.append(histHead, histList);

  const renderDisplay = () => {
    exprEl.textContent = expression || '';
    resEl.textContent = lastResult;
  };

  const renderHistory = () => {
    histList.replaceChildren();
    if (!history.length) {
      const empty = document.createElement('p');
      empty.className = 'game-hint';
      empty.textContent = zh ? '支持键盘直接输入算式并按 Enter 计算。' : 'Type expressions via keyboard and press Enter.';
      histList.appendChild(empty);
      return;
    }
    for (const item of history.slice(0, 12)) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'calc-history-item';
      btn.textContent = `${item.expr} = ${item.result}`;
      btn.addEventListener('click', () => {
        expression = String(item.result);
        lastResult = String(item.result);
        justEvaluated = false;
        renderDisplay();
      });
      histList.appendChild(btn);
    }
  };

  const pushInput = (token) => {
    if (justEvaluated && /^[0-9.(]$/.test(token)) {
      expression = '';
    }
    justEvaluated = false;
    expression += token;
    try {
      const preview = evaluateMathExpression(expression);
      if (preview !== null) lastResult = String(preview);
    } catch {
      // Partial expression while typing is expected.
    }
    renderDisplay();
  };

  const commitEval = () => {
    if (!expression) return;
    try {
      const val = evaluateMathExpression(expression);
      if (val === null) return;
      history.unshift({ expr: expression, result: val });
      lastResult = String(val);
      expression = String(val);
      justEvaluated = true;
      renderDisplay();
      renderHistory();
    } catch {
      lastResult = zh ? '算式错误' : 'Error';
      renderDisplay();
    }
  };

  const handleAction = (item) => {
    if (item.action === 'clear') {
      expression = '';
      lastResult = '0';
      justEvaluated = false;
      renderDisplay();
    } else if (item.action === 'back') {
      justEvaluated = false;
      expression = expression.slice(0, -1);
      if (!expression) lastResult = '0';
      renderDisplay();
    } else if (item.action === 'eq') {
      commitEval();
    } else if (item.val) {
      pushInput(item.val);
    }
  };

  for (const item of KEYS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'calc-key';
    if (item.type === 'op') btn.classList.add('is-op');
    if (item.type === 'eq') btn.classList.add('is-eq');
    btn.textContent = item.label;
    btn.addEventListener('click', () => handleAction(item));
    keysGrid.appendChild(btn);
  }

  copyBtn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(lastResult);
      showToast(zh ? `已复制 ${lastResult}` : `Copied ${lastResult}`);
    } catch {
      showToast(zh ? '复制失败' : 'Copy failed');
    }
  });

  const onKeyDown = (e) => {
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
    if (/^[0-9.()%]$/.test(e.key)) {
      e.preventDefault();
      pushInput(e.key);
    } else if (e.key === '+' || e.key === '-') {
      e.preventDefault();
      pushInput(e.key === '-' ? '−' : '+');
    } else if (e.key === '*') {
      e.preventDefault();
      pushInput('×');
    } else if (e.key === '/') {
      e.preventDefault();
      pushInput('÷');
    } else if (e.key === 'Enter' || e.key === '=') {
      e.preventDefault();
      commitEval();
    } else if (e.key === 'Backspace') {
      e.preventDefault();
      handleAction({ action: 'back' });
    } else if (e.key === 'c' || e.key === 'C') {
      e.preventDefault();
      handleAction({ action: 'clear' });
    }
  };
  window.addEventListener('keydown', onKeyDown);

  shell.append(display, keysGrid);
  layout.append(shell, historyBox);
  container.appendChild(layout);
  renderHistory();

  return {
    destroy() {
      window.removeEventListener('keydown', onKeyDown);
    }
  };
}
