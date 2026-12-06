# Teacher guide: Chalk, String & Stake

## At a glance

| | |
|---|---|
| **Big idea** | A 3-4-5 triangle makes a right angle, and two tapes crossing make a point. With those two facts and a habit of checking, a crew can lay out a court as square as a laser. Small slips at short distances become big errors at long ones. |
| **Level** | Grades 8–10. Ideal straight after the Pythagorean theorem; also good for geometry constructions. |
| **Time** | 40–50 minutes for the whole court; 20 minutes to the diagonals check. |
| **Students need** | The Pythagorean theorem and its converse; circles as "all points at a distance". |
| **Open** | Same court for everyone: https://imediacorp.github.io/GlassBox/applets/chalk/?seed=2024&crew=steady |
| **Docs** | [Applet reference](../chalk.md) |

## Learning goals

Students will be able to:

1. Use the converse of the Pythagorean theorem to construct a right angle with
   tapes.
2. Locate a point as the crossing of two circles (two tape lengths from two
   known points).
3. Check a rectangle with its diagonals, and explain why equal diagonals mean
   square corners.
4. Explain why a larger triangle gives a squarer corner, using the idea that an
   angle error grows with distance.

## Before (5 minutes)

**Hook:** *"A school is painting a basketball court on a new slab of concrete.
There's no laser and no corner to measure from. All you have is two long tapes,
stakes and string. How do you make the first corner a perfect right angle?"*

If nobody mentions 3-4-5, ask: *"Is a triangle with sides 3, 4 and 5 a right
triangle? How do you know?"* (Converse of Pythagoras: 9 + 16 = 25.)

## During (30–40 minutes)

Use the same `seed` link for the whole class, so every pair gets the same slips
and results can be compared.

1. **Stake the far corner and choose a triangle.** Start everyone on 3-4-5 ft.
2. **Raise the right angle** by pulling tapes to where they cross. When a stake is
   driven, it lands a small random slip away from where it was held, as a real
   stake does.
3. **Run out the sideline and close the rectangle.**
4. **Check the diagonals.** This is the key moment. If they differ by more than
   half an inch, the court is out of square. Pairs decide: re-do the right angle,
   or carry on.
5. **Lay out the lane, the free-throw circle and the 3-point arc.**
6. **The audit** compares every mark with the blueprint, with error arrows drawn
   20 times life size.

Then **try a bigger triangle** (6-8-10, then 15-20-25) and compare audits. Change
the crew from *careful* to *playground* to see slips double and quadruple.

## After (5–10 minutes)

Put the class's diagonal differences on the board, grouped by triangle size. The
pattern should be visible without a single formula. Red-pencil question: *"Where
did your worst error come from, and what would a real crew do about it?"*

## Discussion questions

1. **Why do equal diagonals prove the corners are square?** A parallelogram with
   equal diagonals is a rectangle. (Strong students can show it with congruent
   triangles.)
2. **Why is a bigger triangle better if the slip is the same size?** The slip tilts
   the leg by an angle of about slip ÷ leg length, and that angle swings the
   sideline by angle × 42 ft at half court. Three times the leg, a third of the
   swing.
3. **Why does the crew check the diagonals instead of measuring the angle?** You
   can measure a 65 ft length to a quarter inch with a tape; you can't measure an
   angle that well with a protractor.
4. **Where else does a small error at the start grow?** Aiming a long shot,
   navigation, a building's foundation.

## Misconceptions

| Students say | Try |
|---|---|
| "Any triangle with a 5 in it works." | Only 3-4-5 in that order and its multiples; try sides 3, 5, 6 on paper. |
| "If one corner is square, the court is square." | Show an audit where the corner was good but a later stake slipped. |
| "A careful crew doesn't need to check." | Even the careful crew's ⅛″ slip is visible in the audit at 20× magnification. |
| "The error is the slip." | The error at half court is the slip multiplied by 42 ÷ leg length. |

## No-hints check

Without the applet: *"A crew lays a right angle with a 3-4-5 ft triangle, but
the corner stake lands ¼ inch off. Roughly how far off square could the sideline
be 42 ft away? What if they'd used a 15-20-25 ft triangle?"*

Answer: ¼″ over a 3 ft leg, scaled to 42 ft, is about 14 × ¼″ = 3½″. With a 15 ft
leg it is 42 ÷ 15 × ¼″ ≈ 0.7″.

## Answer key

How far a slip at the triangle's corner can swing the sideline at half court
(42 ft):

| Triangle | Careful (⅛″) | Steady (¼″) | Playground (½″) |
|---|---|---|---|
| 3-4-5 ft | 1¾″ (12′ of angle) | 3½″ (24′) | 7″ (48′) |
| 6-8-10 ft | ⅞″ (6′) | 1¾″ (12′) | 3½″ (24′) |
| 15-20-25 ft | 0.35″ (2.4′) | 0.7″ (4.8′) | 1.4″ (9.5′) |

A true 50 × 42 ft half court has diagonals of 65.30 ft (65′ 3⅝″).

## Bridge to today

Builders still check foundations with 3-4-5 and diagonals, even with a laser on
site, because the check is independent of the tool. In software and science the
same idea is called a *sanity check*: verify the result by a different route that
doesn't share the first route's errors.

## Possible standards links (Common Core)

- 8.G.B.6 and 8.G.B.7: explain the Pythagorean theorem and its converse; apply it
  in real-world problems.
- HSG-CO.D.12: make formal geometric constructions with a variety of tools.
- HSG-MG.A.3: apply geometric methods to solve design problems.

## Practical notes

- Dragging stakes is easiest with a mouse or trackpad; on a phone, *Pull the tapes
  to the marks* places the stake for you.
- `seed` fixes every slip. Use one seed for a whole-class comparison, or let each
  pair reload for their own.
- A real follow-up: chalk a 3-4-5 corner on the playground with string and three
  stakes. It takes ten minutes and is unforgettable.
