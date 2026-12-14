import test from 'node:test';
import assert from 'node:assert/strict';
import { freshState, validateBackup, mergeBackup, loadState } from '../web/storage.js';
import { makeProblem, gradeAnswer, scheduleReview, topicForStep } from '../web/practice.js';
test('new workspace has no invented activity', () => {
  const s = freshState();
  assert.equal(s.attempts.length, 0);
  assert.equal(s.notebooks[0].pages.length, 1);
});
test('only an absent workspace bypasses backup validation', () => {
  let writes = 0;
  const storage = (raw) => ({
    getItem: () => raw,
    setItem: () => writes++,
  });
  assert.equal(loadState(storage(null)).notebooks.length, 1);
  for (const raw of ['', ' ', '{"broken":true}'])
    assert.throws(() => loadState(storage(raw)), raw || 'empty stored value');
  const valid = freshState();
  assert.deepEqual(loadState(storage(JSON.stringify(valid))), valid);
  assert.equal(writes, 0);
});
test('backup round-trip and merge retain both workspaces', () => {
  const a = freshState(),
    b = freshState();
  b.notebooks[0].pages[0].transcript = 'x=5';
  const r = mergeBackup(a, validateBackup(JSON.stringify(b)));
  assert.equal(r.notebooks.length, 2);
  assert.equal(r.notebooks[1].pages[0].transcript, 'x=5');
  assert.equal(a.notebooks.length, 1);
});
test('backup rejects malformed and hostile structures', () => {
  for (const s of [
    '{}',
    'null',
    '{"version":99}',
    JSON.stringify({
      ...freshState(),
      notebooks: [
        {
          id: 'a',
          title: 'a',
          pages: [{ id: 'x', strokes: [{ points: [{ x: Infinity }] }] }],
        },
      ],
    }),
  ])
    assert.throws(() => validateBackup(s));
  const s = freshState();
  s.notebooks.push(structuredClone(s.notebooks[0]));
  assert.throws(() => validateBackup(JSON.stringify(s)));
});
test('practice generators produce checkable correct and incorrect answers', () => {
  for (const topic of [
    'linear',
    'quadratic',
    'expand',
    'fractions',
    'derivative',
  ])
    for (let n = 0; n < 504; n++) {
      const p = makeProblem(topic, n);
      assert.equal(gradeAnswer(p, p.answer).status, 'correct', p.prompt);
      assert.equal(gradeAnswer(p, p.base).status, 'unfinished', p.prompt);
      assert.equal(gradeAnswer(p, '123456').status, 'incorrect', p.prompt);
    }
});
test('scheduling moves successful reviews later, failed reviews sooner', () => {
  const now = 100000;
  assert.equal(scheduleReview(0, false, now).due, now + 86400000);
  assert.equal(scheduleReview(1, true, now).due, now + 3 * 86400000);
});
test('stale snapshot cannot replace newer saved bytes', async () => {
  const { saveState } = await import('../web/storage.js');
  let raw = null;
  const storage = { getItem: () => raw, setItem: (key, v) => (raw = v) };
  const a = freshState(),
    b = structuredClone(a);
  saveState(storage, a, null);
  const old = raw;
  a.notebooks[0].pages[0].transcript = 'x=123';
  saveState(storage, a, old);
  assert.throws(() => saveState(storage, b, old), /another tab/i);
  assert.equal(JSON.parse(raw).notebooks[0].pages[0].transcript, 'x=123');
});
test('local tutor conversations survive backup validation', () => {
  const s = freshState();
  s.notebooks[0].pages[0].tutor = [
    { role: 'user', content: 'Why?', at: Date.now() },
    { role: 'assistant', content: 'Review the chain rule.', at: Date.now() },
  ];
  assert.equal(
    validateBackup(JSON.stringify(s)).notebooks[0].pages[0].tutor.length,
    2,
  );
  s.notebooks[0].pages[0].tutor[0].role = 'system';
  assert.throws(() => validateBackup(JSON.stringify(s)), /conversation/);
});
test('pending tutor questions are bounded and portable in backups', () => {
  const s = freshState();
  s.notebooks[0].pages[0].tutorDraft = 'Explain the chain rule.';
  assert.equal(
    validateBackup(JSON.stringify(s)).notebooks[0].pages[0].tutorDraft,
    'Explain the chain rule.',
  );
  s.notebooks[0].pages[0].tutorDraft = 'x'.repeat(2001);
  assert.throws(() => validateBackup(JSON.stringify(s)), /draft/);
});

test('NotebookSession preserves last saved generation on failed write and refuses foreign edits', async () => {
  const { NotebookSession, STORAGE_KEY } = await import('../web/storage.js');
  let raw = null, fail = false;
  const storage = { getItem: () => raw, setItem: (_, value) => { if (fail) throw Error('quota'); raw = value; } };
  const session = new NotebookSession(storage), state = session.open();
  state.notebooks[0].pages[0].transcript = 'x + 1 = 2';
  session.save(state);
  const last = raw;
  state.notebooks[0].pages[0].transcript = 'x = 1';
  fail = true;
  assert.throws(() => session.save(state), /quota/);
  assert.equal(raw, last);
  fail = false; session.save(state);
  assert.equal(new NotebookSession(storage).open().notebooks[0].pages[0].transcript, 'x = 1');
  const external = raw.replace('x = 1', 'x = 9'); raw = external;
  assert.throws(() => session.save(state), /Another tab/);
  assert.equal(raw, external);
  assert.equal(STORAGE_KEY, 'syllune.workspace.v1');
});

test('completion respects task form without requiring the answer key spelling', () => {
  const mark = (topic, s) => gradeAnswer(makeProblem(topic, 1), s).status;
  assert.equal(mark('quadratic', 'X=3 or X=−3'), 'correct');
  assert.equal(mark('quadratic', 'x² = 9'), 'unfinished');
  assert.equal(mark('quadratic', 'x=3'), 'incorrect');
  assert.equal(mark('linear', '1'), 'correct');
  assert.equal(mark('linear', '1 = x'), 'correct');
  assert.equal(mark('linear', 'x=x or x=1'), 'incorrect');
  assert.equal(mark('linear', '2x=2'), 'unfinished');
  assert.equal(mark('fractions', '3 / 6'), 'unfinished');
  assert.equal(mark('fractions', '0.5'), 'correct');
  assert.equal(mark('fractions', '1 ÷ 2'), 'correct');
  assert.equal(mark('expand', '1 + 2 * X + X²'), 'correct');
  assert.equal(mark('expand', '1 + x + x + x²'), 'unfinished');
  assert.equal(mark('expand', '(x + 1)^2'), 'unfinished');
  assert.equal(mark('derivative', '1 + 6x'), 'correct');
  assert.equal(mark('derivative', '6x + 2'), 'incorrect');
  assert.equal(mark('derivative', 'sin(x)'), 'unverified');
  assert.equal(mark('fractions', '1'.repeat(601)), 'unverified');
});
test('practice follows the problem in the failed transition', () => {
  assert.equal(topicForStep('d/dx(x^2)', 'x'), 'derivative');
  assert.equal(topicForStep('x²=4', 'x=2'), 'quadratic');
  assert.equal(topicForStep('(x+2)(x-1)=0', 'x=1'), 'quadratic');
  assert.equal(topicForStep('x*x=9', 'x=3'), 'quadratic');
  assert.equal(topicForStep('1/3 + 1/6', '2/9'), 'fractions');
  assert.equal(topicForStep('(x+1)^2', 'x^2+1'), 'expand');
  assert.equal(topicForStep('3x=6', 'x=3'), 'linear');
});

test('form checks allow explicit coefficients but no duplicate powers or leaked worked answers', () => {
  const expanded = makeProblem('expand', 0);
  for (const s of ['1*x^2+2*x+1', '01+X²+2X', '2*x^1 + 1 + 1x^2']) {
    assert.equal(gradeAnswer(expanded, s).status, 'correct', s);
  }
  for (const s of ['x²+x+x+1', 'x*x+2*x+1', 'x² + 2x + 1 + 0']) {
    assert.equal(gradeAnswer(expanded, s).status, 'unfinished', s);
  }
  const wrong = gradeAnswer(expanded, 'x²+2x+2');
  assert.equal(wrong.status, 'incorrect');
  assert.equal(wrong.witness, undefined);
  const fraction = makeProblem('fractions', 1);
  assert.equal(gradeAnswer(fraction, '01/02').status, 'correct');
  assert.equal(gradeAnswer(fraction, '03/06').status, 'unfinished');
  assert.doesNotMatch(gradeAnswer(makeProblem('quadratic', 0), 'x=2').detail, /Lost x|Added x/);
});
