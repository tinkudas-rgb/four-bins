// Four Bins: waste data for Chennai households.
// Bin assignments follow the Greater Chennai Corporation four-stream rule
// (Solid Waste Management Rules, 2026) and Schedule III of the GCC Solid
// Waste Management Bye-Laws for domestic hazardous waste.
//
// Weights (g) are hand-set approximations by the author, not measurements and
// not from a published table. The interface shows them with a tilde.
// p is what to do before it goes out, x is what happens after collection.

const BINS = {
  wet: { key: "wet", name: "Wet", colour: "Green", blurb: "Food and biodegradable waste" },
  dry: { key: "dry", name: "Dry", colour: "Blue", blurb: "Paper, plastic, metal, glass and other recyclables" },
  sanitary: { key: "sanitary", name: "Sanitary", colour: "Red", blurb: "Diapers, sanitary napkins and similar, wrapped separately" },
  hazardous: { key: "hazardous", name: "Hazardous", colour: "Black", blurb: "Batteries, bulbs, e-waste, expired medicines and chemicals" },
};

// One short, citable line per stream.
const STREAM_RULES = {
  wet: "The four-stream rule puts food and biodegradable waste in the green bin.",
  dry: "Paper, plastic, metal, glass and other recyclables go in the blue bin.",
  sanitary: "Diapers and sanitary napkins are their own stream, wrapped separately before handover.",
  hazardous: "Batteries, bulbs, e-waste, expired medicines and chemicals are domestic hazardous waste, black bin."
};

const SOURCES = [
  {
    label: "Greater Chennai Corporation, press release 623, 28 October 2026",
    url: "https://www.chennaicorporation.gov.in/news/news_20261028_3.pdf",
    note: "Four mandatory streams: wet green, dry blue, sanitary red, domestic hazardous black, under the Solid Waste Management Rules, 2026."
  },
  {
    label: "GCC Solid Waste Management Bye-Laws, 2016 (draft), Schedule III",
    url: "https://chennaicorporation.gov.in/images/swm_bye_laws.pdf",
    note: "The draft bye-laws, and the only place the hazardous list is written out: batteries, CFLs, paints, pesticides, medicines, cosmetics, e-waste. The October 2026 notice is the current statement of the four streams."
  }
];

// The camera set: items that look unmistakably like themselves in a photo.
const SUPPORTED = [
  "Banana peel",
  "Tea leaves",
  "Egg shells",
  "Coconut shell",
  "Newspaper",
  "Cardboard box",
  "Plastic water bottle",
  "Milk packet",
  "Tetra pack",
  "Glass bottle",
  "Metal can",
  "Diaper",
  "AA battery",
  "Old mobile phone",
  "Charger",
  "CFL bulb",
  "Tube light",
  "Paint can",
  "Aerosol can"
];

// What happens after collection, by stream, when an item has no line of its own.
const BIN_NEXT = {
  wet: "Goes for composting or bio-methanation, so it never reaches a landfill.",
  dry: "Goes to a material recovery facility to be sorted for recycling.",
  sanitary: "Goes to landfill. It cannot be recycled, which is why it is kept separate and wrapped.",
  hazardous: "Goes to a special collection point for safe disposal, not to the ordinary truck."
};

// What to do before it goes out, by stream, when an item has no line of its own.
const BIN_PREP = {
  wet: "Drain the liquid and keep it out of plastic bags.",
  dry: "Rinse and dry it, and flatten boxes to save space.",
  sanitary: "Wrap it in paper and keep it apart from everything else.",
  hazardous: "Keep it dry and separate, and take it to the collection point rather than the bin."
};

const ITEMS = [
  { n: "Banana peel", a: "banana skin fruit", b: "wet", g: 20, p: "Keep it loose or in a paper bag, not tied inside a plastic cover.", x: "Composted or bio-methanated." },
  { n: "Vegetable peels", a: "onion skin potato peel carrot", b: "wet", g: 60, p: "Drain the water and keep it out of plastic bags.", x: "Composted or bio-methanated." },
  { n: "Fruit scraps", a: "apple core mango seed orange rind", b: "wet", g: 50, p: "Drain the liquid first.", x: "Composted or bio-methanated." },
  { n: "Leftover rice", a: "cooked rice food", b: "wet", g: 120, p: "Drain it and put it straight in the wet bin.", x: "Composted or bio-methanated." },
  { n: "Leftover food", a: "curry sambar plate waste", b: "wet", g: 150, p: "Strain the gravy and keep it out of its plastic packet.", x: "Composted or bio-methanated." },
  { n: "Tea leaves", a: "coffee grounds tea dust", b: "wet", g: 15, p: "Let it cool and drain the water.", x: "Composted." },
  { n: "Egg shells", a: "eggshell", b: "wet", g: 10, p: "Crush them so they break down faster.", x: "Composted." },
  { n: "Flowers", a: "pooja flowers garland", b: "wet", g: 40, p: "Remove the plastic or wire from the garland first.", x: "Composted." },
  { n: "Garden leaves", a: "fallen leaves plants pruning", b: "wet", g: 80, p: "Bag it loosely so it does not blow away.", x: "Composted." },
  { n: "Coconut shell", a: "coconut", b: "wet", g: 150, note: "Hard and slow to break down, but it is biodegradable.", p: "Break it into smaller pieces.", x: "Composted, though it takes months." },
  { n: "Fish and meat waste", a: "bones chicken fish", b: "wet", g: 100, p: "Drain it and hand it over daily; do not let it sit.", x: "Composted or bio-methanated." },
  { n: "Spoiled milk", a: "curd buttermilk", b: "wet", g: 250, p: "Pour it out and rinse the container into the dry bin.", x: "Bio-methanated with the rest of the wet waste." },
  { n: "Stale bread", a: "bun chapati roti", b: "wet", g: 40, p: "Keep it out of its plastic wrapper.", x: "Composted." },
  { n: "Food soiled paper", a: "tissue paper towel greasy", b: "wet", g: 10, note: "Only plain paper or tissue that is soiled with food. A coated or plastic-lined cup or wrapper is dry.", p: "Keep it out of the dry bin so it does not spoil the recyclables.", x: "Composted. Coated paper is not, which is why the condition matters." },
  { n: "Newspaper", a: "paper news", b: "dry", g: 100, p: "Keep it dry and stack it flat.", x: "Sorted at a recovery facility and sold for recycling." },
  { n: "Cardboard box", a: "carton packaging box", b: "dry", g: 300, p: "Flatten it and pull off the tape.", x: "Sorted at a recovery facility and recycled." },
  { n: "Paper bag", a: "paper cover", b: "dry", g: 20, p: "Keep it dry; a wet paper bag cannot be recycled.", x: "Recycled with the rest of the paper." },
  { n: "Books and magazines", a: "book magazine notebook", b: "dry", g: 300, p: "Give them away first if they are readable.", x: "Reused, or recycled as paper." },
  { n: "Plastic water bottle", a: "pet bottle water bottle", b: "dry", g: 20, p: "Empty it, rinse it, squeeze it flat, cap on.", x: "Sorted at a recovery facility and sold for recycling." },
  { n: "Milk packet", a: "milk cover plastic pouch", b: "dry", g: 10, note: "Only once it is empty and rinsed. If it still holds milk, empty that into the wet bin first.", p: "Rinse it and let it dry, or it spoils the rest of the dry waste.", x: "Sorted at a recovery facility, then recycled or sent for energy recovery." },
  { n: "Plastic carry bag", a: "plastic bag cover", b: "dry", g: 8, p: "Tie it into one bundle so it does not blow away.", x: "Sorted with the low-value plastics; often sent for energy recovery." },
  { n: "Chips packet", a: "multi layer plastic snack wrapper", b: "dry", g: 6, note: "Multi-layer plastic, not recyclable, but still dry waste. A clean foil or paper wrapper is dry for the same reason.", p: "Empty the crumbs and keep it dry.", x: "Landfill, or a cement kiln as fuel." },
  { n: "Tetra pack", a: "juice carton", b: "dry", g: 30, note: "Only once it is empty and rinsed.", p: "Rinse it, flatten it, and keep the straw out.", x: "Sent to a facility that separates the paper from the plastic and foil." },
  { n: "Glass bottle", a: "glass jar beer bottle", b: "dry", g: 350, p: "Rinse it and keep it separate so it does not cut anyone.", x: "Sorted and sent for glass recycling." },
  { n: "Metal can", a: "tin can soft drink", b: "dry", g: 40, p: "Rinse it and press it down if you can.", x: "Sorted and sold as scrap metal." },
  { n: "Aluminium foil", a: "foil wrap", b: "dry", g: 5, p: "Clean it and roll it into a ball so it does not blow away.", x: "Sorted with metals and recycled." },
  { n: "Old clothes", a: "shirt trouser cloth textile", b: "dry", g: 400, note: "Give away anything wearable first; textile waste is the last resort.", p: "Wash and bag them separately.", x: "Sorted for reuse, then textile recycling." },
  { n: "Bedsheet", a: "bed sheet towel linen", b: "dry", g: 600, note: "Give away anything usable first.", p: "Wash and bag it separately.", x: "Sorted for reuse or textile recycling." },
  { n: "Footwear", a: "chappal shoes slippers rubber", b: "dry", g: 500, p: "Tie the pair together so it stays one item.", x: "Sorted for reuse, then landfill." },
  { n: "Broken plastic bucket", a: "bucket mug plastic ware", b: "dry", g: 800, p: "Empty it and stack it so it takes less room.", x: "Sorted with the hard plastics for recycling." },
  { n: "Bubble wrap", a: "packing material ecommerce", b: "dry", g: 20, p: "Pop it and bag it so it does not blow away.", x: "Low-value plastic, usually sent for energy recovery." },
  { n: "Plastic toys", a: "toy", b: "dry", g: 200, p: "Remove the batteries first; they are hazardous.", x: "Sorted with hard plastics, or landfill." },
  { n: "Toothpaste tube", a: "paste tube", b: "dry", g: 20, p: "Squeeze it out and rinse it.", x: "Low-value plastic, usually energy recovery." },
  { n: "Shampoo bottle", a: "shampoo oil bottle hdpe", b: "dry", g: 60, p: "Empty and rinse it, cap on.", x: "Sorted with the hard plastics for recycling." },
  { n: "Steel utensils", a: "vessel pan tumblr", b: "dry", g: 200, note: "Give away or sell usable utensils first; they are not waste yet.", p: "Keep them separate so they are picked out as scrap.", x: "Sold as scrap metal and melted down." },
  { n: "Wooden piece", a: "wood plank furniture", b: "dry", g: 300, note: "Untreated wood is biodegradable, but bulky wood is handled as dry waste. Painted or treated wood is the case that makes it dry rather than wet.", p: "Break it down to a size that fits the collection.", x: "Sorted as dry waste; often used as fuel." },
  { n: "Broken ceramic plate", a: "ceramic crockery china", b: "dry", g: 400, note: "Inert waste, so it never composts and must stay out of the wet bin. It is not recycled either, which is why it is dry rather than a recyclable.", p: "Wrap the pieces so they do not cut anyone.", x: "Landfill, as ceramic is not recycled here." },
  { n: "Broken umbrella", a: "umbrella", b: "dry", g: 600, p: "Fold the fabric around the frame and tie it.", x: "Sorted as dry waste; the metal ribs go for scrap." },
  { n: "Pen", a: "ballpoint pen", b: "dry", g: 5, x: "Landfill." },
  { n: "Plastic chair", a: "chair furniture", b: "dry", g: 1200, x: "Sorted with hard plastics, or landfill." },
  { n: "Sanitary napkin", a: "pad sanitary", b: "sanitary", g: 10, p: "Wrap it in paper and keep it away from the dry bin.", x: "Landfill. It cannot be recycled." },
  { n: "Diaper", a: "nappy pampers", b: "sanitary", g: 60, p: "Wrap it and keep it apart from everything else.", x: "Landfill. It cannot be recycled." },
  { n: "Tampon", a: "tampon", b: "sanitary", g: 5, p: "Wrap it before it goes out.", x: "Landfill." },
  { n: "Condom", a: "condom", b: "sanitary", g: 3, p: "Wrap it before it goes out.", x: "Landfill." },
  { n: "Used bandage", a: "bandaid plaster dressing", b: "sanitary", g: 5, p: "Wrap it separately from the dry waste.", x: "Landfill." },
  { n: "Used mask", a: "face mask", b: "sanitary", g: 4, note: "Only if it has been worn. A clean unused mask is dry waste.", p: "Wrap it separately like other sanitary waste.", x: "Landfill." },
  { n: "AA battery", a: "battery cell torch battery", b: "hazardous", g: 25, p: "Tape the ends or bag them so they do not short against each other.", x: "Taken to a hazardous collection point for safe disposal." },
  { n: "Button cell", a: "watch battery coin cell", b: "hazardous", g: 3, p: "Tape both faces; these short easily.", x: "Taken to a hazardous collection point." },
  { n: "Old mobile phone", a: "phone mobile smartphone", b: "hazardous", g: 180, p: "Wipe your data, remove the SIM and keep the battery in place.", x: "E-waste recycling, or a brand take-back scheme." },
  { n: "Charger", a: "adapter cable charger", b: "hazardous", g: 80, p: "Coil it and keep it out of the dry bin.", x: "E-waste recycling, where the copper and plastics are recovered." },
  { n: "Earphones", a: "headphone earphone", b: "hazardous", g: 20, p: "Keep them separate; small e-waste gets lost in a mixed bag.", x: "E-waste recycling." },
  { n: "Old remote", a: "remote control", b: "hazardous", g: 100, p: "Take the batteries out first.", x: "E-waste recycling." },
  { n: "Calculator", a: "calculator", b: "hazardous", g: 150, x: "E-waste recycling." },
  { n: "Laptop battery", a: "lithium battery laptop", b: "hazardous", g: 300, note: "Swollen or damaged batteries are a fire risk; do not put them in a mixed bag.", p: "Tape the terminals and keep it away from heat.", x: "Taken to an e-waste collection point." },
  { n: "CFL bulb", a: "cfl bulb lamp", b: "hazardous", g: 100, note: "Contains mercury.", p: "Keep it unbroken and separate from glass you are recycling.", x: "Taken to a hazardous collection point." },
  { n: "Tube light", a: "tubelight fluorescent", b: "hazardous", g: 200, note: "Contains mercury.", p: "Keep it unbroken and separate.", x: "Taken to a hazardous collection point." },
  { n: "LED bulb", a: "led bulb", b: "hazardous", g: 60, note: "E-waste rather than plain glass because of the driver inside. It is the one bulb where the call is arguable, and the rule here is to keep it out of the dry bin.", p: "Keep it whole and out of the dry bin.", x: "Taken to an e-waste collection point." },
  { n: "Mercury thermometer", a: "thermometer mercury", b: "hazardous", g: 15, p: "Keep it unbroken; if it breaks, do not sweep it with your hands.", x: "Taken to a hazardous collection point." },
  { n: "Expired tablets", a: "medicine tablets expired", b: "hazardous", g: 10, p: "Keep them in the strip or bottle so they are not loose.", x: "Taken to a hazardous collection point, not flushed or binned." },
  { n: "Expired syrup", a: "medicine bottle syrup", b: "hazardous", g: 200, p: "Keep the bottle closed.", x: "Taken to a hazardous collection point." },
  { n: "Paint can", a: "paint tin", b: "hazardous", g: 400, p: "Let any leftover paint dry out, then keep the can closed.", x: "Taken to a hazardous collection point." },
  { n: "Pesticide can", a: "pesticide insecticide", b: "hazardous", g: 300, p: "Keep it closed and away from food waste.", x: "Taken to a hazardous collection point." },
  { n: "Aerosol can", a: "spray can deodorant", b: "hazardous", g: 150, note: "Schedule III names aerosol cans as domestic hazardous waste. A fully empty, unpunctured can is the only case a collector might take as dry.", p: "Make sure it is empty and do not puncture it.", x: "Taken to a hazardous collection point." },
  { n: "Nail polish", a: "nail paint", b: "hazardous", g: 30, p: "Keep the bottle closed.", x: "Taken to a hazardous collection point." },
  { n: "Mosquito repellent refill", a: "repellent liquid vaporiser", b: "hazardous", g: 100, p: "Keep it closed; it is a pesticide.", x: "Taken to a hazardous collection point." },
  { n: "Shoe polish", a: "polish wax", b: "hazardous", g: 60, x: "Taken to a hazardous collection point." },
  { n: "Used syringe", a: "needle syringe injection", b: "hazardous", g: 5, p: "Keep it capped and separate so nobody is pricked.", x: "Taken to a hazardous collection point, never loose in a bag." },
  { n: "Printer cartridge", a: "ink cartridge toner", b: "hazardous", g: 100, p: "Bag it so the ink does not leak onto other waste.", x: "E-waste recycling." },
  { n: "Old cosmetics", a: "cosmetic makeup cream", b: "hazardous", g: 50, note: "Schedule III of the bye-laws names cosmetic items as domestic hazardous waste.", p: "Keep the container closed.", x: "Taken to a hazardous collection point." },
  { n: "Glue tube", a: "adhesive glue fevicol", b: "hazardous", g: 30, p: "Keep it closed.", x: "Taken to a hazardous collection point." },
  { n: "Rat poison", a: "poison pesticide bait", b: "hazardous", g: 50, p: "Keep it closed and well away from food waste.", x: "Taken to a hazardous collection point." },
];

// Prep and destination, keyed by item name, built from the list above.
const ITEM_DETAIL = {};
for (const item of ITEMS) {
  ITEM_DETAIL[item.n] = { prep: item.p || BIN_PREP[item.b], next: item.x || BIN_NEXT[item.b] };
}

function searchItems(query) {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const words = q.split(/\s+/);
  const scored = [];
  for (const item of ITEMS) {
    const hay = (item.n + " " + (item.a || "")).toLowerCase();
    let score = 0;
    for (const w of words) if (hay.includes(w)) score += 1;
    if (score === words.length) {
      if (item.n.toLowerCase().startsWith(q)) score += 2;
      scored.push({ item, score });
    }
  }
  scored.sort((x, y) => y.score - x.score || x.item.n.length - y.item.n.length);
  return scored.slice(0, 8).map((s) => s.item);
}

function itemById(id) {
  return ITEMS.find((i) => i.n === id) || null;
}
