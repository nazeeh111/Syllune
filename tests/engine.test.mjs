import test from 'node:test';
import assert from 'node:assert/strict';
import { compare, checkWork, derivative } from '../web/engine.js';
test('linear equation transformations preserve solutions', () => {
  assert.equal(compare('2x + 6 = 14', '2x = 8').status, 'correct');
  assert.equal(compare('2x = 8', 'x = 4').status, 'correct');
  assert.equal(compare('2x = 8', 'x = 8').status, 'incorrect');
});
test('first wrong step is localized', () => {
  const r = checkWork('2x+6=14\n2x=20\nx=10');
  assert.equal(r.firstIssue, 1);
  assert.equal(r.steps[1].status, 'incorrect');
  assert.equal(r.steps[2].status, 'blocked');
});
test('quadratic roots cannot be silently lost', () => {
  assert.equal(compare('x^2=4', 'x=2').status, 'incorrect');
  assert.equal(compare('x^2=4', 'x=-2 or x=2').status, 'correct');
  assert.equal(compare('(x-2)^2=0', 'x=2').status, 'correct');
  assert.equal(compare('x^2+1=0', 'x^2+4=0').status, 'correct');
});
test('identities and contradictions are distinguished', () => {
  assert.equal(compare('x=x', '0=0').status, 'correct');
  assert.equal(compare('x=x', 'x=0').status, 'incorrect');
  assert.equal(compare('0=1', 'x^2+1=0').status, 'correct');
});
test('exact decimals, fractions, expansion and precedence', () => {
  for (const [a, b] of [
    ['0.1+0.2', '0.3'],
    ['1/3+1/6', '1/2'],
    ['(x+2)^2', 'x^2+4x+4'],
    ['-x^2', '-(x^2)'],
    ['2(x+1)', '2x+2'],
  ])
    assert.equal(compare(a, b).status, 'correct');
  assert.equal(compare('(x+2)^2', 'x^2+4').status, 'incorrect');
});
test('unsupported domain-changing operations are unverified', () => {
  for (const a of ['1/(x^3-1)', 'sqrt(x)', 'sin(x)', 'x^-1', 'y+1', 'x^9'])
    assert.equal(compare(a, '1').status, 'unverified');
  assert.equal(compare('x^3=1', 'x=1').status, 'unverified');
});
test('polynomial derivative and derivative transition', () => {
  assert.equal(derivative('3x^3 - x + 4'), '9x^2 - 1');
  assert.equal(compare('d/dx(3x^3-x+4)', '9x^2-1').status, 'correct');
  assert.equal(compare('d/dx(x^2)', 'x').status, 'incorrect');
});
test('malformed, oversized and dangerous input stays unverified', () => {
  for (const s of [
    '1/0',
    '2..3',
    'x=2=3',
    'globalThis.alert(1)',
    '('.repeat(100) + 'x' + ')'.repeat(100),
    '9'.repeat(5000),
  ])
    assert.equal(compare(s, '0').status, 'unverified');
  assert.equal(checkWork('x=2').steps[0].status, 'start');
});
test('equation/ expression mismatch cannot pass', () =>
  assert.equal(compare('x=2', '2').status, 'unverified'));
test('every alternative is validated even after an identity', () => {
  assert.equal(compare('0=0 or sin(x)=1', '0=0').status, 'unverified');
  assert.equal(compare('0=0 or x==2', '0=0').status, 'unverified');
});

test('rational expression equivalence preserves exact exclusions', () => {
  const original = '(x^2-1)/(x-1)';
  assert.equal(compare(original, 'x+1').status, 'incorrect');
  assert.match(compare(original, 'x+1').detail, /domain changed/);
  assert.equal(compare(original, 'x+1 where x != 1').status, 'correct');
  assert.equal(compare('1/x + 1/(x+1)', '(2x+1)/(x(x+1))').status, 'correct');
  assert.equal(compare('(x^2-2)/(x^2-2)', '(2x^2-4)/(2x^2-4)').status, 'correct');
  const irrational = compare('(x^2-2)/(x^2-2)', '1');
  assert.equal(irrational.status, 'incorrect');
  assert.match(irrational.detail, /original divisor/);
  assert.equal(compare('1/(x^2+1) * (x^2+1)', '1').status, 'correct');
  assert.equal(compare('1/(2x-1) * (2x-1)', '1 where x != .5').status, 'correct');
});
test('zero powers, zero products, and nested reciprocals retain undefined points', () => {
  for (const [before, after] of [
    ['(1/x)^0', '1'],
    ['0 * (1/x)', '0'],
    ['1/(1/x)', 'x'],
    ['1/(1/(x-1))', 'x-1'],
  ]) assert.equal(compare(before, after).status, 'incorrect');
  assert.equal(compare('1/(1/(x-1))', 'x-1 where x != 1').status, 'correct');
  assert.equal(compare('1/(x/x-1)', '0').status, 'unverified');
});
test('rational equations compare real solutions and reject extraneous roots', () => {
  assert.equal(compare('2/(x-1) = 4', 'x = 3/2').status, 'correct');
  assert.equal(compare('(x^2-1)/(x-1) = 0', 'x^2-1 = 0').status, 'incorrect');
  assert.equal(compare('(x^2-1)/(x-1) = 0', 'x^2-1 = 0 where x != 1').status, 'correct');
  assert.equal(compare('(x^2-2)/(x^2-2) = 0', '0 = 1').status, 'correct');
  assert.equal(compare('x/x = 1 or x = 0', '0 = 0').status, 'correct');
  assert.equal(compare('x/x = 1 or (x-1)/(x-1) = 1', '0 = 0').status, 'correct');
  assert.equal(compare('x/x = 1', '0 = 0').status, 'incorrect');
  assert.equal(compare('x/x = 1 or x = 0 where x ≠ 0', '0 = 0 where x != 0').status, 'correct');
});
test('bounded input fails conservatively and blocks later verdicts', () => {
  for (const line of [
    '1/(x^3-1)', 'd/dx(1/x)', '1 where x != 1/0', '1 where x != x',
    '1 where x != 0,', 'x^3=1 where x != 0', 'x^8 / (x-1) + x^8',
  ]) assert.equal(compare(line, '0').status, 'unverified');
  const checked = checkWork('(x^2-1)/(x-1)\nx+1\nx+1 where x != 1');
  assert.equal(checked.firstIssue, 1);
  assert.deepEqual(checked.steps.map((step) => step.status), ['start', 'incorrect', 'blocked']);
});

test('raw line bounds reject excess whitespace before splitting alternatives or restrictions', () => {
  const padded = ' '.repeat(30_000);
  for (const line of ['1' + padded + '+2', 'x=1' + padded + 'or x=2']) {
    const result = compare(line, '1');
    assert.equal(result.status, 'unverified');
    assert.match(result.detail, /line exceeds/);
  }
  assert.equal(compare('x=1  OR  x=2', 'x^2-3x+2 = 0').status, 'correct');
  assert.equal(compare('x/x', '1  WHERE  x != 0').status, 'correct');
});

test('error messages show exact rational witnesses without guessing irrational roots', () => {
  const { detail } = compare('2x+6=14', '2x=20');
  assert.match(detail, /Lost x = 4/);
  assert.match(detail, /Added x = 10/);
  assert.match(compare('x^2=4', 'x=2').detail, /Lost x = -2/);
  assert.match(compare('x^2=2', 'x=2').detail, /solution set changed/);
  assert.doesNotMatch(compare('x^2=2', 'x=2').detail, /quadratic:/);
});

test('failed expression steps carry exact substitution evidence outside excluded points', () => {
  const first = compare('(x+2)(x+3)', 'x²+6x+6');
  assert.deepEqual(first.witness, {kind: 'value', x: '1', before: '12', after: '13'});
  const delayed = compare('1/x', 'x where x != 0');
  assert.deepEqual(delayed.witness, {kind: 'value', x: '2', before: '1/2', after: '2'});
  const derivative = compare('d/dx(3x^2)', '3x');
  assert.deepEqual(derivative.witness, {kind: 'value', x: '1', before: '6', after: '3'});
  const work = checkWork('1/x\n\nx where x != 0\n0');
  assert.equal(work.steps[2].status, 'blocked');
  assert.deepEqual(work.steps[1].witness, delayed.witness);
  assert.equal(work.steps[2].witness, undefined);
  assert.equal(compare('x+1', '1+x').witness, undefined);
  assert.equal(compare('1/x', 'x where x != 0', {showEvidence:false}).witness, undefined);
});

test('domain counterexamples distinguish cancellation, restrictions and irrational holes', () => {
  assert.deepEqual(compare('(x²-1)/(x-1)', 'x+1').witness,
    {kind: 'domain', x: '1', before: 'Excluded', after: 'Allowed'});
  assert.deepEqual(compare('x+1', 'x+1 where x != 1/3').witness,
    {kind: 'domain', x: '1/3', before: 'Allowed', after: 'Excluded'});
  const irrational = compare('(x^2-2)/(x^2-2)', '1');
  assert.equal(irrational.status, 'incorrect');
  assert.equal(irrational.witness, undefined);
  assert.doesNotMatch(irrational.detail, /quadratic:/);
  const exact = compare('(x²-1)/(x-1)', 'x+1 where x != 1');
  assert.equal(exact.status, 'correct');
  assert.equal(exact.witness, undefined);
});

test('display overflow never weakens a symbolic disagreement', () => {
  const restrict = ' where x != 0, 1, -1';
  const huge = `(${'9'.repeat(20)}x)^8`;
  const result = compare(huge + restrict, '0' + restrict);
  assert.equal(result.status, 'incorrect');
  assert.equal(result.witness, undefined);
});

test('a suggested restriction is checked against the whole proposed line', () => {
  const original = '(x²-9)/(x-3)';
  assert.match(compare(original, 'x+3').hint, /where x != 3/);
  assert.doesNotMatch(compare(original, 'x+4').hint, /Add/);
  assert.doesNotMatch(compare('x+3', original).hint, /Add/);
  assert.match(compare(original + ' where x != 0', 'x+3 where x != 0').hint, /, 3/);
  assert.doesNotMatch(compare(original + ' where x != 0', 'x+3').hint, /Add/);
  assert.doesNotMatch(compare(original, 'x+3', {showEvidence:false}).hint, /Add/);
});

test('integer arithmetic independently checks every displayed substitution on shifted quadratics', () => {
  for (let a = -4; a <= 4; a++) {
    for (let b = -4; b <= 4; b++) {
      const source = `(x+(${a}))(x+(${b}))`;
      const changed = `x^2+(${a+b+1})x+(${a*b})`;
      const result = compare(source, changed);
      assert.equal(result.status, 'incorrect');
      const {x, before, after} = result.witness;
      const n = Number(x);
      assert.equal(before, String((n+a)*(n+b)));
      assert.equal(after, String(n*n+(a+b+1)*n+a*b));
      assert.notEqual(before, after);
    }
  }
});
