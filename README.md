# Four Bins

A phone page that tells you which of Chennai's four bins a thing goes in, and keeps a week of what your house threw away.

## What it is

Greater Chennai Corporation made four-stream segregation mandatory in October 2026: wet in green, dry in blue, sanitary in red, domestic hazardous in black. The four bins are easy. The hard part is the small daily decisions, and one wrong item can spoil a bag.

Four Bins answers the question at the bin, then keeps the week: your sorting accuracy, and the one item you keep getting wrong.

## Why not just Google it

- Google tells you what the thing is. It does not tell you which bin it goes in here.
- A search gives you pages to read. This gives one answer and saves it.
- Google forgets. This remembers your week, so it can tell you the one thing you keep getting wrong.

## What the camera adds

You point it at the item. It works out what it is and answers using Chennai's rules. If it is not sure, it says so and you type the name instead.

On a laptop with no camera, the "Choose a photo" button takes a picture file instead, and the search box works everywhere regardless.

## The camera is built but switched off

The photo buttons only appear when the Worker answers its health check, so the version you are looking at is the search version. The Worker code is in `vision-worker.js` with its config in `wrangler.toml`.

The page itself makes no request to it. The photo buttons are hidden in CSS and are only revealed if a health check is added back and passes, which is a deliberate choice: a copy with no Worker is a clean search-only app rather than two dead buttons.

To switch the camera on later, add the health check back to `app.js`, deploy `vision-worker.js` to Cloudflare with the Gemini key as a secret named `GEMINI_API_KEY`, and the buttons appear.

## Two layers

The camera answers in two layers, and the page says which one you are looking at.

**Tested items.** 19 household things that look unmistakably like themselves in a photo: plastic water bottle, glass bottle, metal can, newspaper, cardboard box, milk packet, tetra pack, banana peel, egg shells, tea leaves, coconut shell, AA battery, CFL bulb, tube light, old mobile phone, charger, diaper, paint can, aerosol can. These are the ones the demo shows and the ones we claim. The card says "one of the tested items".

**Everything else.** The model reasons from the same four stream definitions and the rule text, which travel in the request, and returns a bin with a confidence. Above the threshold the card shows the answer with a plain caution that it came from the rules, not from a checked list. At or below it, the card refuses to name a bin and hands over to the search. A question beats a wrong confident answer.

The search covers 71 items and works everywhere, whether or not the camera is on.

## How it works

1. Point the camera at the thing, or type its name.
2. Tap the bin you actually put it in.
3. Your week shows your sorting accuracy, and the one item to fix.

The photo goes to a small Cloudflare Worker, which asks Gemini what the object is using the four rules and the item list in the request. The Worker holds the key. Results are cached on the phone by photo, and there is a daily cap, so repeat lookups cost nothing.

## What "sorting accuracy" means

It is the weight you logged whose recorded bin matches the stream the rules assign, across all four streams, divided by the weight of everything on the list that you logged that week. A battery put in the dry bin counts against you, even though dry is one of the two streams the city recycles.

Items outside the list are logged and shown, but they are left out of both the top and the bottom of that fraction, because there is no rule to check them against. The week view says how much weight that was.

It measures whether you sorted correctly. It does not measure what happened to the waste after collection, which this app cannot see.

## The weights are approximate

Every item carries a typical weight in grams. Those figures are our own rough estimates, set by hand, so a banana peel is 20 g and a milk packet is 10 g. They are not measured, they are not from a published table, and the week is directionally right rather than precise. The app labels them as rough in the interface.

## Privacy

Nothing leaves the device. The log stays in this browser, there is no account, no server, no analytics, and the page makes no third-party request at all.

## Run it

No build step, no dependencies.

```
open index.html
```

or serve the folder with any static server:

```
python3 -m http.server 8000
```

The camera needs the Worker. Without it, the page falls back to the search, which is the same rules data.

## Files

- `index.html` the page
- `styles.css` all styling
- `data.js` the bin rules, the item list, the supported set, plain objects you can read
- `app.js` all behaviour
- `vision-worker.js` the Cloudflare Worker that holds the key and calls Gemini
- `wrangler.toml` Worker config, for anyone who prefers deploying with wrangler

## Where the rules come from

- Greater Chennai Corporation press release 623, 28 October 2026: four mandatory streams under the Solid Waste Management Rules, 2026. <https://www.chennaicorporation.gov.in/news/news_20261028_3.pdf>
- GCC Solid Waste Management Bye-Laws, Schedule III: the illustrative list of domestic hazardous waste, which is where batteries, CFLs, paints, medicines, cosmetics and e-waste are named. <https://chennaicorporation.gov.in/images/swm_bye_laws.pdf>

## Limits

- The camera covers the supported set above, not everything.
- Weights are rough estimates, not measurements.
- The camera needs a connection and the free quota. When either runs out, the page says so and the search still works.
- Bin assignments follow the two documents above. Where a category is genuinely contested, the item carries a note explaining the call.

## License

MIT.
