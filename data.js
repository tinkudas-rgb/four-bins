// Four Bins: waste data for Chennai households.
// Bin assignments follow the Greater Chennai Corporation four-stream rule
// (Solid Waste Management Rules, 2026) and Schedule III of the GCC Solid
// Waste Management Bye-Laws for domestic hazardous waste.
// Weights are rough per-item estimates, in grams, so the week adds up to
// something honest rather than exact.

const BINS = {
  wet: {
    key: "wet",
    name: "Wet",
    colour: "Green",
    blurb: "Food and biodegradable waste"
  },
  dry: {
    key: "dry",
    name: "Dry",
    colour: "Blue",
    blurb: "Paper, plastic, metal, glass and other recyclables"
  },
  sanitary: {
    key: "sanitary",
    name: "Sanitary",
    colour: "Red",
    blurb: "Diapers, sanitary napkins and similar, wrapped separately"
  },
  hazardous: {
    key: "hazardous",
    name: "Hazardous",
    colour: "Black",
    blurb: "Batteries, bulbs, e-waste, expired medicines and chemicals"
  }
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
    label: "GCC Solid Waste Management Bye-Laws, Schedule III",
    url: "https://chennaicorporation.gov.in/images/swm_bye_laws.pdf",
    note: "Illustrative list of domestic hazardous waste: batteries, CFLs, paints, pesticides, medicines, cosmetics, e-waste."
  }
];


// The camera's supported set: items that look unmistakably like themselves in a
// photo. Ambiguous things (foil, flexible wrappers, clothes, footwear, sanitary
// pads, earphones) are deliberately left out, because a photo of them could be
// several different objects. Anything outside this list falls back to search.
const SUPPORTED = [
  "Plastic water bottle",
  "Glass bottle",
  "Metal can",
  "Newspaper",
  "Cardboard box",
  "Milk packet",
  "Tetra pack",
  "Banana peel",
  "Egg shells",
  "Tea leaves",
  "Coconut shell",
  "AA battery",
  "CFL bulb",
  "Tube light",
  "Old mobile phone",
  "Charger",
  "Diaper",
  "Paint can",
  "Aerosol can"
];

// What happens after collection, by stream. Used by search results and by the
// camera card when the model does not supply its own line.
const BIN_NEXT = {
  wet: "Goes for composting or bio-methanation, so it never reaches a landfill.",
  dry: "Goes to a material recovery facility to be sorted for recycling.",
  sanitary: "Goes to landfill. It cannot be recycled, which is why it is kept separate and wrapped.",
  hazardous: "Goes to a special collection point for safe disposal, not to the ordinary truck."
};

// What to do before it goes out, by stream, used when an item has no note.
const BIN_PREP = {
  wet: "Drain the liquid and keep it out of plastic bags.",
  dry: "Rinse and dry it, and flatten boxes to save space.",
  sanitary: "Wrap it in paper and keep it apart from everything else.",
  hazardous: "Keep it dry and separate, and take it to the collection point rather than the bin."
};


// Prep and destination for every item the camera supports, and for the
// common search items. Prep is what to do before it goes out; next is what
// happens to it after collection. Both are plain sentences on purpose.
const ITEM_DETAIL = {
  "Banana peel": { prep: "Keep it loose or in a paper bag, not tied inside a plastic cover.", next: "Composted or bio-methanated." },
  "Vegetable peels": { prep: "Drain the water and keep it out of plastic bags.", next: "Composted or bio-methanated." },
  "Fruit scraps": { prep: "Drain the liquid first.", next: "Composted or bio-methanated." },
  "Leftover food": { prep: "Strain the gravy and keep it out of its plastic packet.", next: "Composted or bio-methanated." },
  "Leftover rice": { prep: "Drain it and put it straight in the wet bin.", next: "Composted or bio-methanated." },
  "Tea leaves": { prep: "Let it cool and drain the water.", next: "Composted." },
  "Egg shells": { prep: "Crush them so they break down faster.", next: "Composted." },
  "Coconut shell": { prep: "Break it into smaller pieces.", next: "Composted, though it takes months." },
  "Newspaper": { prep: "Keep it dry and stack it flat.", next: "Sorted at a recovery facility and sold for recycling." },
  "Cardboard box": { prep: "Flatten it and remove the tape.", next: "Sorted at a recovery facility and recycled." },
  "Plastic water bottle": { prep: "Empty it, rinse it, squeeze it flat, cap on.", next: "Sorted at a recovery facility and sold for recycling." },
  "Milk packet": { prep: "Rinse it and let it dry, or it spoils the rest of the dry waste.", next: "Sorted at a recovery facility, then recycled or sent for energy recovery." },
  "Chips packet": { prep: "Empty the crumbs and keep it dry.", next: "Not recyclable. It goes to landfill or to a cement kiln as fuel." },
  "Tetra pack": { prep: "Rinse it, flatten it, keep the straw out.", next: "Sent to a facility that separates the paper from the plastic and foil." },
  "Glass bottle": { prep: "Rinse it and keep it separate so it does not cut anyone.", next: "Sorted and sent for glass recycling." },
  "Metal can": { prep: "Rinse it and press it down if you can.", next: "Sorted and sold as scrap metal." },
  "Aluminium foil": { prep: "Clean it and roll it into a ball so it does not blow away.", next: "Sorted with metals and recycled." },
  "Old clothes": { prep: "Wash and bag them separately; they are worth giving away first.", next: "Sorted for reuse or textile recycling." },
  "Footwear": { prep: "Tie the pair together so it stays one item.", next: "Sorted for reuse or landfill." },
  "Sanitary napkin": { prep: "Wrap it in paper and keep it away from the dry bin.", next: "Landfill. It cannot be recycled." },
  "Diaper": { prep: "Wrap it and keep it apart from everything else.", next: "Landfill. It cannot be recycled." },
  "AA battery": { prep: "Tape the ends or bag them so they do not short against each other.", next: "Taken to a hazardous collection point for safe disposal." },
  "CFL bulb": { prep: "Keep it unbroken; it contains mercury.", next: "Taken to a hazardous collection point." },
  "Tube light": { prep: "Keep it unbroken and separate from glass you are recycling.", next: "Taken to a hazardous collection point." },
  "Charger": { prep: "Coil it and keep it out of the dry bin.", next: "E-waste recycling, where the copper and plastics are recovered." },
  "Earphones": { prep: "Keep them separate; small e-waste gets lost in a mixed bag.", next: "E-waste recycling." },
  "Old mobile phone": { prep: "Wipe your data, remove the SIM and keep the battery in place.", next: "E-waste recycling, or a take-back scheme if the brand has one." },
  "Expired tablets": { prep: "Keep them in the strip or bottle so they are not loose.", next: "Taken to a hazardous collection point, not flushed or binned." },
  "Paint can": { prep: "Let any leftover paint dry out, then keep the can closed.", next: "Taken to a hazardous collection point." },
  "Aerosol can": { prep: "Make sure it is empty and do not puncture it.", next: "Taken to a hazardous collection point." }
};

// Weights (g) are hand-set approximations by the author, not measurements and
// not from a published table. The interface shows them with a tilde.
// n: name, a: aliases for search, b: bin, g: rough grams per item, note: optional
const ITEMS = [
  // Wet, green
  { n: "Banana peel", a: "banana skin fruit", b: "wet", g: 20 },
  { n: "Vegetable peels", a: "onion skin potato peel carrot", b: "wet", g: 60 },
  { n: "Fruit scraps", a: "apple core mango seed orange rind", b: "wet", g: 50 },
  { n: "Leftover rice", a: "cooked rice food", b: "wet", g: 120 },
  { n: "Leftover food", a: "curry sambar plate waste", b: "wet", g: 150 },
  { n: "Tea leaves", a: "coffee grounds tea dust", b: "wet", g: 15 },
  { n: "Egg shells", a: "eggshell", b: "wet", g: 10 },
  { n: "Flowers", a: "pooja flowers garland", b: "wet", g: 40 },
  { n: "Garden leaves", a: "fallen leaves plants pruning", b: "wet", g: 80 },
  { n: "Coconut shell", a: "coconut", b: "wet", g: 150 },
  { n: "Fish and meat waste", a: "bones chicken fish", b: "wet", g: 100 },
  { n: "Spoiled milk", a: "curd buttermilk", b: "wet", g: 250 },
  { n: "Stale bread", a: "bun chapati roti", b: "wet", g: 40 },
  { n: "Food soiled paper", a: "tissue paper towel greasy", b: "wet", g: 10, note: "Biodegradable once it is food soiled." },

  // Dry, blue
  { n: "Newspaper", a: "paper news", b: "dry", g: 200 },
  { n: "Cardboard box", a: "carton packaging box", b: "dry", g: 300 },
  { n: "Paper bag", a: "paper cover", b: "dry", g: 20 },
  { n: "Books and magazines", a: "book magazine notebook", b: "dry", g: 300 },
  { n: "Plastic water bottle", a: "pet bottle water bottle", b: "dry", g: 25 },
  { n: "Milk packet", a: "milk cover plastic pouch", b: "dry", g: 10, note: "Rinse it and let it dry so it does not spoil the rest." },
  { n: "Plastic carry bag", a: "plastic bag cover", b: "dry", g: 8 },
  { n: "Chips packet", a: "multi layer plastic snack wrapper", b: "dry", g: 6, note: "Not recyclable, but it still belongs in the dry stream." },
  { n: "Tetra pack", a: "juice carton", b: "dry", g: 30, note: "Rinse before you put it out." },
  { n: "Glass bottle", a: "glass jar beer bottle", b: "dry", g: 350 },
  { n: "Metal can", a: "tin can soft drink", b: "dry", g: 40 },
  { n: "Aluminium foil", a: "foil wrap", b: "dry", g: 5 },
  { n: "Old clothes", a: "shirt trouser cloth textile", b: "dry", g: 400 },
  { n: "Bedsheet", a: "bed sheet towel linen", b: "dry", g: 600 },
  { n: "Footwear", a: "chappal shoes slippers", b: "dry", g: 500 },
  { n: "Broken plastic bucket", a: "bucket mug plastic ware", b: "dry", g: 800 },
  { n: "Bubble wrap", a: "packing material ecommerce", b: "dry", g: 20 },
  { n: "Plastic toys", a: "toy", b: "dry", g: 200 },
  { n: "Toothpaste tube", a: "paste tube", b: "dry", g: 20 },
  { n: "Shampoo bottle", a: "shampoo oil bottle hdpe", b: "dry", g: 60 },
  { n: "Steel utensils", a: "vessel pan tumblr", b: "dry", g: 200 },
  { n: "Rubber slippers", a: "rubber", b: "dry", g: 250 },
  { n: "Wooden piece", a: "wood plank furniture", b: "dry", g: 300 },
  { n: "Broken ceramic plate", a: "ceramic crockery china", b: "dry", g: 400, note: "Inert waste, keep it out of the wet bin." },
  { n: "Broken umbrella", a: "umbrella", b: "dry", g: 600 },
  { n: "Pen", a: "ballpoint pen", b: "dry", g: 5 },
  { n: "Plastic chair", a: "chair furniture", b: "dry", g: 1200 },

  // Sanitary, red
  { n: "Sanitary napkin", a: "pad sanitary", b: "sanitary", g: 10, note: "Wrap it in paper before it goes out." },
  { n: "Diaper", a: "nappy pampers", b: "sanitary", g: 60, note: "Wrap it and keep it away from the dry bin." },
  { n: "Tampon", a: "tampon", b: "sanitary", g: 5 },
  { n: "Condom", a: "condom", b: "sanitary", g: 3 },
  { n: "Used bandage", a: "bandaid plaster dressing", b: "sanitary", g: 5 },
  { n: "Used mask", a: "face mask", b: "sanitary", g: 4, note: "Wrap it separately like other sanitary waste." },

  // Hazardous, black
  { n: "AA battery", a: "battery cell torch battery", b: "hazardous", g: 25 },
  { n: "Button cell", a: "watch battery coin cell", b: "hazardous", g: 3 },
  { n: "Old mobile phone", a: "phone mobile smartphone", b: "hazardous", g: 180 },
  { n: "Charger", a: "adapter cable charger", b: "hazardous", g: 80 },
  { n: "Earphones", a: "headphone earphone", b: "hazardous", g: 20 },
  { n: "Old remote", a: "remote control", b: "hazardous", g: 100 },
  { n: "Calculator", a: "calculator", b: "hazardous", g: 150 },
  { n: "Laptop battery", a: "lithium battery laptop", b: "hazardous", g: 300 },
  { n: "CFL bulb", a: "cfl bulb lamp", b: "hazardous", g: 100 },
  { n: "Tube light", a: "tubelight fluorescent", b: "hazardous", g: 200 },
  { n: "LED bulb", a: "led bulb", b: "hazardous", g: 60 },
  { n: "Mercury thermometer", a: "thermometer mercury", b: "hazardous", g: 15 },
  { n: "Expired tablets", a: "medicine tablets expired", b: "hazardous", g: 10 },
  { n: "Expired syrup", a: "medicine bottle syrup", b: "hazardous", g: 200 },
  { n: "Paint can", a: "paint tin", b: "hazardous", g: 400 },
  { n: "Pesticide can", a: "pesticide insecticide", b: "hazardous", g: 300 },
  { n: "Aerosol can", a: "spray can deodorant", b: "hazardous", g: 150 },
  { n: "Nail polish", a: "nail paint", b: "hazardous", g: 30 },
  { n: "Mosquito repellent refill", a: "repellent liquid vaporiser", b: "hazardous", g: 100 },
  { n: "Shoe polish", a: "polish wax", b: "hazardous", g: 60 },
  { n: "Used syringe", a: "needle syringe injection", b: "hazardous", g: 5, note: "Keep it capped and separate." },
  { n: "Printer cartridge", a: "ink cartridge toner", b: "hazardous", g: 100 },
  { n: "Old cosmetics", a: "cosmetic makeup cream", b: "hazardous", g: 50 },
  { n: "Glue tube", a: "adhesive glue fevicol", b: "hazardous", g: 30 },
  { n: "Rat poison", a: "poison pesticide bait", b: "hazardous", g: 50 }
];

// Search: name and aliases, case and space insensitive.
function searchItems(query) {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const words = q.split(/\s+/);
  const scored = [];
  for (const item of ITEMS) {
    const hay = (item.n + " " + (item.a || "")).toLowerCase();
    let score = 0;
    for (const w of words) {
      if (hay.includes(w)) score += 1;
    }
    if (score === words.length) {
      // Prefer a name that starts with the query.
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
