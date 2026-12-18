# Four Bins: Devpost write-up

## What it is

A phone page that tells you which of Chennai's four bins a thing goes in, and keeps a week of what your house threw away.

## Why not just Google it

- Google tells you what the thing is. It does not tell you which bin it goes in here.
- A search gives you pages to read. This gives one answer and saves it.
- Google forgets. This remembers your week, so it can tell you the one thing you keep getting wrong.

## What the camera adds

You point it at the item. It works out what it is and answers using Chennai's rules. If it is not sure, it says so and you type the name instead.

## What it does, screen by screen

1. **Log.** One search box, a camera button, a "choose a photo" button for laptops, and today's list with a counter on each line.
2. **Camera answer.** What it thinks the item is, the bin in large type, one sentence of why, the rule it is following, what to do before it goes out (rinse, flatten, wrap, keep separate), and what happens to it after collection (composted, sorted for recycling, landfill, special collection). Then "Log it in Dry" or "Try another photo". If it is unsure, or the item is outside the supported set, it says so and offers the search instead.
3. **Bin and amount sheet.** Pick an item from the search, then tap which bin you actually used and how many. A wrong bin is named on the spot, with the rule.
4. **Week.** Sorting accuracy as the headline number, the weight behind it, total waste, items logged, wrong bins, the single item that cost the most weight in the wrong stream, the four streams by weight, a seven day strip, and a share card.

## Two layers

The camera answers in two layers, and the page says which one you are looking at.

**Tested items.** 19 household things that look unmistakably like themselves in a photo: plastic water bottle, glass bottle, metal can, newspaper, cardboard box, milk packet, tetra pack, banana peel, egg shells, tea leaves, coconut shell, AA battery, CFL bulb, tube light, old mobile phone, charger, diaper, paint can, aerosol can. These are what the demo shows and what we claim.

**Everything else.** The model reasons from the same four stream definitions and rule text, which travel in the request rather than sitting in the model's memory, and returns a bin with a confidence. Above the threshold the card shows the answer and says plainly that it came from the rules rather than a checked list. At or below it, the card refuses to name a bin and hands over to the search. A question beats a wrong confident answer, and that refusal is a real path in the interface, not a footnote.

The search covers 70 items and works everywhere.

## How it was built

Plain HTML, CSS and JavaScript. No framework, no build step, no dependencies. Four small files a judge can read in a few minutes, plus a small Cloudflare Worker.

- `data.js` holds the four streams, the item list, the supported set and the rules text as plain objects.
- `app.js` holds the state, the week maths, the search, the camera, the share card.
- `vision-worker.js` is the Worker: it holds the Gemini key as a secret, sends the photo with the four rules and the item list in the request, and returns strict JSON. The key is never in the page or the repo.

The photo is shrunk on the phone to about 900 pixels before it is sent. Results are cached on the device by a hash of the photo, so the same picture costs nothing twice, and there is a daily cap of 30 lookups per phone with its own message when it is reached. If the phone is offline, out of quota, or the model is unsure, the page says which of those it is and points at the search.

## Privacy

A photo you take is sent to Google's Gemini to be identified. Nothing is stored on a server. The log and the photo cache live in the browser on the device, there is no account, no analytics and no tracking.

## The weights are approximate

Every item carries a typical weight in grams. Those figures are our own rough estimates, set by hand, not measurements and not from a published table. The week is directionally right rather than precise, and the app says so.

## What I learned

The interesting part of segregation is not the four bins, it is the twenty ambiguous items that decide whether a bag is recyclable. A tool that names the one you personally get wrong is more useful than a poster of the four colours.

## What's next

- Widen the camera's supported set, starting with the ambiguous items.
- Month and year views, so a household can see whether a change stuck.
- A reminder when the hazardous collection day comes round.

## Theme paragraph: the waste problem and how it is measured

**The problem.** Chennai's dry waste stream is contaminated by wet food waste and by domestic hazardous items that should never enter it, which drags recyclables down to landfill and puts batteries, bulbs and e-waste into the general stream. The Corporation can mandate four streams, but the decision that breaks a bag is made at the kitchen bin by someone who is not sure where one item goes.

**How it is measured.** The app reports sorting accuracy: the weight logged into the green and blue streams divided by everything logged that week. That measures whether the household sorted correctly, not what happened after collection, which the app cannot see. The second number is misplaced weight, the weight of items whose recorded bin does not match the stream the rules assign, grouped by item, which names the specific habit to fix. The Corporation notice of 28 October 2026 says proper segregation enables recycling and composting downstream; it does not claim that segregation alone proves it happened, and neither does this app.

## Sources

- Greater Chennai Corporation press release 623, 28 October 2026: <https://www.chennaicorporation.gov.in/news/news_20261028_3.pdf>
- GCC Solid Waste Management Bye-Laws, Schedule III: <https://chennaicorporation.gov.in/images/swm_bye_laws.pdf>
