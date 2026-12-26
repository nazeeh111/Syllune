# Syllune

Write by hand, check supported math steps, and practice the step that needs another look. Syllune keeps your notebook, editable transcript and exact-check feedback together.

[Open the hosted studio](https://nazeeh111.github.io/Syllune/) · [Run current source](#start-in-seconds) · [Checking guide](docs/CHECKING.md) · [Privacy and recovery](docs/PRIVACY.md)

<picture>
  <source media="(max-width: 600px)" srcset="docs/presentation/journey-mobile.png">
  <img src="docs/presentation/journey.png" alt="A real Syllune notebook journey: the original sign-error ink stays unchanged; local recognition needs explicit review; the exact checker flags 2x=20, then verifies the edited transcript 2x=8 and x=4. A targeted practice attempt and all 26 ink strokes survive an editable backup reopened in a fresh browser context." width="100%">
</picture>

**The ink is yours; the verdict belongs to the transcript.** In this actual built-in example, Apple Vision returned a Cyrillic Х in two lines despite reporting confidence 1. We reviewed it into Latin x, checked the first changed solution set, corrected the transcript, practiced the idea and reopened the saved notebook. Editing text left the original ink untouched. [Repeat the worked example, inspect the exact reading, or open its synthetic notebook backup](docs/presentation/README.md).

The retained journey and studio captures record their original source versions and hashes. They do not depict the later tutor cancellation integration; its fixture checks are recorded separately in the verification notes.

Current source: **1.0.3-dev.1**. The [full current notebook captures](docs/assets/current-capture.json) remain available; the new [execution record](docs/presentation/journey.json) separates recognition, supported symbolic checks and actual saved artifacts.

The hosted studio and current source checkout have this notebook interface. The [v1.0.0 download](https://github.com/nazeeh111/Syllune/releases/tag/v1.0.0) has the earlier appearance shown in the recorded workflow below.

## Start in seconds

The [hosted studio](https://nazeeh111.github.io/Syllune/) works immediately with ink, typed checks and practice. An account is unnecessary. Install it using your browser’s app/install option when supported.

For the local companion, install **Node.js 22 or newer**, then:

```sh
git clone https://github.com/nazeeh111/Syllune.git
cd Syllune
npm start
```

Open **http://127.0.0.1:4319**. No `npm install` is needed to run the app.

Mac recognition additionally needs macOS with Apple Vision and Xcode Command Line Tools (`xcode-select --install`). Click **Read ink**, review and edit the suggested transcript, choose **Use reviewed transcript**, then **Check my steps**. Changing the page, ink or typed transcript cancels an obsolete reading. The first recognition request compiles the small native helper locally. Windows and Linux support the complete ink/typed-check/practice workflow; native recognition is unavailable there. The hosted app does not connect to your localhost companion.

### Recheck a notebook backup from the terminal

Exported backups can be checked without opening the studio. With Node.js 22 or newer, from the repository root:

```sh
node examples/notebook_backup_check.mjs
```

With no argument, the script runs Syllune's own checker on the bundled worked notebook and replays the recorded readings from the journey above, including the raw Apple Vision reading that used a Cyrillic letter in place of Latin x. To check your own export, pass its path:

```sh
node examples/notebook_backup_check.mjs path/to/backup.json
```

## A studio that stays out of your way

- **Ink that belongs to you.** Pressure-aware pen, eraser, selection and movement, undo/redo, paper styles, images and page zoom. Organize notebooks and rename pages.
- **Checks you can inspect.** Exact arithmetic compares supported steps and puts the first incorrect or unverified transition at the top of the margin. **Edit step** selects its source line, and **Show checked working** opens the earlier checks. Later, unresolved steps stay in your transcript.
- **Practice with a purpose.** Five topic families, progressive hints, worked solutions, real attempt history and spaced review dates. Mistakes lead directly to a relevant topic.
- **On-device recognition.** The optional Mac companion uses Apple Vision. Review its editable transcript before checking. No model key, paid API or cloud upload.
- **A durable workspace.** Local autosave, a single saving tab, validated backups, non-destructive imports, PNG export and browser Print / PDF. Paused tabs keep edits in memory and keep their saving warning visible. Corrupt storage pauses saving and preserves original bytes.
- **Quiet by design.** After a writing pause, the Mac companion reads ink and marks possible issues without replacing your transcript. Review the reading before adopting it. Typed checks, focus timer, themes, keyboard controls and offline use remain available.
- **Help with the why.** An optional local tutor uses an installed Ollama text model for broader math explanations and follow-up practice. Its replies are labeled unverified guidance and saved with your page.

<details>
<summary>Recorded v1.0.0 workflow and identity artwork</summary>

<p align="center"><img src="docs/assets/demo.gif" alt="Recorded Syllune 1.0.0 workflow: catch a sign error, correct the steps, practice with hints and inspect real progress." width="100%"></p>

<p align="center"><img src="docs/assets/banner.svg" alt="Syllune. Work the problem. Check the working. Your private mathematics notebook." width="100%"></p>

</details>

## Quiet ink, with uncertainty visible

Write, then pause. The Mac companion reads the page locally and highlights an OCR-derived region when a supported transition looks wrong. A possible issue is a suggestion about recognized text, not a proven verdict on your handwriting. New strokes, transcript edits and page changes discard stale reads. Your existing transcript is preserved until **Review ink reading → Use reviewed transcript**.

<img src="docs/assets/quiet-ink.png" alt="Actual on-device quiet reading identifies a possible sign error in an ink region while preserving the transcript." width="100%">

## A local tutor for the next question

For broader explanations, run the local companion and [Ollama](https://ollama.com/) with an installed local text model. Open **Ask the local tutor**, select the model, and ask your question. For example, Qwen can help explain a missed chain-rule factor or suggest another exercise. No model is downloaded automatically. Thinking models may take longer to return a final answer; the studio stays usable if you close the panel while it runs. Pending questions are saved with the page. **Cancel reply** closes the pending request and keeps its question draft; closing the panel alone lets it continue. Reloading or leaving the studio cancels the request without automatically retrying. A reply that exceeds the two-minute deadline reports a timeout without discarding the question.

You can use an existing local model, or explicitly download one yourself:

```sh
ollama pull qwen3:4b
OLLAMA_NO_CLOUD=1 ollama serve
```

The example model occupies about 2.5 GB in the tested installation. Model choice is yours; Syllune lists compatible installed models. If Ollama is already running, use that local service instead of starting another. The tested service was Ollama 0.34.4. No model weights are included in this repository.

Questions, this page’s transcript and recent conversation go only to the fixed loopback Ollama endpoint. Remote/cloud model metadata is rejected. The model’s response is **fallible guidance**, separate from exact checking. Your per-page conversation is included in JSON backups. The hosted app does not provide the local tutor.

<img src="docs/assets/local-tutor.png" alt="Actual local Qwen reply explains a chain-rule mistake and is explicitly labeled unverified guidance." width="100%">

## What a check means

Try these lines in **Step transcript**, then press Ctrl+Enter or ⌘+Enter.

```text
(x+2)(x+3)
x²+6x+6
```

The margin focuses **Review step 2**. At `x = 1` the first expression gives **12** and the second gives **13**. Choose **Edit step 2** and replace `6x` with `5x`. Check again to verify the identity. The comparison uses exact algebra. A displayed substitution illustrates a failure, and no number of matching samples earns a Pass.


Syllune supports exact rational arithmetic, polynomial expressions in **x** through degree 8, linear and quadratic equations over the reals, polynomial derivatives written as `d/dx(...)`, and bounded rational expressions and equations with domain checks.

```text
2x + 6 = 14
2x = 8
x = 4
```

Both transitions hold. In this checkout, changing the second line to `2x = 20` shows exactly what changed. The margin reports **Lost x = 4. Added x = 10.** For `x^2 = 4` followed by `x = 2`, it identifies the missing root `-2`. Try `x = -2 or x = 2` to keep both.

**Practice goes one step further.** In the notebook, `1/3 + 1/6` and `3/6` have equal value. In a fraction exercise asking for lowest terms, `3/6` earns an invitation to finish. Entering `1/2` or `0.5` completes it. The unfinished step changes neither your history nor your next review. This behavior is covered by the [practice checks](tests/data.test.mjs) in this source tree.

Simplifying `(x^2-1)/(x-1)` to `x+1` would add an input where the original was undefined. The margin shows that `1` changed from excluded to allowed. It checks a suggested restriction against the entire proposed line before showing it. Choose **Edit step**, then write `x+1 where x != 1` to keep the domain.

**Unverified means unverified.** General trigonometry, inequalities, multiple variables and nonproportional higher-degree equations need a broader solver. Syllune compares the lines you provide; it does not prove that the starting problem was transcribed correctly. OCR confidence is not mathematical certainty. Read [the full checking guide](docs/CHECKING.md).

## Keep your work portable

Use **Settings & backups → Export backup** before clearing browser data or changing devices. Import adds copies of notebooks and fills in missing review dates. Current notebooks and any existing review schedule for the same topic take priority. PNG export contains ink and images; Print / PDF uses the current page. Hosted and local studios have separate browser storage. Private browsing and storage quotas can limit persistence. See [privacy and recovery](docs/PRIVACY.md).

The workflow GIF and local OCR/tutor captures above were recorded in 1.0.0. The 1.0.3-dev.1 notebook captures predate the substitution table and practice feedback changes. Earlier 1.0.1 images remain available.

## Develop and verify

The hosted [review journey](tests/review.browser.mjs) uses fresh synthetic notebooks. At four widths it draws a stroke, tests undo and redo, checks quiet feedback without moving focus, follows the keyboard route from a counterexample to expansion practice, repeats an incorrect submission, corrects the answer, reloads and reads back the retained attempts. The seven-day `syllune-review` artifact contains notebook and practice views at 320, 390, 768 and 1440 pixels. Automated axe checks complement manual review of the ink and typed routes.

<p align="center"><a href="https://github.com/nazeeh111/Syllune/actions/workflows/release.yml"><img src="https://github.com/nazeeh111/Syllune/actions/workflows/release.yml/badge.svg" alt="Verification and deployment status"></a> <img src="https://img.shields.io/badge/license-MIT-2249b6" alt="MIT license"> </p>

```sh
npm test
npm run check
# Optional browser test tooling:
npm ci
npx playwright install chromium
npm run test:browser
```

`npm test` covers exact checking, all 504 generator seed residues across five topics, backup validation, stale-save protection and local HTTP boundaries. The browser suites exercise drawing/history/selection, images, exports, persistence, practice, backup import, multi-tab protection, malformed-storage recovery, offline checking and mobile layout. Fixture transports also test quiet-reading cancellation, explicit adoption, OCR/tutor concurrency, saved conversation labels, tutor request cancellation and draft recovery; real native OCR and a local Qwen reply were separately exercised. GitHub Actions repeats these checks before publishing Pages. See [verification evidence](docs/VERIFICATION.md).

```text
web/engine.js       exact algebra and domain checker
web/ink.js          pressure ink, selection and page history
web/storage.js      bounded versioned snapshots and safe imports
web/practice.js     exercises, hints and review scheduling
web/quiet-ink.js    cancellable, uncertain ink-read suggestions
local-tutor.mjs     bounded installed-local-model guidance
web/app.js          accessible studio flows and writer lock
server.mjs          localhost server and bounded recognition API
native/Recognize.swift  on-device Apple Vision helper
```

Created by **Nazeeh**. Source and original visual assets are available under [MIT](LICENSE). Playwright is development-only tooling under Apache-2.0; Apple Vision is a system framework supplied with macOS. Optional Ollama/models retain their own licenses; model weights are not bundled.
