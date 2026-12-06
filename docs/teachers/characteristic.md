# Teacher guide: Characteristic First

## At a glance

| | |
|---|---|
| **Big idea** | A log table gives only the digits. The power of ten (the characteristic) has to come from you, and it decides where the decimal point goes. So the size of the answer is settled before its digits are: estimation isn't optional, it's step one. |
| **Level** | Grades 10–12. Good after scientific notation and exponent laws, as an introduction to logarithms or practice with them. |
| **Time** | 30–45 minutes for three or four problems. |
| **Students need** | Scientific notation; laws of exponents (multiply means add the powers). Logarithms can be new. |
| **Open** | Start with paint: https://imediacorp.github.io/GlassBox/applets/characteristic/?p=paint |
| **Docs** | [Applet reference](../characteristic.md) |

## Learning goals

Students will be able to:

1. Write any positive number as (one digit, a point, the rest) × 10ⁿ and name n,
   its characteristic.
2. Explain why multiplying numbers adds their logarithms, and use a log table to
   multiply, divide, and take powers and roots.
3. Place the decimal point in an answer from its characteristic, and check it
   against an estimate.

## Before (5 minutes)

**Hook:** *"94 × 50 × 0.00285. Without a calculator: is the answer about 1, about
10, or about 100?"* Show of hands. Then ask one student from each group to explain.
The point isn't the arithmetic, it's that most people can settle *how big* quickly
if they try.

## During (20–35 minutes)

Each problem runs through the same stages:

1. **Estimate** in round numbers. Each problem has a neutral hint ("100 × 50 is
   5000…").
2. **Characteristics.** Students give the power of ten of each number in the
   formula. This is where most of the learning happens; don't let pairs rush it.
3. **Look up** each number's digits (the mantissa) in the log table.
4. **Combine.** Add for multiplying, subtract for dividing, multiply by n for
   powers, divide for roots. Roots need the characteristic adjusted first so it
   divides evenly: the book writes 1̄.8457 for −1 + 0.8457.
5. **Place the point** from the characteristic.
6. **Compare** the estimate, the table's answer and the true value.

Suggested order: *paint*, *light*, *growth* (easier), then *fall*, *fold*, *ball*
(roots and big powers).

## After (5 minutes)

Red-pencil question: *"Which problem's estimate was furthest off, and what did you
misjudge?"* Then: *"If the book only gives digits, what would happen if you had no
idea of the answer's size?"*

## Discussion questions

1. **Why does log(a × b) = log a + log b?** Because 10ᵃ × 10ᵇ = 10ᵃ⁺ᵇ. A log is
   just the power of ten.
2. **Why is the mantissa the same for 2.5, 25 and 0.025?** They differ only by
   powers of ten, which go into the characteristic.
3. **Why write 1̄.8457 instead of −0.1543?** So the mantissa stays positive and can
   be looked up in the same table; only the characteristic is negative.
4. **Folding paper 42 times reaches past the Moon. Could you have guessed that?**
   2¹⁰ ≈ 1000, so 2⁴² ≈ 4 × 10¹².

## Misconceptions

| Students say | Try |
|---|---|
| The characteristic of 0.00285 is −2 | Write it as 2.85 × 10⁻³: count the places the point moves. |
| "Log of a number less than 1 is negative, so the mantissa is negative." | The table only has positive mantissas; the minus sign lives in the characteristic. |
| Divides the whole log, including a negative characteristic, without adjusting | Show 1̄.69897 ÷ 3: rewrite as 3̄ + 2.69897 first. |
| "Close enough" on an estimate ten times too big | Ask where the decimal point would be. One power of ten is the whole difference. |

## No-hints check

Without the applet, given log 3.2 = 0.50515 and log 4.0 = 0.60206:

*"Use logarithms to find 3200 × 0.04. Show the characteristics."*

Answer: log 3200 = 3.50515; log 0.04 = 2̄.60206 (−2 + 0.60206). Sum:
3 − 2 + 1.10721 = 2.10721, so the characteristic is 2 and the mantissa 0.10721
(log 1.28). The answer is 128.

## Answer key

| Problem | Formula | Characteristic of the answer | Table answer | True value |
|---|---|---|---|---|
| Paint for the court | 94 × 50 × 0.00285 | 1 | 13.395 gal | 13.395 |
| Sunlight's journey | 92,960,000 ÷ 186,282 | 2 | 499.03 s (about 8 min 19 s) | 499.028 |
| A ball off the rim | √(20 ÷ 32.17) | −1 | 0.7885 s | 0.78848 |
| Twenty weeks of growth | 1.035²⁰ | 0 | 1.9898 (about doubles) | 1.98979 |
| Fold a sheet of paper | 2⁴² × 0.0039 ÷ 63,360 | 5 | 270,700 miles | 270,713 |
| Size of the ball | ∛(6 × 0.2618 ÷ 3.1416) | −1 | 0.79369 ft (about 9½ in) | 0.79370 |

For scale: the Moon averages about 239,000 miles away.

## Bridge to today

Scientists and engineers still talk in powers of ten: decibels, pH, the Richter
and moment-magnitude scales, and "orders of magnitude" are all logarithms. A
spreadsheet or AI that gives a precise-looking answer with the decimal point in
the wrong place is a characteristic error; the estimate catches it.

## Possible standards links (Common Core)

- 8.EE.A.3 and 8.EE.A.4: use and operate with numbers in scientific notation.
- HSF-LE.A.4: express exponential models as logarithms; evaluate logarithms.
- HSN-RN.A.2: rewrite expressions involving radicals and rational exponents.

## Practical notes

- Each problem's story and units are on screen; read the *fold* one aloud for the
  reaction.
- To add your own problems, see [Adding a problem](../characteristic.md#adding-a-problem).
