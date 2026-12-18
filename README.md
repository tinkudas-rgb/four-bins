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

To switch the camera on later, without touching the page:

1. Create the Worker on Cloudflare and set the Gemini key as a secret named `GEMINI_API_KEY`.
2. Deploy `vision-worker.js` to it.
3. Reload the page. The health check passes, the two photo buttons appear, and the camera path is live.

Until then the page is complete and the search covers the same rules.

## The supported set

The camera is built for a defined set of household items, and says so when something falls outside it rather than guessing. The set is listed in `data.js` as `SUPPORTED`:

banana peel, vegetable peels, fruit scraps, leftover food, leftover rice, tea leaves, egg shells, coconut shell, newspaper, cardboard box, plastic water bottle, milk packet, chips packet, tetra pack, glass bottle, metal can, aluminium foil, old clothes, footwear, sanitary napkin, diaper, AA battery, CFL bulb, tube light, charger, earphones, old mobile phone, expired tablets, paint can, aerosol can.

Anything else: the page says it is not in the camera's list yet and hands over to the search box, which covers 70 items. Widening the set is the next step, not a promise.

## How it works

1. Point the camera at the thing, or type its name.
2. Tap the bin you actually put it in.
3. Your week shows your sorting accuracy, and the one item to fix.

The photo goes to a small Cloudflare Worker, which asks Gemini what the object is using the four rules and the item list in the request. The Worker holds the key. Results are cached on the phone by photo, and there is a daily cap, so repeat lookups cost nothing.

## What "sorting accuracy" means

It is the weight you logged into the green or blue stream, divided by everything you logged that week. It measures whether you sorted correctly. It does not measure what happened to the waste after collection, which this app cannot see. The green and blue streams are the two Chennai actually composts or recycles, which is where the four-stream rule comes from.

## The weights are approximate

Every item carries a typical weight in grams. Those figures are our own rough estimates, set by hand, so a banana peel is 20 g and a milk packet is 10 g. They are not measured, they are not from a published table, and the week is directionally right rather than precise. The app labels them as rough in the interface.

## Privacy

A photo you take is sent to Google's Gemini to be identified, and comes back with an answer. Nothing is stored on a server: the app keeps your log and the photo cache in this browser only, and there is no account, no analytics and no tracking.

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
