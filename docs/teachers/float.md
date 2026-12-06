# Teacher guide: Today's Castle Table

## At a glance

| | |
|---|---|
| **Big idea** | A computer's numbers are a printed table too: a fixed number of figures, every value rounded to the nearest entry, every result rounded again. More figures than Castle's book, but the same habits apply: know how many figures you were given, how many each step costs, and estimate first. |
| **Level** | Grades 10–12; computer science at any level; useful in a statistics or science course that uses spreadsheets. |
| **Time** | 40–50 minutes for all three experiments, or 15 minutes each. |
| **Students need** | Scientific notation; rounding to significant figures; slope as rise over run. Binary is helpful but not required. |
| **Open** | Double precision, 0.1: https://imediacorp.github.io/GlassBox/applets/float/?x=0.1&m=double |
| **Docs** | [Applet reference](../float.md) |

## Learning goals

Students will be able to:

1. Explain why a computer stores 0.1 inexactly but 0.5 exactly, and say how many
   figures of a stored number can be trusted.
2. Predict that adding many small numbers to a large total loses accuracy, and
   name a fix (carrying the lost change).
3. Explain why the smallest step is not the best step when estimating a slope,
   and connect this to Briggs' method.
4. Apply the habit to a spreadsheet or program result: how many of these figures
   are real?

## Before (5 minutes)

**Hook:** have students type `0.1 + 0.2` into a browser console, a Python prompt,
or a spreadsheet formula like `=0.1+0.2-0.3`. A browser or Python shows
0.30000000000000004; the spreadsheet usually shows a tiny number such as
5.55E-17, or 0 if it has tidied the display. *"Is the computer broken?"*

Then the estimate: *"Your laptop keeps about 16 figures. Rounded to more and more
figures, when does its copy of 0.1 stop reading 0.1?"*

## During (30–40 minutes)

1. **The page.** After the estimate, students see the machine's stored copy in
   full (0.1000000000000000055511151231257827…), its neighbours, and how many
   entries share its "page" between two powers of two. Switch machines: Castle's
   book keeps 0.1 exactly; single precision goes wrong at the 9th figure.
   Ask pairs to find numbers that are exact on the binary machines (0.5, 0.75,
   0.375) and explain the pattern.
2. **The drift.** Estimate, then run: add the number a million times, rounding
   every sum. Compare machines: the book stops counting at 10,000; single
   precision overshoots to 100,958; double is off by about a millionth. Tick
   *Carry the lost change* and all three come back to 100,000.
3. **The slope.** Estimate the best step h for (log(2 + h) − log 2) ÷ h. The book
   opens at row 200, where its own differences are this very calculation. Students
   slide h and watch the figures right climb, then fall. *Show the whole curve*
   draws the V.
4. **Summary.** The final table puts the three machines side by side.

## After (5–10 minutes)

Connect to Briggs if your class has done it: *"Where have you seen this V
before?"* Then the transfer question: *"A spreadsheet says the average is
3.14159265358979. How many of those figures would you report, and why?"*

## Discussion questions

1. **Why is 0.1 inexact in binary but exact in decimal?** In binary, only
   fractions whose bottom is a power of two end. 1/10 = 1/(2 × 5) repeats forever,
   like 1/3 in decimal.
2. **Why does the book stop counting at 10,000?** Five figures at 10,000 means
   steps of 1. Adding 0.1 rounds straight back to 10,000.
3. **Why is "carry the lost change" called compensated summation?** Each rounding
   drops a little; working out what was dropped and adding it into the next
   addition compensates. It's how a careful bookkeeper handles fractions of a cent.
4. **Why is the best step near the square root of the rounding?** The straight-line
   error shrinks with h; the rounding error grows like (rounding ÷ h). They are
   equal where h² is about the rounding.
5. **What would you check before trusting a figure from a program?** How many
   figures the machine keeps; whether the calculation subtracted nearly equal
   numbers or added many small ones; whether the answer is the right size.

## Misconceptions

| Students say | Try |
|---|---|
| "Computers are exact." | The stored copy of 0.1 on screen, all 55 digits. |
| "More decimal places on screen means more accuracy." | The slope at h = 10⁻¹³ prints 12 digits; three are right. |
| "Errors are too small to matter." | A million additions in single precision: off by 958. Single precision runs much of graphics and machine learning. |
| "A smaller step is always better." | Slide h past 10⁻⁸ on double and watch it fall apart. |
| "The book is worse at everything." | It stores 0.1 exactly, where both binary machines can't. |

## No-hints check

Without the applet:

*"A sensor logs readings in single precision (about 7 figures). It adds 0.01 to a
running total once a second for a day. Should you trust the total to the
nearest 0.01? What would you do instead?"*

Answer: no. A day is 86,400 seconds, so the total should reach 864.00. Near 864,
single precision's entries are about 0.00006 apart, so every addition of 0.01 is
rounded, and the roundings lean the same way. The total ends at 864.53, off by
more than half a unit, 53 of the hundredths you cared about. Fixes: keep a
whole-number count of hundredths, use double precision (off by under a
billionth), or carry the lost change (exactly 864).

## Answer key

For 0.1:

| Machine | Rounding stops reading 0.1 at | A million additions | Best step h | Figures right at best |
|---|---|---|---|---|
| Castle's book (5 figures) | never: exact | 10,000 | 10⁻² | 2 |
| Single precision (~7) | figure 9 | 100,958.34375 | about 6×10⁻⁴ | 3 |
| Double precision (~16) | figure 17 | 100,000.00000133288 | 10⁻⁸ | 7 |

With carry-the-lost-change, all three totals are exactly 100,000. The true slope of
log at 2 is 0.2171472…; Castle's row 200 gives (0.30320 − 0.30103) ÷ 0.01 = 0.217.

## Bridge to today

This applet *is* the bridge. Places students meet it: spreadsheets showing
0.30000000000000004, money in code (one reason financial software counts in whole
cents), graphics glitches far from a game world's centre, and
machine-learning models trained in reduced precision.

## Possible standards links

- Common Core HSN-Q.A.3: choose a level of accuracy appropriate to limitations on
  measurement.
- Common Core 8.EE.A.4: operations with scientific notation, including choosing
  units of appropriate size.
- CSTA 3A-DA-09 / 2-DA-07 (data representation), depending on your course.

## Practical notes

- The hook works best live: one student types `0.1 + 0.2` in a browser console on
  the projector.
- The million-addition run may take a moment on older devices.
- Students can share a link to any number and machine (`?x=0.333333&m=single`).
