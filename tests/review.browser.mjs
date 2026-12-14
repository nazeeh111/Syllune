// Fresh synthetic workspaces only. No OCR or local model is required.
import assert from 'node:assert/strict';
import { mkdir, readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { chromium } from 'playwright';
import { createAppServer } from '../server.mjs';
import { STORAGE_KEY } from '../web/storage.js';

const axe = createRequire(import.meta.url)('axe-core');
const server = createAppServer();
await new Promise((ready, fail) => {
  server.once('error', fail);
  server.listen(0, '127.0.0.1', ready);
});
const url = `http://127.0.0.1:${server.address().port}/`;
await mkdir('work/screens', {recursive:true});

async function review(page, width, label) {
  await page.screenshot({path: `work/screens/${width}-${label}.png`, fullPage:true});
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
  const violations = await page.evaluate(async () => {
    const audit = await window.axe.run({runOnly: {
      type:'tag', values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa'],
    }});
    return audit.violations.map(v => [v.id, v.nodes.map(n => n.target)]);
  });
  assert.deepEqual(violations, []);
}

async function inspect(browser, width) {
  const context = await browser.newContext({viewport:{width, height:920}, reducedMotion:'reduce'});
  const p = await context.newPage();
  const errors = [];
  p.on('pageerror', e => errors.push(e.message));
  const response = await p.goto(url);
  assert.equal(response.status(), 200);
  assert.equal(await response.text(), await readFile(new URL('../web/index.html', import.meta.url), 'utf8'));
  await p.evaluate(axe.source);
  const paper = p.locator('#paper-viewport');
  await paper.scrollIntoViewIfNeeded();
  const bounds = await paper.boundingBox();
  await p.mouse.move(bounds.x + 36, bounds.y + 38);
  await p.mouse.down();
  await p.mouse.move(bounds.x + 84, bounds.y + 65, {steps:8});
  await p.mouse.up();
  assert.equal(await p.locator('#stroke-count').innerText(), '1 stroke');
  await p.locator('#undo').press('Enter');
  assert.equal(await p.locator('#stroke-count').innerText(), '0 strokes');
  await p.locator('#redo').press('Enter');
  assert.equal(await p.locator('#stroke-count').innerText(), '1 stroke');

  const transcript = p.locator('#transcript');
  if (!await transcript.isVisible()) await p.locator('#transcript-editor > summary').press('Enter');
  const inkButton = await p.locator('#recognize').boundingBox();
  assert.ok(inkButton.width >= 44 && inkButton.height >= 44, JSON.stringify(inkButton));
  await transcript.fill('2x=4\nx=2');
  await p.waitForFunction(() => document.getElementById('check-announcement')
    .textContent.includes('1 verified transition'));
  assert.equal(await p.evaluate(() => document.activeElement.id), 'transcript');
  for (const [source, expected] of [
    ['(x^2-1)/(x-1) = 0\nx^2-1=0', /Added x = 1\..*divisor/],
    ['(x^2-1)/(x^2-1)\n1', /domain changed/],
    ['(x^2-2)/(x^2-2)\n1', /rational values/],
  ]) {
    await transcript.fill(source);
    await transcript.press('Control+Enter');
    await p.locator('.review-title:focus').waitFor();
    assert.match(await p.locator('.step-result.incorrect').textContent(), expected);
    assert.equal(await p.getByRole('button', {name:/Practice this idea/}).count(), 0);
  }

  await transcript.fill('(x+2)(x+3)\n\nx²+6x+6\n0');
  await transcript.press('Control+Enter');
  await p.locator('.review-title:focus').waitFor();
  const example = p.locator('.step-witness');
  assert.equal(await example.locator('caption').textContent(), 'Values at x = 1');
  assert.deepEqual(await example.locator('td').allTextContents(), ['12','13']);
  await review(p, width, 'witness');
  await p.locator('.edit-step').press('Enter');
  assert.equal(await transcript.evaluate(t => t.value.slice(t.selectionStart, t.selectionEnd)), 'x²+6x+6');

  await p.getByRole('button', {name:/Practice this idea/}).press('Enter');
  await p.locator('#problem-prompt:focus').waitFor();
  const prompt = await p.locator('#problem-prompt').innerText();
  const match = prompt.match(/^Expand \(x\+(\d+)\)\(x\+(\d+)\)$/);
  assert.ok(match, prompt);
  const input = p.locator('#practice-answer');
  const saved = () => p.evaluate(key => JSON.parse(localStorage.getItem(key)), STORAGE_KEY);
  await input.fill(prompt.slice('Expand '.length));
  await input.press('Enter');
  await p.locator('.step-result.unfinished').waitFor();
  assert.equal((await saved()).attempts.length, 0);
  assert.deepEqual((await saved()).reviews, {});
  await review(p, width, 'practice');

  await input.fill('0');
  await input.press('Enter');
  assert.equal((await saved()).attempts.length, 1);
  assert.equal(await p.locator('#grade').isEnabled(), false);
  await input.press('Enter');
  assert.equal((await saved()).attempts.length, 1);
  const a = Number(match[1]), b = Number(match[2]);
  await input.fill(`${a*b} + ${a+b}x + x²`);
  await input.press('Enter');
  assert.equal(await p.locator('#problem-prompt').innerText(), prompt);
  assert.match(await p.locator('#practice-feedback').innerText(), /That clicks/);
  assert.equal(await p.evaluate(() => document.activeElement.id), 'next-problem');
  await p.locator('#next-problem:focus').waitFor();
  assert.equal(await input.evaluate(field => field.readOnly), true);
  assert.deepEqual((await saved()).attempts.map(a => a.correct), [false,true]);
  await p.reload();
  assert.equal(await p.locator('#stroke-count').innerText(), '1 stroke');
  assert.equal(await transcript.inputValue(), '(x+2)(x+3)\n\nx²+6x+6\n0');
  assert.deepEqual((await saved()).attempts.map(a => a.correct), [false,true]);
  assert.deepEqual(errors, []);
  await context.close();
  console.log(`Verified ${width}px counterexample, focus, scoring and reload`);
}

let browser;
try {
  browser = await chromium.launch();
  for (const width of [320,390,768,1440]) await inspect(browser, width);
} finally {
  await browser?.close();
  server.close();
}
