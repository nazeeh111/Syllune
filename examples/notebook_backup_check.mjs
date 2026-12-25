#!/usr/bin/env node
// SPDX-License-Identifier: MIT
/**
 * Recheck the transcripts in an exported Syllune notebook backup offline.
 *
 * Syllune exports notebooks as versioned JSON backups containing each page's
 * ink strokes and reviewed transcript. This script reads a backup and runs
 * Syllune's own checker (web/engine.js) on every page transcript without
 * opening the studio, reporting the first line on each page that is incorrect
 * or outside the checker's scope.
 *
 * With no argument, it checks the bundled worked notebook and replays the
 * recorded readings in docs/presentation/journey.json: the original sign-error
 * transcript, the raw Apple Vision reading, the reviewed reading, and the
 * corrected transcript. Because the raw Vision reading produced a Cyrillic
 * capital letter in place of Latin x, the checker marks that line unverified
 * rather than guessing.
 *
 * Run from the repository root with Node.js 22 or newer:
 *
 *     node examples/notebook_backup_check.mjs
 *     node examples/notebook_backup_check.mjs path/to/backup.json
 *
 * The checker compares each line against the previous line; line 1 is treated
 * as the starting point and is not verified as a problem statement.
 */

import { readFileSync } from 'node:fs';
import { dirname, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { checkWork } from '../web/engine.js';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const BUNDLED_BACKUP = resolve(ROOT, 'docs/presentation/worked-notebook.json');
const JOURNEY = resolve(ROOT, 'docs/presentation/journey.json');

function loadJson(path) {
  try {
    return JSON.parse(readFileSync(path, 'utf8'));
  } catch (error) {
    console.error(`Cannot read ${path}: ${error.message}`);
    process.exit(2);
  }
}

function showPath(path) {
  const rel = relative(ROOT, path);
  return rel.startsWith('..') ? path : rel;
}

// Spell out non-ASCII code points (such as Cyrillic look-alikes) so they stay visible in a terminal.
function visible(text) {
  return text.replace(/[^\x20-\x7e]/g, (ch) =>
    '[U+' + ch.codePointAt(0).toString(16).toUpperCase().padStart(4, '0') + ']',
  );
}

function summarize(label, transcript) {
  const result = checkWork(transcript);
  console.log(label);
  if (result.error) {
    console.log(`  not checked: ${result.error}`);
    return;
  }
  const steps = result.steps;
  const count = (status) => steps.filter((s) => s.status === status).length;
  steps.forEach((step, i) => {
    const number = String(i + 1).padStart(2, '0');
    console.log(`  ${number}  ${step.status.padEnd(10)}  ${visible(step.line)}`);
  });
  console.log(
    `  ${count('correct')} verified, ${count('incorrect')} incorrect, ` +
      `${count('unverified')} unverified, ${count('blocked')} waiting on an earlier line`,
  );
  if (result.firstIssue === null) {
    console.log('  first line to review: none');
    return;
  }
  const step = steps[result.firstIssue];
  const where = result.firstIssue === 0 ? 'starting line' : `line ${result.firstIssue + 1}`;
  console.log(`  first line to review: ${where}, ${step.status}. ${step.detail}`);
}

const backupPath = process.argv[2] ? resolve(process.argv[2]) : BUNDLED_BACKUP;
const backup = loadJson(backupPath);
if (backup.version !== 1 || !Array.isArray(backup.notebooks)) {
  console.error(`${showPath(backupPath)} is not a version 1 Syllune backup.`);
  process.exit(2);
}

const pages = backup.notebooks.flatMap((notebook) =>
  notebook.pages.map((page) => ({ notebook: notebook.title, page })),
);
const withTranscript = pages.filter(({ page }) => page.transcript.trim());
console.log(
  `backup: ${showPath(backupPath)} (version ${backup.version}), ` +
    `${backup.notebooks.length} ${backup.notebooks.length === 1 ? 'notebook' : 'notebooks'}, ` +
    `${pages.length} ${pages.length === 1 ? 'page' : 'pages'}, ` +
    `${withTranscript.length} with a transcript`,
);
for (const { notebook, page } of withTranscript) {
  console.log();
  summarize(`${notebook} / ${page.title} (${page.strokes.length} strokes)`, page.transcript);
}

if (backupPath === BUNDLED_BACKUP) {
  const journey = loadJson(JOURNEY);
  const readings = [
    ['original transcript, before correction', journey.initialTranscript],
    [
      'raw Apple Vision reading',
      journey.actualNativeRecognition.lines.map((line) => line.text).join('\n'),
    ],
    ['reviewed reading, adopted', journey.reviewedRecognitionTranscript],
    ['corrected transcript', journey.correctedTranscript],
  ];
  console.log();
  console.log(`recorded readings from ${showPath(JOURNEY)}:`);
  for (const [label, transcript] of readings) {
    console.log();
    summarize(label, transcript);
  }
}
