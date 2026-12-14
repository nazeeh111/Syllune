import { compare, derivative, normalize, parsePolynomial } from './engine.js';
export const TOPICS = {
  linear: 'Linear equations',
  quadratic: 'Quadratic roots',
  expand: 'Expand & simplify',
  fractions: 'Fraction fluency',
  derivative: 'Polynomial derivatives',
};
export const INSTRUCTIONS = {
  linear: 'Isolate x. Enter a number or write x = …',
  quadratic: 'Give both roots as x = … or x = …',
  expand: 'Write the expanded polynomial with like terms combined.',
  fractions: 'Enter a fraction in lowest terms or an exact decimal.',
  derivative: 'Write the resulting polynomial with like terms combined.',
};

export function topicForStep(before, after, result = compare(before, after)) {
  if (result.status !== 'incorrect') return null;
  if (result.issue === 'derivative') return 'derivative';
  if (result.issue !== 'expression' && result.issue !== 'equation') return null;
  const lines = [before, after].map(line => normalize(line).split(/\swhere\s/i, 1)[0]);
  if (lines[0].includes('=')) {
    const quadratic = lines.some(line => {
      if (/\sor\s/i.test(line)) return true;
      const [left, right] = line.split('=');
      try {
        return parsePolynomial(`(${left})-(${right})`).length === 3;
      } catch {
        return /\^\s*2/.test(line);
      }
    });
    return quadratic ? 'quadratic' : 'linear';
  }
  const pair = lines.join(' ');
  return pair.includes('/') && !pair.includes('x') ? 'fractions' : 'expand';
}

export function makeProblem(topic, seed = Math.floor(Math.random() * 1e9)) {
  const a = 2 + (seed % 7),
    b = 1 + (Math.floor(seed / 7) % 9),
    c = 1 + (Math.floor(seed / 63) % 8);
  let prompt, answer, hints, explanation, base;
  if (topic === 'linear') {
    base = `${a}x + ${b} = ${a * c + b}`;
    prompt = `Solve ${base}`;
    answer = `x=${c}`;
    hints = [
      `Subtract ${b} from both sides.`,
      `You now have ${a}x = ${a * c}. Divide both sides by ${a}.`,
    ];
    explanation = `Subtract ${b}: ${a}x = ${a * c}. Divide by ${a}: x = ${c}. Substitute to confirm ${a} × ${c} + ${b} = ${a * c + b}.`;
  } else if (topic === 'quadratic') {
    base = `x^2 = ${a * a}`;
    prompt = `Find all real solutions: ${base}`;
    answer = `x=-${a} or x=${a}`;
    hints = [
      'Both a positive and a negative number can have the same square.',
      `Keep both roots: x = −${a} or x = ${a}.`,
    ];
    explanation = `${a}² and (−${a})² both equal ${a * a}. The complete real solution set is {−${a}, ${a}}.`;
  } else if (topic === 'expand') {
    base = `(x+${b})(x+${c})`;
    prompt = `Expand ${base}`;
    answer = `x^2+${b + c}x+${b * c}`;
    hints = [
      'Multiply each term in the first parenthesis by each term in the second.',
      `The two x terms combine to ${b + c}x.`,
    ];
    explanation = `x² + ${c}x + ${b}x + ${b * c} = x² + ${b + c}x + ${b * c}.`;
  } else if (topic === 'fractions') {
    base = `1/${a}+1/${a * 2}`;
    prompt = `Simplify ${base}`;
    answer = parsePolynomial(base)[0].str();
    hints = [
      `Use the common denominator ${a * 2}.`,
      `1/${a} = 2/${a * 2}. Add the numerators.`,
    ];
    explanation = `2/${a * 2} + 1/${a * 2} = 3/${a * 2}.` +
      (a % 3 === 0 ? ` Divide top and bottom by 3 to get ${answer}.` : ' This is in lowest terms.');
  } else if (topic === 'derivative') {
    const power = 2 + (Math.floor(seed / 63) % 7);
    const p = `${a}x^${power}+${b}x`;
    base = `d/dx(${p})`;
    prompt = `Differentiate ${p}`;
    answer = derivative(p);
    hints = [
      'Use the power rule: d/dx(kx^n) = knx^(n−1).',
      `The first coefficient becomes ${a * power}; the derivative of ${b}x is ${b}.`,
    ];
    explanation = `Apply the power rule to each term: ${answer}.`;
  } else throw Error('Choose a supported practice topic.');
  return {
    id: `${topic}:${seed}`,
    topic,
    prompt,
    base,
    answer,
    hints,
    explanation,
  };
}
// The notebook checks meaning. These five generators also request a form.
// Check form only *after* exact equivalence so unsupported syntax stays unverified.
function finished(p, input) {
  const value = normalize(input).replace(/\s+/g, '');
  if (p.topic === 'fractions') {
    if (!value.includes('/')) return /^\+?(?:\d+\.?\d*|\.\d+)$/.test(value);
    const terms = value.match(/^\+?(\d+)\/(\d+)$/);
    return !!terms && `${BigInt(terms[1])}/${BigInt(terms[2])}` === p.answer;
  }
  if (p.topic === 'linear' || p.topic === 'quadratic') {
    const sides = value.split(/or/i);
    return sides.length === (p.topic === 'linear' ? 1 : 2) && sides.every((side) => {
      const [a, b] = side.split('=');
      const number = a === 'x' ? b : b === 'x' ? a : '';
      return /^[+-]?(?:\d+\.?\d*|\.\d+)(?:\/[+-]?\d+)?$/.test(number);
    });
  }
  // Exact equivalence already holds. Require one positive integer monomial
  // per power, independent of order and an explicit coefficient of one.
  const powers = new Set();
  return value.replace(/^\+/, '').split('+').every(term => {
    const match = term.match(/^(?:(\d+)\*?)?x(?:\^([1-8]))?$/);
    if (!match && !/^\d+$/.test(term)) return false;
    const coefficient = match ? match[1] ?? '1' : term;
    const power = match ? match[2] ?? '1' : '0';
    if (!BigInt(coefficient) || powers.has(power)) return false;
    powers.add(power);
    return true;
  });
}

export function gradeAnswer(p, input) {
  let s = input.trim();
  if (s.length > 600)
    return {
      status: 'unverified',
      detail: 'Keep your answer under 600 characters.',
    };
  if (['linear', 'quadratic'].includes(p.topic) && !s.includes('='))
    s = `x=${s}`;
  const result = compare(p.answer, s, { showEvidence: false });
  if (result.status !== 'correct' || finished(p, s)) return result;
  return {
    status: 'unfinished',
    detail: INSTRUCTIONS[p.topic] + ' This step stays out of your history.',
  };
}
export function scheduleReview(level, correct, now = Date.now()) {
  const next = correct ? Math.min(5, level + 1) : 0;
  const days = [1, 1, 3, 7, 14, 30][next];
  return { level: next, due: now + days * 86400000 };
}
