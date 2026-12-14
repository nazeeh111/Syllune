# Checking guide

A verdict compares a transition, not an entire mathematical argument. The starting line is explicitly unverified as a problem statement. Once a line fails or falls outside scope, downstream steps are kept but blocked from green checks until the earlier issue is resolved.

The margin leads with the first line that needs review and counts how many transitions were verified and how many are waiting on that line. **Show checked working** opens the verified prefix and the starting-line note. **Edit step** selects the matching transcript line, including in notebooks with blank lines between steps. The check button and Ctrl / ⌘ + Enter move keyboard focus to the result. Quiet checks announce the summary while keeping focus where you are.

## Language

Use decimal numbers, fractions, x or X, +, -, *, /, parentheses, and integer powers 0–8. Multiplication can be implicit, as in 2x or 2(x+1). Unary minus follows mathematical precedence: -x^2 means -(x^2). Unicode minus, multiplication, division and superscript 2/3 are normalized. Use one step per line. A derivative expression is written d/dx(polynomial).

Decimals become exact fractions. Polynomial coefficients use reduced BigInt rational arithmetic. Division is exact. A divisor may have a numerator of degree at most 2, and its real zeros are excluded even when a later operation cancels the divisor. Derivatives continue to require polynomial inputs. Negative, fractional or chained powers are outside scope.

## Expressions

Two supported expressions must have the same real domain and the same values on it. Syllune compares exact polynomial coefficients after cross multiplication.

For example, `(x^2-1)/(x-1)` followed by `x+1` loses the exclusion at 1. Write `x+1 where x != 1` to carry the restriction forward. Use a comma-separated list for multiple exclusions, as in `where x != -1, 1/2`. Explicit exclusions accept exact decimals or fractions. To preserve irrational quadratic exclusions, keep a divisor with the same excluded roots on the new line.

There is no random sampling or floating-point tolerance. Expression equality does not mean a homework prompt has been answered.

## Equations

Linear and quadratic equations are compared by their complete real solution sets. Exact rational roots are reduced fractions. Irrational quadratic pairs use a normalized polynomial identity. Repeated quadratic roots can match linear equations. Equations with no real solutions are equivalent as real solution sets; the checker is not operating over complex numbers.

Use “or” with spaces for alternatives: x=-2 or x=2. Every branch is validated, including branches after an identity. An identity has all real solutions. A contradiction has no real solutions.

In a rational equation, Syllune finds roots of the exact numerator after subtracting the two sides and filters out undefined inputs. The same explicit `where x != ...` syntax applies to every alternative on the line. For example, going from `(x^2-1)/(x-1) = 0` to `x^2-1 = 0` introduces an invalid solution at 1. Use `x^2-1 = 0 where x != 1` or proceed to `x = -1`.

Syllune solves equations with exclusions through numerator degree 2. For degree 3–8 without exclusions, it verifies proportional equations. Other transformations stay unverified even when a more powerful solver could establish equivalence. Inequalities, systems, arbitrary functions and general calculus are outside the checker’s scope.

## Counterexamples in the margin

A failed expression comparison can show an exact input and both values. The symbolic comparison always runs first. The margin then tries zero and signed integers of increasing magnitude through eight. It skips every excluded input, evaluates both expressions as reduced fractions and shows the first disagreement. For example, `1/x` and `x where x != 0` agree at ±1. At 2 they give 1/2 and 2. [One counterexample can disprove a universal claim](https://math.libretexts.org/Courses/Mount_Royal_University/Abstract_Algebra_I/Chapter_0%3A_Preliminaries/0.0%3A_Introduction_to_proofs). The finite search has no role in proving equality.

When the domains differ, a rational exclusion is shown as **Allowed** on one line and **Excluded** on the other. A proposed suffix appears only when comparing the complete edited line to its predecessor would succeed. For `(x²−9)/(x−3)` followed by `x+3`, adding `where x != 3` is sufficient. After `x+4`, it would leave an algebra error and is withheld. The transcript changes only when you edit it.

An irrational exclusion, a pair that happens to agree on the small inputs or a display calculation exceeding the exact arithmetic limit can leave the margin without a table. The original symbolic result remains in force. Practice suppresses the substitution table and exact lost-root hints while you work on an answer.

## Practice and progress

The kind of disagreement determines the guidance. When clearing a divisor introduces a root, check that candidate against the original restrictions. For example, `(x²-1)/(x-1) = 0` followed by `x²-1 = 0` adds the excluded root 1. The margin asks you to check the divisor. It withholds a generic two-root exercise. Irrational exclusions require retaining a divisor with the same zeros, since the written `where` list only accepts rational values. The presence of a numeric table never controls the practice action. Unsupported practice topics simply keep the step editable.

The notebook highlights rational roots lost or introduced between two finite solution sets. It leaves irrational pairs and infinite sets in words. Practice keeps those roots out of its error hints so you can try again.

Practice first checks equivalence. When the value is right but the requested form is unfinished, you can revise without changing your score or review date. Unsupported input also stays out of history. A wrong answer records one attempt and leaves the field open for correction. A completed answer locks that problem until you choose another. Existing history is preserved.

| Task | What to enter |
| --- | --- |
| Linear | A number, or an isolated value such as `x = 4` or `4 = x` |
| Quadratic | Two isolated roots in either order, separated by ` or ` with spaces |
| Fractions | A reduced fraction with positive integer terms or its exact decimal |
| Expand or differentiate | Combine like terms. Use ordinary positive integer coefficients and powers, as in `x² + 3x + 2`. Term order is flexible. An explicit coefficient of one and the multiplication sign before x are optional. |

These are presentation checks for the five exercise generators. Equivalent answers in another notation can still need rewriting. The [STACK answer tests](https://docs.stack-assessment.org/en/Authoring/Answer_Tests/Form/) illustrate the distinction between algebraic equivalence and the form an exercise requests.

## Recognition

Apple Vision returns candidates and bounding boxes from an image of the current page. Syllune never treats OCR confidence as a math verdict. Manual recognition presents editable text and requires a separate check action. Quiet reads may flag a possible issue in OCR-derived ink regions; those flags remain suggestions until you review the reading. Quiet reads never replace your existing transcript automatically. Images and ink remain unchanged. Uppercase X is accepted as x; inspect possible multiplication, signs, superscripts and split lines yourself.

## Bounds

Maximum 80 nonempty lines per check, 10,240 characters per line; 600 characters and 200 tokens per expression; 24 nested levels; powers 0–8; 20-character numeric tokens; rational numerator/denominator length 160 digits; at most 8 alternative equations and 8 explicit exclusions. Every intermediate numerator and denominator, including cross products, must stay within degree 8. Outside these bounds, checks stay unverified rather than executing an unbounded expression. There is no eval or generated executable math code.

## Broader explanations

The optional local tutor can discuss math beyond this exact language. Its model-generated guidance is explicitly unverified and never changes a checker verdict. For example, a chain-rule explanation is advice to inspect, not a symbolic proof. Review both recognition and reasoning before relying on it.
