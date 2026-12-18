# Four Bins

A week of your household waste, sorted.

Chennai made four-stream segregation mandatory in October 2026: wet in green, dry in blue, sanitary in red, domestic hazardous in black. Most people want to do it right and are not sure where the line is. Four Bins is a small phone-sized page where you log what you throw, tap the bin you actually used, and see at the end of the week how much stayed out of landfill and the one item you keep getting wrong.

Everything stays in the browser. No account, no server, no network calls.

## How it works

1. Search the thing you threw away (there are 70 common household items in the list).
2. Tap the bin you actually put it in.
3. The week view shows your diversion rate, the weight in each stream, and the single item that cost you the most weight in the wrong bin, with the rule it broke.

The share button draws a summary card on a canvas so it can be saved or sent to whoever you live with.

## Run it

No build step, no dependencies.

```
open index.html
```

or serve the folder with any static server:

```
python3 -m http.server 8000
```

## Files

- `index.html` the page
- `styles.css` all styling
- `data.js` the bin rules and the item list, as a plain readable object
- `app.js` all behaviour

## Where the rules come from

- Greater Chennai Corporation press release 623, 28 October 2026: four mandatory streams under the Solid Waste Management Rules, 2026. <https://www.chennaicorporation.gov.in/news/news_20261028_3.pdf>
- GCC Solid Waste Management Bye-Laws, Schedule III: the illustrative list of domestic hazardous waste, which is where batteries, CFLs, paints, medicines, cosmetics and e-waste are named. <https://chennaicorporation.gov.in/images/swm_bye_laws.pdf>

## What "sorting accuracy" means here

It is the share of the weight you logged that went into the green or blue stream, out of everything you logged that week. It measures whether you sorted correctly, not what happened to the waste after collection, which this app cannot see. The green and blue streams are the two Chennai actually composts or recycles, which is where the four-stream rule comes from. The number is weight based, not item based.

## Honest limitations

- Item weights are rough per-item estimates in grams, so the week is directionally right rather than precise.
- The item list covers common household things. Anything missing can still be logged by picking a bin yourself, and is counted at a flat estimate.
- Bin assignments follow the two documents above. Where a category is genuinely contested (for example food-soiled paper), the item carries a note explaining the call.

## License

MIT.
