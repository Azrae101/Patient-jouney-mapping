// All content lives here. Edit text in this file, not in the HTML.
// Factual basis: notes.txt (transcribed physical journey map) + facts Clara added on 9 Dec 2026.
const CONFIG = {
  showName: true, // consent decision: set to false to stay anonymous
  name: "Clara Holst",
};

const META = {
  title: "Two paths through mono",
  subtitle:
    "In October 2021 I was treated for infectious mononucleosis (mono) in Denmark, first by my GP and then at Odense University Hospital.",
  who: "Me, 17 years old",
  where: "My GP, then Odense Universitetshospital (OUH)",
  when: "11–18 October 2021 and the winter after",
  method: "Journey mapping (van Boeijen et al., 2020), from memory",
};

// The core contrast of the map (headline strip under the title).
const CONTRAST = {
  actual: {
    label: "What happened",
    title: "A passive observer",
    points: [
      "Waiting, in the waiting room and in bed",
      "Having little say in what happened to me",
      "At times feeling like a burden",
      "Almost nothing meaningful to do",
      "Sent home with no follow-up plan",
    ],
  },
  future: {
    label: "What could have happened",
    title: "An active participant",
    points: [
      "Knowing what comes next",
      "Small choices that are mine, even in bed",
      "Something to do that I care about",
      "Feeling involved, not only observed",
      "Prepared and supported after discharge",
    ],
  },
};

// Column widths (relative). Index = column. Only days with notes are shown.
const COLW = [1.05, 1.55, 1.15, 1.05, 1.2, 1.05, 1.35, 1.2, 1.2];

const STAGES = [
  { n: 1, name: "Sore throat", from: 0, to: 0 },
  { n: 2, name: "Doctor's appointment", from: 1, to: 1 },
  { n: 3, name: "Home again", from: 2, to: 2 },
  { n: 4, name: "Hospitalised at OUH", from: 3, to: 5 },
  { n: 5, name: "Recovery at home", from: 6, to: 8 },
];

// One entry per calendar column.
// actual.text  = what happened and how I felt (the illness is part of this)
// actual.care  = what the care or healthcare system could have done better (only where it applies)
// future.text  = the experience I would have wanted, written as an experience, not a product list
const COLS = [
  {
    wd: "Mon", d: "11", m: "Oct", chip: "birthday",
    actual: {
      n: 1,
      text: "My birthday, with a sore throat that kept getting worse. I still worked a cashier shift from 16 to 18 and could not eat much of the birthday dinner.",
      touched: "None myself. My parents booked the doctor.",
    },
    future: {
      text: "An early check before the appointment, so I am not just waiting it out. Soft, cold food that still tastes good, and something cool for my throat at night.",
      tags: ["touch", "taste"],
    },
  },
  {
    wd: "Tue", d: "12", m: "Oct", chip: "GP",
    actual: {
      n: 2,
      text: "A nurse checked my throat and measured the infection, then a doctor came in and did the same. Only yoghurt, soup and mælkesnitte (a Danish milk-slice cake) went down. Very tired, not even hungry. My parents comforted me.",
      care: "They seemed overly surprised by my infection levels, which scared me. I got no clear answers.",
      touched: "The wooden stick on my tongue, the chair, the room, my parents at reception.",
    },
    future: {
      text: "One person explains my results with a simple chart, so I understand what is happening and what comes next. A smooth, lightly flavoured tongue depressor instead of the wooden stick.",
      tags: ["sight", "taste", "touch"],
    },
  },
  {
    wd: "", d: "13–14", m: "Oct", // Wednesday and Thursday
    actual: {
      n: 3,
      text: "I stayed home for a few days after the doctor's appointment, in case I could get better on my own over time. But my health got worse, until I could no longer swallow any food or even water. So I had to be admitted to the hospital, to get an IV drip with water and receive medicine.",
      body: "I couldn't feel hungry, just tired.", // interoception: the felt sense of the body's inner state
      touched: "",
    },
    future: {
      text: "I have clear criteria for when it is necessary, or at least a good idea, to go to the hospital.",
      tags: ["sight"],
    },
  },
  {
    wd: "Fri", d: "15", m: "Oct", chip: "admitted",
    actual: {
      n: 4,
      text: "Admitted to OUH. A few hours in the waiting room, then a rolling bed, a blood test and an IV. The staff were nice, but I felt sick.",
      touched: "Blood test, IV, explaining how I felt to the nurse.",
    },
    future: {
      text: "At admission someone tells me what the next days will look like, and I get the Comfort Kit. I set it up myself.",
      kit: true,
      tags: ["sight", "hearing"],
    },
  },
  {
    wd: "Sat", d: "16", m: "Oct",
    actual: {
      n: 5,
      text: "I could not do anything and could not sleep. A very quiet room with only German or boring Danish TV. I was watching my own stay instead of taking part in it, and at times I felt like a burden.",
      care: "I had no say in decisions.",
      touched: "Daily blood test, IV and medicine.",
    },
    future: {
      text: "My body still cannot do much, but I choose: my own music, a TV with real options, a game when I have the energy, the light dimmed when I want to sleep.",
      kit: true,
      tags: ["hearing", "sight", "touch"],
    },
  },
  {
    wd: "Sun", d: "17", m: "Oct",
    actual: {
      n: 6,
      text: "Slowly feeling a bit better and getting used to the IV. Family visiting. A wine gum to suck on, but not to swallow.",
      touched: "Bed, duvet, pillow, the daily blood test.",
    },
    future: {
      text: "The schedule screen shows when the next blood test, meal and visit come, so I can prepare. Numbing cream before the needle, and an ice lolly.",
      kit: true,
      tags: ["sight", "touch", "taste"],
    },
  },
  {
    wd: "Mon", d: "18", m: "Oct", chip: "home",
    actual: {
      n: 7,
      text: "Discharged. Better already from being out of the hospital, and no more needles. Back in my own bed. I was told not to drink alcohol for six months, and that fatigue, a sore throat, and trouble swallowing or with my voice could last for months.",
      care: "No follow-up appointment was planned.",
      touched: "My own bed.",
    },
    future: {
      text: "I leave with a clear recovery plan: what to expect, for how long, what to watch out for, and a follow-up appointment in the calendar.",
      tags: ["sight"],
    },
  },
  {
    wd: "Autumn", d: "break", m: "",
    actual: {
      n: 8,
      text: "Resting for the rest of the autumn break. Playing Stardew Valley on my laptop instead of only watching TV half asleep lifted my mood. I was doing something again. Smell and taste came back quickly, and oranges tasted amazing.",
      touched: "Stardew Valley on my laptop.",
    },
    future: {
      text: "Favourite tastes and smells planned in as they return. The feeling of doing something, which I only found here, is what the hospital stay was missing.",
      tags: ["smell", "taste"],
    },
  },
  {
    wd: "Through", d: "winter", m: "",
    actual: {
      n: 9,
      text: "Very tired throughout the winter, and sometimes it was hard to speak.",
      care: "No follow-up appointments and little contact after discharge. I had to work out my recovery on my own. The only estimate I got was “a few months”.",
      touched: "",
    },
    future: {
      text: "Planned check-ins and an easy way to ask questions. A recovery timeline where I track fatigue, food and my throat, so I can see progress and know when to ask for help.",
      tags: ["sight"],
    },
  },
];

// x is in column units: 0 = left edge of the first column, 9 = right edge of the last.
// y: +1 = very good, 0 = neutral, -1 = very bad. Shapes follow the drawn graph in my notes.
// label offsets (dx, dy, a) place the labels.
const CURVE_NOW = [
  { x: 0, y: 0.45 },
  { x: 0.5, y: 0.35, n: 1, label: "birthday, but ill", dx: 10, dy: 40, a: "start" },
  { x: 1.5, y: 0.1, n: 2, label: "scared, no energy", dy: 34 },
  { x: 2.5, y: 0.0, n: 3, label: "getting sicker", dy: 34 }, // 13–14 Oct at home: energy and health dropping
  { x: 3.4, y: 0.08, n: 4, label: "admitted", dx: -12, dy: 30, a: "end" },
  { x: 4.25, y: -0.85, n: 5, label: "can't do anything", dx: 16, dy: 22, a: "start" },
  { x: 5.5, y: -0.6, n: 6, label: "used to the IV", dy: 34 },
  { x: 6.5, y: -0.1, n: 7, label: "home, no more needles", dx: 14, dy: 34, a: "start" },
  { x: 7.5, y: 0.5, n: 8, label: "doing something again", dx: 14, dy: 40, a: "start" },
  { x: 8.5, y: 0.3, n: 9, label: "getting better", dy: 34 }, // through the winter
  { x: 9, y: 0.2 },
];

// Possible future: above the solid line before and during the appointment,
// flat just below neutral in hospital (no deep dip), rising steeply after.
const CURVE_NEXT = [
  { x: 0, y: 0.55 },
  { x: 0.5, y: 0.45, pin: "checked early", dx: -40, dy: -24, a: "start" },
  { x: 1.5, y: 0.45, pin: "I understand my results", dy: -26 },
  { x: 2.5, y: 0.42, pin: "symptoms to look out for", dy: -26 },
  { x: 3.4, y: 0.05, pin: "I know what's next", dx: -8, dy: -44, a: "end" },
  { x: 4.25, y: -0.12, pin: "I choose what I do", dy: -26 },
  { x: 5.5, y: -0.1, pin: "prepared for the needle", dy: -26 },
  { x: 6.5, y: 0.35, pin: "a plan to go home with", dy: -26 },
  { x: 7.5, y: 0.7 },
  { x: 9, y: 0.72, pin: "followed up, not alone", dx: -8, dy: -22, a: "end" }, // a little lower, so its label fits above the line
];

const CHART_NOTE =
  "I did not feel well due to the illness itself. This means that the possibilities for improving the experience are also limited, as not everything can become positive when experiencing a severe illness. Regardless of what healthcare professionals could have done differently, this would still have been a difficult experience.";

// How each sense felt, per column. Categories from my notes, not measurements.
// reduced = lost or weaker, uncomfortable = painful or scary, fine, returning
// Hearing was not really affected; I only had less energy to process sounds around me.
// 13–14 Oct (third value) is copied from 12 Oct: TODO Clara, check
const SENSES = [
  { name: "sight", states: ["uncomfortable", "uncomfortable", "uncomfortable", "fine", "fine", "fine", "fine", "fine", "fine"] },
  { name: "hearing", states: ["fine", "fine", "fine", "fine", "fine", "fine", "fine", "fine", "fine"] },
  { name: "smell", states: ["reduced", "reduced", "reduced", "reduced", "reduced", "reduced", "returning", "returning", "fine"] },
  { name: "taste", states: ["reduced", "reduced", "reduced", "reduced", "reduced", "reduced", "returning", "returning", "fine"] },
  { name: "touch", states: ["uncomfortable", "uncomfortable", "uncomfortable", "uncomfortable", "uncomfortable", "uncomfortable", "fine", "fine", "fine"] },
];

const WISHES = [
  { stage: "1 Sore throat", wish: "I wanted to eat, sleep, have energy and do my schoolwork.", but: "the illness itself was the problem. It limited my senses and made me fatigued." },
  { stage: "2 Doctor's appointment", wish: "I wanted to speak properly, go to school, eat, sleep and get clear answers from the doctor.", but: "the staff seemed overly surprised by my infection levels, which scared me." },
  { stage: "3 Home again", wish: "I wanted to be able to swallow food, water and medicine, and to know when to go to the hospital.", but: "nobody told me the criteria for when I should be admitted to the hospital." },
  { stage: "4 Hospitalised at OUH", wish: "I wanted some agency, to be able to do something. I felt I had lost all my autonomy: I could not do anything, and I could not sleep.", but: "mostly the reason for this was the fatigue caused by the disease. However, I would also have wanted more control over decisions. The room was very quiet, and the only thing to do was watch German or boring Danish TV. It was especially problematic that I couldn't really sleep, but I couldn't wake up the parent sleeping over (my mom or dad)." },
  { stage: "5 Recovery at home", wish: "I wanted to know how long it would take to fully recover.", but: "there was no follow-up afterwards, and the only estimate was “a few months of fatigue”. Moreover, the doctor recommended that I should not drink alcohol for the next 6 months. No other advice for recovery was given. In reality, I felt fatigued and had less energy for a few months over the winter, and on some days I had a sore throat, which made it slightly more difficult to speak clearly or made my voice sound different. It would have been nice to have some more guidance, and to know when to contact the doctor." },
];

// Comfort Kit analysis, approved 9 Dec 2026.
// relation = human-technology relation (Ihde/Verbeek, as in the mediation theory lecture)
// pit = Product Impact Tool quadrant and type of impact (Dorrestijn; productimpacttool.org)
const KIT = [
  {
    name: "Games &amp; TV",
    img: "images/kit/tv.png", // pixel picture, made from Comfort-kit-items/
    short: "Games &amp; TV",
    senses: "Sight, hearing, touch",
    relation: "Alterity",
    effect: "I interact with it. Invites doing something and making choices; inhibits passive waiting.",
    pit: "Before-the-eye: persuasion",
  },
  {
    name: "Headphones with own music",
    img: "images/kit/headphones.png", // pixel picture, made from Comfort-kit-items/
    short: "Own music",
    senses: "Hearing",
    relation: "Embodied",
    effect: "They become part of how I hear. Invites rest; inhibits the empty quiet. Music can support wellbeing in children’s hospitals, though Kuuse et al. (2023) review live music.",
    pit: "To-the-hand: embodied technology",
  },
  {
    name: "Schedule screen",
    img: "images/kit/schedule.png", // pixel picture, made from Comfort-kit-items/
    short: "My schedule",
    senses: "Sight",
    relation: "Hermeneutic",
    effect: "I read my day from it. Invites preparing for tests, meals and visits; inhibits surprise.",
    pit: "Before-the-eye: guidance",
  },
  {
    name: "Sleep mask",
    img: "images/kit/sleep-mask.png", // pixel picture, made from Comfort-kit-items/
    short: "Sleep mask",
    senses: "Sight, touch",
    relation: "Background",
    effect: "Makes the ward dark around me without my noticing it. Invites sleep, the thing I lost most; inhibits light.",
    pit: "To-the-hand: embodied technology",
  },
  {
    name: "Flavoured ice lollies",
    img: "images/kit/ice-lollies.png", // pixel picture, made from Comfort-kit-items/
    short: "Ice lollies",
    senses: "Taste, touch",
    relation: "Alterity",
    effect: "My attention is on the lolly itself. Cold and taste work directly on a sore throat. Invites eating and drinking. A design idea, not a tested claim.",
    pit: "To-the-hand: subliminal affect",
  },
  {
    name: "Numbing cream",
    img: "images/kit/numbing-cream.png", // pixel picture, made from Comfort-kit-items/
    short: "Numbing cream",
    senses: "Touch",
    relation: "Background",
    effect: "Works without being noticed. Inhibits needle pain. A design idea, not a tested claim.",
    pit: "Behind-the-back: background conditions",
  },
];

// AI-use disclosure, printed in the notes strip.
const SITE_URL = "https://azrae101.github.io/Patient-jouney-mapping/";
const AI_NOTE = `AI use: the website (layout, code and text editing) was made with Claude (Anthropic), an AI assistant, prompted step by step through conversation. It did not do anything independently; every change came from my prompts. The experiences, notes and decisions are my own, and the pixel art is either from Stardew Valley (© ConcernedApe) or inspired by it.`;

// Notes printed under the table.
const KIT_NOTES = [
  "The relations follow mediation theory as Sturge et al. (2025) apply it to healthcare environments.",
  "Side effects (behind-the-back): screens can keep a tired patient awake, so they need an easy off switch.",
  "Most of the influence is weak and visible, invitations I can take or leave: persuasive rather than coercive in the terms of Tromp et al. (2011).",
];

// APA 7. Sorted alphabetically. Check items marked in the to-do checklist by hand.
const REFERENCES = [
  "Dorrestijn, S., & Eggink, W. (2014). <i>Product Impact Tool workshop: Mastering affect and effect in human-product relations</i>. 9th International Conference on Design &amp; Emotion: The Colors of Care, Bogotá, Colombia.",
  "Frankel, L., Houle, A., Vasut, C., McCauley, L., King, M., Hipolito, K., Wasiak, M., Clark, D., &amp; Bamber, A. (2023). <i>Sense-It!: Insights into multisensory design</i>. eCampusOntario Pressbooks. https://ecampusontario.pressbooks.pub/sensoryaspectsofdesign/",
  "Kuuse, A.-K., Paulander, A.-S., &amp; Eulau, L. (2023). Characteristics and impacts of live music interventions on health and wellbeing for children, families, and health care professionals in paediatric hospitals: A scoping review. <i>International Journal of Qualitative Studies on Health and Well-being, 18</i>(1), 2180859. https://doi.org/10.1080/17482631.2023.2180859",
  "Ludden, G. D. S., &amp; van Rompay, T. J. L. (2015). How does it feel? Exploring touch on different levels of product experience. <i>Journal of Engineering Design, 26</i>(4–6), 157–168. https://doi.org/10.1080/09544828.2015.1036011",
  "Pink, S., Fors, V., Lanzeni, D., Duque, M., Sumartojo, S., &amp; Strengers, Y. (2022). Approach. In <i>Design ethnography: Research, responsibilities, and futures</i> (pp. 1–21). Taylor &amp; Francis. https://doi.org/10.4324/9781003083665-1",
  "Sturge, J., Eggink, W., Martinez Gasca, O., Ludden, G., &amp; Annemans, M. (2025). Human-building-technology interactions in healthcare environments: A guiding analytical framework based on mediation theory. <i>HERD: Health Environments Research &amp; Design Journal</i>. https://doi.org/10.1177/19375867251332642",
  "Tromp, N., Hekkert, P., &amp; Verbeek, P.-P. (2011). Design for socially responsible behavior: A classification of influence based on intended user experience. <i>Design Issues, 27</i>(3), 3–19. https://doi.org/10.1162/DESI_a_00087",
  "van Boeijen, A., Daalhuizen, J., &amp; Zijlstra, J. (Eds.). (2020). <i>Delft design guide: Perspectives, models, approaches, methods</i> (Rev. ed.). BIS Publishers.",
  "Verbeek, P.-P. (2015). Beyond interaction: A short introduction to mediation theory. <i>Interactions, 22</i>(3), 26–31. https://doi.org/10.1145/2751314",
];

// ---- Game view (journey.html): the same days, walked through Odense Valley (valley.js),
// the pixel-art Odense from "Odense Valley.html". x, y are pixels in that world (5664 x 3040, 16 px tiles).
// "home" is a randomly chosen house, not where I actually lived (to protect personal information).
const GAME = {
  places: {
    home: { x: 3768, y: 1648, name: "Home*", nums: "1 3 7 8 9" },
    gp: { x: 2960, y: 1614, name: "My GP", nums: "2", badge: [2846, 1627] }, // the doctor's office door
    ouh: { x: 2256, y: 2526, name: "OUH", nums: "4 5 6", badge: [2036, 2543] }, // the main entrance
  },
  // door to door (reversed automatically for the way back). The game finds the actual path in the world,
  // preferring paths and roads, and never through a house, a tree or water.
  // Add points in between to make a route go a certain way.
  routes: {
    "home-gp": [[3768, 1648], [2960, 1614]],
    "home-ouh": [[3768, 1648], [2256, 2526]], // straight to the hospital, not past the doctor
  },
  // one entry per calendar column, same order as COLS
  days: [
    { at: "home", where: "At home", scene: "birthday" },
    { walk: ["home", "gp", "home"], where: "Home, to my GP in the city centre, and back", scene: "gp" },
    { at: "home", where: "At home, 13–14 October", scene: "sickbed" },
    // kit: the Comfort Kit items (picture names in images/kit/) in use that day, in the possible future
    { walk: ["home", "ouh"], where: "Home to Odense University Hospital", scene: "waiting", kit: ["tv", "headphones", "schedule", "sleep-mask", "ice-lollies", "numbing-cream"] }, // the day I get it
    { at: "ouh", where: "My room at OUH", scene: "ward", kit: ["headphones", "tv", "sleep-mask"] },
    { at: "ouh", where: "My room at OUH", scene: "visit", kit: ["schedule", "numbing-cream", "ice-lollies"] },
    { walk: ["ouh", "home"], where: "OUH, back home", scene: "ownbed" },
    { at: "home", where: "At home, autumn break", scene: "laptop" },
    { at: "home", where: "At home, through the winter", scene: "winter", winter: true },
  ],
  // Health and energy bars (images/HealthBar.png), 0 = empty, 1 = full. Same x units as the curves.
  // They show the illness itself, so they are the same in both journeys. Low and red in hospital;
  // after discharge health recovers first, energy stays low through the winter, and both are full at the end.
  bars: [
    { x: 0, health: 0.62, energy: 0.6 },
    { x: 0.5, health: 0.55, energy: 0.5 },
    { x: 1.5, health: 0.4, energy: 0.28 },
    { x: 2.4, health: 0.3, energy: 0.2 }, // 13–14 Oct at home: getting worse, until I could not swallow food or water
    { x: 2.85, health: 0.2, energy: 0.14 },
    { x: 3.4, health: 0.3, energy: 0.22 },
    { x: 4.25, health: 0.14, energy: 0.1 },
    { x: 5.5, health: 0.28, energy: 0.18 },
    { x: 6.5, health: 0.68, energy: 0.26 },
    { x: 7.5, health: 0.8, energy: 0.36 },
    { x: 8.4, health: 0.9, energy: 0.34 },
    { x: 9, health: 1, energy: 1 },
  ],
  // The possible future: the illness is the same, so the bars still drop in hospital, but less.
  // Numbing cream, cool food and a sleep mask mean less discomfort and better rest; something
  // meaningful to do and a recovery plan give more energy, and it comes back sooner.
  barsFuture: [
    { x: 0, health: 0.64, energy: 0.62 },
    { x: 0.5, health: 0.6, energy: 0.57 },
    { x: 1.5, health: 0.48, energy: 0.42 },
    { x: 2.5, health: 0.44, energy: 0.41 },
    { x: 3.4, health: 0.42, energy: 0.4 },
    { x: 4.25, health: 0.3, energy: 0.36 },
    { x: 5.5, health: 0.42, energy: 0.44 },
    { x: 6.5, health: 0.74, energy: 0.5 },
    { x: 7.5, health: 0.86, energy: 0.62 },
    { x: 8.4, health: 0.94, energy: 0.7 },
    { x: 9, health: 1, energy: 1 },
  ],
  homeNote: "* The home on the map is not where I lived: its location is made up to protect personal information.",
  stardew: "Stardew Valley is a farming and life-simulation computer game that allows players to build, explore, interact and make their own choices.",
};

// day of my illness for a calendar column: 11 October (my birthday, the first sick day) is day 1.
// Columns without a date (the autumn break, the winter) have no day number.
const FIRST_DAY = new Date(2021, 9, 11);
function dayNumber(c) {
  if (!/^\d+(–\d+)?$/.test(c.d)) return null;
  const m = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"].indexOf(c.m);
  return c.d.split("–").map((d) => Math.round((new Date(2021, m, +d) - FIRST_DAY) / 86400000) + 1).join("–");
}
