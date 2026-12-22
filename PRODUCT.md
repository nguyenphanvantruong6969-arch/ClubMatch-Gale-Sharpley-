# Product

## Register

product

## Users
- **Students (grade 10–12, ~1,000 per school).** On a mid-range Android phone, between classes or at home, often on
  mobile data. Job: pick and rank clubs, take a timed entry challenge, read the result and *why*. Short sessions
  (3–10 minutes), high stakes for them, deadline pressure on opening day.
- **Teachers / club leads.** On a school laptop or phone. Job: set up their club, write and grade the challenge,
  see demand, take attendance. Low tolerance for training; they do this once a term.
- **School admin (vice-principal, activities office).** On a laptop in an office. Job: run the term from setup to
  archive, trust the allocation, answer parents. Needs to explain every result.
- **Parents.** Read-only, usually on a phone from a link. Job: see what their child chose and got, and why.
- **VISEF judges and visiting schools.** Read the public site and demo. Job: understand the mechanism and judge
  whether it is fair and real.

## Product Purpose
Allocate students to school clubs fairly and explainably: students rank honestly because the mechanism
(student-proposing Gale–Shapley with reserves and a locked public lottery) makes truth-telling safe. The web
replaces paper lists, Google Forms and the Windows kiosk's manual import with one place where students register,
schools allocate, and everyone can see the reason for each result. Success: opening day survives 1,000 students
in an hour, most students get a top-2 choice, and nobody has to ask "why did I get this club" twice.

## Brand Personality
**Fair, transparent, calm** (công bằng, minh bạch, điềm tĩnh). Feels like a public lottery that is explained out
loud: nothing hidden, nothing rushed. Voice is plain Vietnamese (English second), short sentences, no jargon on
student and parent surfaces; precise terms only on the research page. Emotional goal: a student closes the result
page thinking "that makes sense", not "I was unlucky and nobody will tell me why".
Visual identity continues the kiosk's: terracotta circle logo with radiating lines, Be Vietnam Pro, neutral paper and
ink, moss and gold accents.

## Anti-references
- **SaaS template:** dark hero, gradient text, identical icon-card grids, giant vanity metrics.
- **Old government / school portal:** dense tables, tiny text, boxes inside boxes, blue links everywhere.
- **Kids' app:** cartoon mascots, candy colors, over-rounded everything; parents and judges must take it seriously.
- **Google Forms:** a plain white single column with no sense of a product or of the club behind each choice.

## Design Principles
1. **Show the reason, not just the result.** Every outcome a student sees carries its plain-language reason, lottery
   number and position; fairness is a visible element, not a footnote.
2. **One task per screen on the phone.** A student never juggles two decisions at once; progress is always visible
   and drafts save themselves.
3. **Calm under deadline.** Opening day is stressful; the interface stays quiet: no countdown theatrics, no red
   unless something is actually wrong, no motion that competes with the task.
4. **Same truth everywhere.** Student, teacher, admin and parent see the same numbers and the same words for the
   same thing; the web and the kiosk agree byte for byte.
5. **Earn trust from adults.** Judges, principals and parents must read the product as serious and well made;
   warmth comes from color and copy, never from childish decoration.

## Accessibility & Inclusion
- WCAG 2.2 AA. Text contrast ≥ 4.5:1, UI and focus indicators ≥ 3:1. Visible focus on every control.
- Phone first: works at 360 px and at 200 % text zoom without horizontal scroll; touch targets ≥ 48 px.
- Keyboard and screen-reader equivalents for drag-and-drop ranking (move up / move down buttons).
- `prefers-reduced-motion` honoured; no information conveyed by color alone (status always has a word or icon).
- Vietnamese diacritics must render perfectly at every size (font chosen for this). Low-bandwidth: pages usable on
  slow 3G; images optional.
