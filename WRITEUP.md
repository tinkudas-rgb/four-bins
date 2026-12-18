# Four Bins: Devpost write-up

## What it is

A phone page that tells you which of Chennai's four bins a thing goes in, and keeps a week of what your house threw away.

## Why not just Google it

- Google tells you what the thing is. It does not tell you which bin it goes in here.
- A search gives you pages to read. This gives one answer and saves it.
- Google forgets. This remembers your week, so it can tell you the one thing you keep getting wrong.

## What it does, screen by screen

1. **Log.** One search box and today's list with a counter on each line.
2. **Bin and amount sheet.** Pick an item from the search, then tap which bin you actually used and how many. A wrong bin is named on the spot, with the rule.
3. **Week.** Sorting accuracy as the headline number, the weight behind it, total waste, items logged, wrong bins, the single item that cost the most weight in the wrong stream, the four streams by weight, a seven day strip, and a share card.

## How it was built

Plain HTML, CSS and JavaScript. No framework, no build step, no dependencies. Five files a judge can read in a few minutes. A sixth file, `vision-worker.js`, holds the camera proxy; it is in the repo and not deployed.

- `data.js` holds the four streams, the item list, the supported set and the rules text as plain objects.
- `app.js` holds the state, the week maths, the search, the camera, the share card.
- Every item carries what to do before it goes out and what happens to it after collection, so the answer is not just a colour.

## Privacy

Nothing leaves the device. The log lives in the browser, there is no account, no server, no analytics and no tracking.

## The weights are approximate

Every item carries a typical weight in grams. Those figures are our own rough estimates, set by hand, not measurements and not from a published table. The week is directionally right rather than precise, and the app says so.

## What I learned

The interesting part of segregation is not the four bins, it is the twenty ambiguous items that decide whether a bag is recyclable. A tool that names the one you personally get wrong is more useful than a poster of the four colours.

## What's next

- Deploy the camera path that is already written, then widen the tested set.
- Month and year views, so a household can see whether a change stuck.
- A reminder when the hazardous collection day comes round.

## Theme paragraph: the waste problem and how it is measured

**The problem.** Chennai's dry waste stream is contaminated by wet food waste and by domestic hazardous items that should never enter it, which drags recyclables down to landfill and puts batteries, bulbs and e-waste into the general stream. The Corporation can mandate four streams, but the decision that breaks a bag is made at the kitchen bin by someone who is not sure where one item goes.

**How it is measured.** The app reports sorting accuracy: the weight logged whose recorded bin matches the stream the rules assign, across all four streams, divided by the weight of everything on the list that was logged that week. A battery put in the dry bin counts against the household even though dry is one of the two streams the city recycles. Items outside the list are logged and shown but left out of both sides of the fraction, and the app says how much weight that was. The second number is misplaced weight, grouped by item, which names the specific habit to fix. The Corporation notice of 28 October 2026 says proper segregation enables recycling and composting downstream; it does not claim that segregation alone proves it happened, and neither does this app.

## Sources

- Greater Chennai Corporation press release 623, 28 October 2026: <https://www.chennaicorporation.gov.in/news/news_20261028_3.pdf>
- GCC Solid Waste Management Bye-Laws, Schedule III: <https://chennaicorporation.gov.in/images/swm_bye_laws.pdf>
