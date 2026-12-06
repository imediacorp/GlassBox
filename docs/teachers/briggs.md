# Teacher guide: Build Your Own Castle Table

## At a glance

| | |
|---|---|
| **Big idea** | Somebody had to compute every number in the book. Henry Briggs did it in the 1610s with nothing but square roots. Take enough roots and a straight-line shortcut becomes accurate; take too many and rounding eats the answer. The best result is at the bottom of a V. |
| **Level** | Grades 11–12, or an introductory college course. Strong grade 10 students can do the first half. |
| **Time** | 35–45 minutes. |
| **Students need** | Square roots; rational exponents (x^½, x^¼); what a logarithm is. |
| **Open** | log 2 at 10 figures: https://imediacorp.github.io/GlassBox/applets/briggs/?x=2&d=10 |
| **Docs** | [Applet reference](../briggs.md) |

## Learning goals

Students will be able to:

1. Explain why repeated square roots drive any number toward 1, and why close to
   1 the leftovers stand in the same ratio as the logarithms.
2. Compute a logarithm to five figures by the method, and judge when to stop.
3. Distinguish the two kinds of error in a calculation, the method's own error
   and rounding error, and explain why they trade off.

## Before (5 minutes)

**Hook:** hold up the book (or a picture of a table page). *"There are about
90,000 numbers in this book, and nobody had a calculator. Where did they come
from?"*

Estimate: *"What's log 2, roughly?"* Hint if needed: 2¹⁰ = 1024, just over 10³,
so ten lots of log 2 make just over 3.

## During (25–35 minutes)

1. **Estimate** log 2 (or another number).
2. **Take roots.** Each root of 2 and of 10 is shown with the run of zeros after
   "1." faint and the leftover in bold. The estimate is leftover ÷ leftover. Digits
   that have stopped changing turn dark.
3. **Watch the digits settle, then rot.** At 10 figures, the estimate improves for
   about 18 roots, then gets worse as the leftover loses figures to rounding, until
   10's root rounds to exactly 1.
4. **Write five figures in the book** when you trust them; the book opens to check.
5. **Raise the figures kept** to 12, 15, 20 and see the V move down and right.
6. **Build the whole row** (log 2.000 to log 2.009) and compare all ten with
   Castle's.

## After (5 minutes)

Point at the chart's V. *"The left side of the V is the method's error. The right
side is rounding. What did Briggs have to do to get fourteen figures?"* (Keep
about thirty figures in every root, by hand.)

## Discussion questions

1. **Why does every number's root head toward 1?** The square root of a number
   above 1 is smaller than it, but still above 1; the gap to 1 roughly halves.
2. **Why does leftover ÷ leftover give the log?** Near 1, x^h ≈ 1 + h × ln x, so
   the two leftovers are h ln x and h ln 10, and their ratio is ln x ÷ ln 10 =
   log x. (For classes without ln: "near 1, every power curve is a straight line,
   and the slopes are in the ratio of the logs.")
3. **Why does taking more roots eventually make it worse?** Each root roughly
   halves the leftover, so it has fewer figures in it; with a fixed number of
   figures kept, the leftover runs out.
4. **What decides where the bottom of the V is?** The figures kept. More figures
   push the rounding side down and let you take more roots.

## Misconceptions

| Students say | Try |
|---|---|
| "More steps always means more accurate." | The rot after root 18 at 10 figures. |
| "The computer's answer is exact." | It also keeps a fixed number of figures; that's the next applet. |
| "Rounding error is random, so it cancels." | It doesn't here; it's divided by a tiny leftover, which magnifies it. |
| Reads the bold leftover as the answer | The answer is the ratio of the two leftovers. |

## No-hints check

Without the applet, with a calculator that has only a square-root key:

*"Take ten square roots of 3 and of 10. Estimate log 3 as leftover ÷ leftover.
How many figures are right? What happens if you take thirty?"*

Answer: after ten roots, 3^(1/1024) ≈ 1.001073 and 10^(1/1024) ≈ 1.002251, giving
about 0.4768 (true 0.47712): three figures. On a ten-digit calculator it gets
better until about twenty roots, then rounding makes it worse, and eventually
both roots show as 1.

## Answer key

The best you can do for log 2 (0.30103) at each number of figures kept:

| Figures kept | Best number of roots | Error at best |
|---|---|---|
| 6 | 8 | 9×10⁻⁴ |
| 8 | 14 | 4×10⁻⁵ |
| 10 | 18 | 6×10⁻⁶ (just short of five safe figures) |
| 12 | 18 | 1×10⁻⁶ |
| 15 | 23 | 1.5×10⁻⁸ |
| 20 | 32 | 7×10⁻¹¹ |
| 30 | 49 | about 2×10⁻¹⁶ |

Five figures are safe when the error is under 5×10⁻⁶ (the dashed line). At 10
figures, log 2 just misses; 12 figures is enough.

## Bridge to today

Calculators and computers don't use Briggs' method, but the same trade-off is
everywhere in numerical computing: a method error that shrinks with smaller steps
and a rounding error that grows. The next applet, *Today's Castle Table*, shows the
same V on a laptop.

## Possible standards links (Common Core)

- HSN-RN.A.1 and HSN-RN.A.2: rational exponents and radicals.
- HSF-LE.A.4: logarithms as solutions of exponential equations.
- HSN-Q.A.3: choose a level of accuracy appropriate to limitations on
  measurement.

## Practical notes

- Students can try their own number (1 to 9.999); the URL keeps it for sharing.
- Hover the chart to see each root's error split into the straight-line part and
  the rounding part; the table view lists them all.
- History, if wanted: Briggs published logarithms of 1 to 20,000 and 90,000 to
  100,000 to fourteen places in 1624.
