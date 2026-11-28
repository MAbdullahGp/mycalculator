// Calculator State
let expression = '';
let justEvaluated = false;

const mainDisplay = document.getElementById('mainDisplay');
const expressionDisplay = document.getElementById('expressionDisplay');
const insultDisplay = document.getElementById('insultDisplay');
const calculatorEl = document.getElementById('calculator');
const screenEl = document.getElementById('screen');
const statusTextEl = document.getElementById('statusText');
const tiltLayerEl = document.getElementById('tiltLayer');
const calcGridEl = document.querySelector('.calc-grid');
const themeMetaEl = document.querySelector('meta[name="theme-color"]');
const themeButtons = Array.from(document.querySelectorAll('.theme-dot[data-theme-btn]'));
const opButtons = Array.from(document.querySelectorAll('.key-op[data-key]'));

const THEME_STORAGE_KEY = 'calculator_abuser_theme';
const THEMES = {
  amber: { metaColor: '#0a0a0a' },
  cyber: { metaColor: '#07131a' },
  crimson: { metaColor: '#14090e' }
};

const DISPLAY_SIZE_CLASSES = ['display-size-sm', 'display-size-md', 'display-size-lg'];
const MOOD_SCREEN_CLASSES = ['mood-roast', 'mood-error', 'mood-respect'];
const MOOD_TEXT_CLASSES = ['mood-text-roast', 'mood-text-error', 'mood-text-respect'];
const STATUS_LABELS = {
  idle: 'READY',
  calculating: 'CALCULATING',
  roast: 'ROASTED',
  error: 'ERROR',
  respect: 'RESPECT'
};

const PARTICLE_SETS = {
  roast: ['💀', '🔥', '🙄', '🤡', '📉'],
  error: ['💥', '⚠️', '🚫', '⚡'],
  respect: ['🧠', '✨', '⚡', '🎯', '👏']
};

const reducedMotionQuery = typeof window.matchMedia === 'function'
  ? window.matchMedia('(prefers-reduced-motion: reduce)')
  : null;

function prefersReducedMotion() {
  return Boolean(reducedMotionQuery && reducedMotionQuery.matches);
}

// Theme Controller
function setTheme(themeName) {
  const theme = Object.prototype.hasOwnProperty.call(THEMES, themeName) ? themeName : 'amber';
  if (theme === 'amber') {
    delete document.documentElement.dataset.theme;
  } else {
    document.documentElement.dataset.theme = theme;
  }

  for (const btn of themeButtons) {
    const isActive = btn.dataset.themeBtn === theme;
    btn.classList.toggle('active', isActive);
    btn.setAttribute('aria-pressed', String(isActive));
  }

  if (themeMetaEl) {
    themeMetaEl.setAttribute('content', THEMES[theme].metaColor);
  }

  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Ignore storage restrictions
  }
}

(function initTheme() {
  let savedTheme = 'amber';
  try {
    savedTheme = localStorage.getItem(THEME_STORAGE_KEY) || 'amber';
  } catch {
    savedTheme = 'amber';
  }
  setTheme(savedTheme);

  for (const btn of themeButtons) {
    btn.addEventListener('click', () => {
      setTheme(btn.dataset.themeBtn);
    });
  }
})();

// Roast database categorized by math offense
const ROASTS = {
  ADD_SUB_ZERO: [
    "Adding or subtracting zero? Truly a groundbreaking waste of electricity.",
    "It's the exact same number. Zero does nothing. Just like your brain right now.",
    "Did you seriously need a microchip to verify what '+ 0' does?"
  ],
  MULT_DIV_ONE: [
    "Multiplying or dividing by 1? Congratulations, it's the exact same number.",
    "Did you just want to see your own number repeated back to you?",
    "A potted plant knows that multiplying by 1 changes nothing."
  ],
  MULT_ZERO: [
    "Anything times zero is zero. They taught this on day one of elementary school.",
    "Zero. Always zero. Just like the effort you put into thinking.",
    "Why type a number at all if you're just going to multiply it by zero?"
  ],
  BASE_TEN: [
    "You used a calculator instead of just moving the decimal point? Lazy.",
    "Just slap a zero on the end next time. We live in a Base-10 world.",
    "Moving a decimal point one spot was too exhausting for you?"
  ],
  ONE_OR_TWO: [
    "Did you genuinely just check if reality still works, or did you forget what 2+2 is?",
    "You used silicon transistors for toddler math. Shameful.",
    "Next time count on your fingers—you only needed two of them."
  ],
  SINGLE_ADD_SUB: [
    "Look down at your hands. You have ten built-in fingers for this.",
    "Single-digit math? My battery is dying of secondhand embarrassment.",
    "A second-grader could have done that in their head faster than you typed it."
  ],
  SINGLE_MULT: [
    "Someone clearly slept through 3rd-grade multiplication tables.",
    "Did you really need a machine for basic single-digit times tables?",
    "Flashcard failure detected. Memorize your times tables."
  ],
  NO_OPERATOR: [
    "You just typed a number and pressed equals. What plot twist were you expecting?",
    "Yes, that number equals itself. Riveting discovery.",
    "That's not even a math problem. You forgot the operator, genius."
  ],
  DIV_SELF: [
    "Any number divided by itself is 1. Every single time.",
    "Dividing a number by itself? Spoiler alert: it's 1.",
    "You really needed digital confirmation that a number fits into itself once?"
  ],
  DIV_ZERO: [
    "Dividing by zero? Trying to break the universe won't hide your bad math.",
    "Undefined. Just like your grasp of basic arithmetic rules.",
    "You can't divide by zero. Even a toaster knows that."
  ],
  HARD_MATH: [
    "Fine, that one was actually worth using a calculator for.",
    "Okay, fair enough. Nobody wants to do that in their head.",
    "Finally, a calculation that doesn't insult my circuitry."
  ]
};

function pickRandom(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function formatPretty(expr) {
  if (!expr) return '0';
  return expr
    .replace(/\*/g, '×')
    .replace(/\//g, '÷')
    .replace(/-/g, '−');
}

function setMood(mood) {
  if (screenEl) {
    screenEl.classList.remove(...MOOD_SCREEN_CLASSES);
  }

  if (mood === 'roast' || mood === 'error' || mood === 'respect') {
    document.body.dataset.mood = mood;
    if (screenEl) {
      screenEl.classList.add(`mood-${mood}`);
    }
    if (statusTextEl) {
      statusTextEl.textContent = STATUS_LABELS[mood];
    }
  } else {
    delete document.body.dataset.mood;
    if (statusTextEl) {
      statusTextEl.textContent = mood === 'calculating'
        ? STATUS_LABELS.calculating
        : STATUS_LABELS.idle;
    }
  }
}

function triggerShake() {
  if (prefersReducedMotion() || !calculatorEl) return;
  if (tiltLayerEl) {
    tiltLayerEl.style.setProperty('--tilt-x', '0deg');
    tiltLayerEl.style.setProperty('--tilt-y', '0deg');
  }
  calculatorEl.classList.remove('shake');
  void calculatorEl.offsetWidth;
  calculatorEl.classList.add('shake');
  const cleanup = () => calculatorEl.classList.remove('shake');
  calculatorEl.addEventListener('animationend', cleanup, { once: true });
  setTimeout(cleanup, 400);
}

function triggerValuePop() {
  if (prefersReducedMotion() || !mainDisplay) return;
  mainDisplay.classList.remove('value-pop');
  void mainDisplay.offsetWidth;
  mainDisplay.classList.add('value-pop');
  const cleanup = () => mainDisplay.classList.remove('value-pop');
  mainDisplay.addEventListener('animationend', cleanup, { once: true });
  setTimeout(cleanup, 250);
}

function spawnRipple(btn, clientX, clientY) {
  if (!btn || prefersReducedMotion()) return;
  const rect = btn.getBoundingClientRect ? btn.getBoundingClientRect() : { left: 0, top: 0, width: 48, height: 48 };
  const size = Math.max(rect.width, rect.height, 44);
  const ripple = document.createElement('span');
  ripple.className = 'btn-ripple';
  ripple.setAttribute('aria-hidden', 'true');
  ripple.style.width = `${size}px`;
  ripple.style.height = `${size}px`;
  const x = (typeof clientX === 'number' && rect.width > 0)
    ? clientX - rect.left - size / 2
    : (rect.width - size) / 2;
  const y = (typeof clientY === 'number' && rect.height > 0)
    ? clientY - rect.top - size / 2
    : (rect.height - size) / 2;
  ripple.style.left = `${Math.round(x)}px`;
  ripple.style.top = `${Math.round(y)}px`;
  btn.appendChild(ripple);

  let cleaned = false;
  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    ripple.remove();
  };
  ripple.addEventListener('animationend', cleanup, { once: true });
  setTimeout(cleanup, 560);
}

function spawnParticles(type) {
  if (prefersReducedMotion()) return;
  const symbols = PARTICLE_SETS[type];
  if (!symbols || !screenEl) return;

  const rect = screenEl.getBoundingClientRect
    ? screenEl.getBoundingClientRect()
    : { left: 120, top: 120, width: 280, height: 140 };
  const centerX = rect.left + (rect.width || 280) * 0.5;
  const baseY = rect.top + (rect.height || 140) * 0.45;
  const count = 6;

  for (let i = 0; i < count; i++) {
    const particle = document.createElement('span');
    particle.className = 'fx-particle';
    particle.setAttribute('aria-hidden', 'true');
    particle.textContent = symbols[i % symbols.length];

    const spreadX = (Math.random() - 0.5) * 150;
    const spreadY = -36 - Math.random() * 68;
    const rot = (Math.random() - 0.5) * 48;
    const dur = 680 + Math.round(Math.random() * 260);

    particle.style.left = `${Math.round(centerX + (Math.random() - 0.5) * ((rect.width || 280) * 0.55))}px`;
    particle.style.top = `${Math.round(baseY + (Math.random() - 0.5) * 24)}px`;
    particle.style.setProperty('--dx', `${Math.round(spreadX)}px`);
    particle.style.setProperty('--dy', `${Math.round(spreadY)}px`);
    particle.style.setProperty('--rot', `${Math.round(rot)}deg`);
    particle.style.setProperty('--dur', `${dur}ms`);

    document.body.appendChild(particle);

    let cleaned = false;
    const cleanup = () => {
      if (cleaned) return;
      cleaned = true;
      particle.remove();
    };
    particle.addEventListener('animationend', cleanup, { once: true });
    setTimeout(cleanup, dur + 120);
  }
}

function clearInsult(nextState) {
  insultDisplay.classList.remove('visible', ...MOOD_TEXT_CLASSES);
  const moodState = nextState || (expression && !justEvaluated ? 'calculating' : 'idle');
  setMood(moodState);
}

function showInsult(text, type = 'roast') {
  const moodType = (type === 'error' || type === 'respect') ? type : 'roast';
  insultDisplay.textContent = text;
  insultDisplay.classList.remove(...MOOD_TEXT_CLASSES);
  insultDisplay.classList.add(`mood-text-${moodType}`, 'visible');
  setMood(moodType);

  if (moodType === 'roast' || moodType === 'error') {
    triggerShake();
  }
}

// Dynamically scale display font size via classList so animation classes are never clobbered
function syncDisplayFontSize(text) {
  const len = text.length;
  mainDisplay.classList.remove(...DISPLAY_SIZE_CLASSES);
  if (len > 16) {
    mainDisplay.classList.add('display-size-sm');
  } else if (len > 11) {
    mainDisplay.classList.add('display-size-md');
  } else {
    mainDisplay.classList.add('display-size-lg');
  }
}

function syncActiveOperator() {
  const match = expression.match(/([+\-*/])$/);
  const activeOp = (match && expression !== '-') ? match[1] : null;
  for (const btn of opButtons) {
    btn.classList.toggle('op-active', btn.dataset.key === activeOp);
  }
}

function updateDisplay() {
  const pretty = formatPretty(expression || '0');
  syncDisplayFontSize(pretty);
  mainDisplay.textContent = pretty;
  syncActiveOperator();
}

function clearAll() {
  expression = '';
  justEvaluated = false;
  expressionDisplay.textContent = '';
  clearInsult('idle');
  updateDisplay();
}

function backspace() {
  if (justEvaluated) {
    clearAll();
    return;
  }
  expression = expression.slice(0, -1);
  clearInsult();
  updateDisplay();
}

function toggleSign() {
  if (!expression || expression === '0') return;

  // If it's a single number, invert its sign directly
  if (/^[+-]?\d+(\.\d+)?$/.test(expression)) {
    expression = expression.startsWith('-')
      ? expression.slice(1)
      : '-' + expression.replace(/^\+/, '');
    justEvaluated = false;
    clearInsult();
    updateDisplay();
    triggerValuePop();
    return;
  }

  // Otherwise act as a smart backspace for convenience
  backspace();
}

function inputDigit(digit) {
  if (justEvaluated) {
    expression = digit;
    justEvaluated = false;
    expressionDisplay.textContent = '';
  } else {
    if (expression === '0') {
      expression = digit;
    } else {
      expression += digit;
    }
  }
  clearInsult();
  updateDisplay();
}

function inputDecimal() {
  if (justEvaluated) {
    expression = '0.';
    justEvaluated = false;
    expressionDisplay.textContent = '';
    clearInsult();
    updateDisplay();
    return;
  }

  // Check the last number segment so we don't allow two decimals in one number
  const parts = expression.split(/[+\-*/]/);
  const currentPart = parts[parts.length - 1];
  if (currentPart.includes('.')) return;

  if (expression === '' || /[+\-*/]$/.test(expression)) {
    expression += '0.';
  } else {
    expression += '.';
  }
  clearInsult();
  updateDisplay();
}

function inputOperator(op) {
  if (expression === '' && op === '-') {
    expression = '-';
    clearInsult();
    updateDisplay();
    return;
  }
  if (expression === '' || expression === '-') return;

  justEvaluated = false;

  // Replace trailing operator if user changes mind
  if (/[+\-*/]$/.test(expression)) {
    expression = expression.slice(0, -1) + op;
  } else {
    expression += op;
  }
  clearInsult();
  updateDisplay();
}

function inputPercent() {
  if (!expression || /[+\-*/]$/.test(expression)) return;
  try {
    const val = evaluateRaw(expression);
    if (Number.isFinite(val)) {
      expression = String(parseFloat((val / 100).toPrecision(12)));
      justEvaluated = false;
      clearInsult();
      updateDisplay();
      triggerValuePop();
    }
  } catch {
    // Ignore invalid percent state
  }
}

function evaluateRaw(exprStr) {
  if (/[^0-9+\-*/.]/.test(exprStr)) throw new Error('Invalid');
  const fn = new Function(`"use strict"; return (${exprStr});`);
  const res = fn();
  if (typeof res === 'number' && Number.isFinite(res)) {
    return parseFloat(res.toPrecision(12));
  }
  return res;
}

function analyzeCalculation(rawExpr, result) {
  // 1. Check division by zero
  if (!Number.isFinite(result) || /\/0(\.0+)?(?![0-9])/.test(rawExpr)) {
    return { message: pickRandom(ROASTS.DIV_ZERO), type: 'error' };
  }

  // 2. Single number with no operator
  if (/^[+-]?\d+(\.\d+)?$/.test(rawExpr)) {
    return { message: pickRandom(ROASTS.NO_OPERATOR), type: 'roast' };
  }

  // 3. Binary expression check: A op B
  const match = rawExpr.match(/^([+-]?\d+(?:\.\d+)?)([+\-*/])(\d+(?:\.\d+)?)$/);
  if (match) {
    const a = parseFloat(match[1]);
    const op = match[2];
    const b = parseFloat(match[3]);

    // 1 + 1 or 2 + 2 or 2 * 2
    if ((op === '+' && ((a === 1 && b === 1) || (a === 2 && b === 2))) || (op === '*' && a === 2 && b === 2)) {
      return { message: pickRandom(ROASTS.ONE_OR_TWO), type: 'roast' };
    }

    // Adding or subtracting 0
    if ((op === '+' || op === '-') && (a === 0 || b === 0)) {
      return { message: pickRandom(ROASTS.ADD_SUB_ZERO), type: 'roast' };
    }

    // Multiplying by 0 (or 0 / x)
    if ((op === '*' && (a === 0 || b === 0)) || (op === '/' && a === 0)) {
      return { message: pickRandom(ROASTS.MULT_ZERO), type: 'roast' };
    }

    // Multiplying or dividing by 1
    if ((op === '*' && (a === 1 || b === 1)) || (op === '/' && b === 1)) {
      return { message: pickRandom(ROASTS.MULT_DIV_ONE), type: 'roast' };
    }

    // Dividing a number by itself
    if (op === '/' && a === b && a !== 0) {
      return { message: pickRandom(ROASTS.DIV_SELF), type: 'roast' };
    }

    // Multiplying or dividing by 10, 100, 1000
    if ((op === '*' || op === '/') && ([10, 100, 1000].includes(b) || (op === '*' && [10, 100, 1000].includes(Math.abs(a))))) {
      return { message: pickRandom(ROASTS.BASE_TEN), type: 'roast' };
    }

    // Single-digit addition or subtraction
    if ((op === '+' || op === '-') && Number.isInteger(a) && Number.isInteger(b) && Math.abs(a) < 10 && Math.abs(b) < 10) {
      return { message: pickRandom(ROASTS.SINGLE_ADD_SUB), type: 'roast' };
    }

    // Basic single-digit multiplication tables (or simple exact division)
    if (
      (op === '*' && Number.isInteger(a) && Number.isInteger(b) && Math.abs(a) <= 10 && Math.abs(b) <= 10) ||
      (op === '/' && Number.isInteger(a) && Number.isInteger(b) && Number.isInteger(result) && Math.abs(b) <= 10 && Math.abs(result) <= 10)
    ) {
      return { message: pickRandom(ROASTS.SINGLE_MULT), type: 'roast' };
    }
  }

  // 4. Check if it's genuinely hard math (multi-digit multiplication/division, decimals, or chained ops)
  const opCount = (rawExpr.slice(1).match(/[+\-*/]/g) || []).length;
  const hasDecimals = /\d+\.\d+/.test(rawExpr);
  const hasLargeNums = /\d{3,}/.test(rawExpr);
  const isHardMultDiv = /[*/]/.test(rawExpr) && (/\d{2,}/.test(rawExpr) || hasDecimals);

  if (opCount >= 2 || hasLargeNums || isHardMultDiv) {
    return { message: pickRandom(ROASTS.HARD_MATH), type: 'respect' };
  }

  return null;
}

function calculate() {
  if (!expression) return;

  // Strip trailing operator if user pressed '=' right after an operator
  const cleanExpr = expression.replace(/[+\-*/]+$/, '');
  if (!cleanExpr) return;

  try {
    const result = evaluateRaw(cleanExpr);
    const feedback = analyzeCalculation(cleanExpr, result);

    expressionDisplay.textContent = `${formatPretty(cleanExpr)} =`;

    if (!Number.isFinite(result)) {
      syncDisplayFontSize('Error');
      mainDisplay.textContent = 'Error';
      expression = '';
    } else {
      expression = String(result);
      const prettyResult = formatPretty(expression);
      syncDisplayFontSize(prettyResult);
      mainDisplay.textContent = prettyResult;
    }

    justEvaluated = true;
    syncActiveOperator();
    triggerValuePop();

    if (feedback) {
      showInsult(feedback.message, feedback.type);
      spawnParticles(feedback.type);
    } else {
      clearInsult('idle');
    }
  } catch {
    syncDisplayFontSize('Error');
    mainDisplay.textContent = 'Error';
    expression = '';
    justEvaluated = true;
    syncActiveOperator();
    insultDisplay.classList.remove('visible', ...MOOD_TEXT_CLASSES);
    setMood('error');
    triggerValuePop();
    triggerShake();
    spawnParticles('error');
  }
}

// Tactile Pointer & Keyboard-Activated Button Ripples
if (calcGridEl) {
  calcGridEl.addEventListener('pointerdown', (e) => {
    const btn = e.target.closest('.key-btn');
    if (btn) {
      spawnRipple(btn, e.clientX, e.clientY);
    }
  });

  calcGridEl.addEventListener('click', (e) => {
    if (e.detail === 0) {
      const btn = e.target.closest('.key-btn');
      if (btn) {
        spawnRipple(btn);
      }
    }
  });
}

// Subtle Non-Colliding 3D Pointer Tilt (Fine Pointer + Hover Only, Respects Reduced Motion)
(function initPointerTilt() {
  if (!tiltLayerEl || typeof window.matchMedia !== 'function') return;
  const finePointerQuery = window.matchMedia('(hover: hover) and (pointer: fine)');

  const resetTilt = () => {
    tiltLayerEl.style.setProperty('--tilt-x', '0deg');
    tiltLayerEl.style.setProperty('--tilt-y', '0deg');
  };

  const canTilt = () => finePointerQuery.matches && !prefersReducedMotion();

  document.addEventListener('pointermove', (e) => {
    if (!canTilt() || (calculatorEl && calculatorEl.classList.contains('shake'))) {
      resetTilt();
      return;
    }
    const rect = tiltLayerEl.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const normX = Math.max(-1, Math.min(1, ((e.clientX - rect.left) / rect.width) * 2 - 1));
    const normY = Math.max(-1, Math.min(1, ((e.clientY - rect.top) / rect.height) * 2 - 1));
    const tiltX = (-normY * 3.5).toFixed(2);
    const tiltY = (normX * 4.0).toFixed(2);
    tiltLayerEl.style.setProperty('--tilt-x', `${tiltX}deg`);
    tiltLayerEl.style.setProperty('--tilt-y', `${tiltY}deg`);
  }, { passive: true });

  document.addEventListener('pointerleave', resetTilt);
  document.documentElement.addEventListener('pointerleave', resetTilt);
  window.addEventListener('blur', resetTilt);
  if (reducedMotionQuery && typeof reducedMotionQuery.addEventListener === 'function') {
    reducedMotionQuery.addEventListener('change', () => {
      if (prefersReducedMotion()) resetTilt();
    });
  }
})();

// Full Keyboard Support
window.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;

  const key = e.key;

  // Visual button press feedback
  let selectorKey = key;
  if (key === '=' || key === 'Enter') selectorKey = 'Enter';
  if (key === 'c' || key === 'C' || key === 'Escape') selectorKey = 'Escape';

  const escapedKey = (typeof CSS !== 'undefined' && typeof CSS.escape === 'function')
    ? CSS.escape(selectorKey)
    : selectorKey.replace(/["\\]/g, '\\$&');
  const btn = document.querySelector(`button[data-key="${escapedKey}"]`);
  if (btn) {
    btn.classList.add('pressed');
    setTimeout(() => btn.classList.remove('pressed'), 100);
    spawnRipple(btn);
  }

  if (/^[0-9]$/.test(key)) {
    e.preventDefault();
    inputDigit(key);
  } else if (key === '.') {
    e.preventDefault();
    inputDecimal();
  } else if (['+', '-', '*', '/'].includes(key)) {
    e.preventDefault();
    inputOperator(key);
  } else if (key === '%') {
    e.preventDefault();
    inputPercent();
  } else if (key === 'Enter' || key === '=') {
    e.preventDefault();
    calculate();
  } else if (key === 'Backspace') {
    e.preventDefault();
    backspace();
  } else if (key === 'Escape' || key === 'c' || key === 'C') {
    e.preventDefault();
    clearAll();
  }
});
