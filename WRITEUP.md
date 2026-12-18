# Four Bins: Devpost write-up

## Inspiration

In October 2026 the Greater Chennai Corporation made four-stream segregation mandatory: wet in green, dry in blue, sanitary in red, domestic hazardous in black, with penalties for getting it wrong. The four bins are easy to understand. The hard part is the small daily decisions. Is a rinsed milk packet dry or wet? Is a diaper sanitary or dry? Where does a dead AA battery go? One wrong item can spoil a whole bag, and the household never finds out which item it was.

I wanted something that answers that question in the moment and then tells you, honestly, how you did over a week.

## What it does

Four Bins is a one-page waste log sized for a phone.

- Search the thing you are throwing away. There are 70 common household items in the list.
- Tap the bin you actually put it in. The page tells you straight away whether that was the right stream, and quotes the rule when it was not.
- At the end of the week it shows a diversion rate (the share of your waste that went into the green or blue stream, which are the two Chennai actually composts or recycles), the weight in each stream, a seven day chart, and the single item that cost you the most weight in the wrong bin.
- A share button draws a summary card so you can send it to the people you live with.

Everything stays in the browser. There is no account, no server, no analytics and no network call after the page loads.

## How I built it

Plain HTML, CSS and JavaScript. No framework, no build step, no dependencies, so the whole thing is four small files a judge can read in a few minutes.

- `data.js` holds the four streams and the item list as a plain object. Each item carries its bin, a rough weight in grams, and a note where the category is genuinely contested. The two source documents are listed in the app itself.
- `app.js` holds the state (localStorage), the week maths, the search, the bin sheet, the charts and the canvas share card.
- `styles.css` is the whole design, mobile first.

The rule data is the part I spent the most care on. Every verdict points back to the Corporation's own words: the 28 October 2026 press release for the four streams, and Schedule III of the GCC bye-laws for domestic hazardous waste.

## Challenges

- **Making a verdict defensible.** An app that says "wrong bin" has to be right. I kept the item list to things the two documents actually settle, and where a category is contested I say so in a note rather than pretending there is one answer.
- **Honest numbers without asking people to weigh their trash.** Nobody is going to put a milk packet on a kitchen scale. Each item carries a rough per-item weight, the app says these are estimates, and the week is presented as directionally right rather than precise.
- **Keeping it small.** The temptation was to add accounts, photos and a backend. All of that would have made the thing fail in front of a judge for no gain to the person using it.

## What I learned

The interesting part of segregation is not the four bins, it is the twenty ambiguous items that decide whether a bag is recyclable. A tool that tells you which of those you personally get wrong is more useful than a poster of the four colours.

## What's next

- Camera recognition of an item, using the same rules data underneath, so the search step becomes a photo.
- Month and year views, so a household can see whether a change stuck.
- A reminder when the hazardous collection day comes round.
- A larger item list, with the ambiguous cases expanded first.

## Theme paragraph: the waste problem and how it is measured

**The problem.** Chennai's dry waste stream is contaminated by wet food waste and by domestic hazardous items that should never enter it, which drags recyclables down to landfill and puts batteries, bulbs and e-waste into the general stream. The Corporation can mandate four streams, but the decision that breaks a bag is made at the kitchen bin by someone who is not sure where one item goes.

**How it is measured.** The app measures two numbers per household. The diversion rate is the weight logged into the green and blue streams divided by total weight logged, so a household that sorts correctly sees it rise. The misplaced weight is the weight of items whose recorded bin does not match the stream the rules assign, grouped by item, which names the specific habit to fix. A household that acts on the one item the app names should see its diversion rate move within two weeks, and that is the outcome the tool is built to produce.
