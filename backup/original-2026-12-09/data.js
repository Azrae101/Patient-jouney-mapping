// All content lives here. Edit text in this file, not in the HTML.
const CONFIG = {
  showName: true, // consent decision: set to false to stay anonymous
  name: "Clara Holst",
};

const META = {
  title: "Two paths through mono",
  subtitle:
    "Treatment for infectious mononucleosis in Denmark, 11 to 18 October 2021 and the months after. Read it as a calendar: the black line is what happened, the blue line is a possible future with small sensory changes, and the shaded gap between them is what design could change.",
  who: "Me, 17 years old",
  where: "GP in Denmark, then Odense Universitetshospital (OUH)",
  when: "11 October 2021, then the months after",
};

// Column widths (relative). Index = column. 13 and 14 Oct are skipped in the calendar.
const COLW = [1.15, 1.15, 1.2, 1.2, 1.2, 1.2, 1.4, 1.4];

const STAGES = [
  { n: 1, name: "Sore throat", from: 0, to: 0 },
  { n: 2, name: "Doctor's visit", from: 1, to: 1 },
  { n: 3, name: "Hospitalized at OUH", from: 2, to: 4 },
  { n: 4, name: "Recovery at home", from: 5, to: 7 },
];

// One entry per calendar column.
const COLS = [
  {
    wd: "Mon", d: "11", m: "Oct", chip: "birthday",
    actual: {
      n: 1,
      text: "Birthday, with a sore throat getting worse. I worked a cashier shift and could not eat the birthday dinner.",
      touched: "Nothing myself. My parents booked the doctor.",
    },
    future: {
      text: "A cooling neck wrap for the night, a guide to soft, cold food that still tastes good, and an early online check.",
      tags: ["touch", "taste", "sight"],
    },
  },
  {
    wd: "Tue", d: "12", m: "Oct", chip: "GP",
    actual: {
      n: 2,
      text: "Doctor's appointment. The infection was measured twice. Only yoghurt, soup and mælkesnitte went down. Too tired to be hungry.",
      touched: "Wooden stick on my tongue, the chair, the room, my parents at reception.",
    },
    future: {
      text: "One doctor and one simple chart of my results, and a smooth, lightly flavoured tongue depressor instead of the wooden stick.",
      tags: ["sight", "hearing", "taste", "touch"],
    },
  },
  {
    wd: "Fri", d: "15", m: "Oct", chip: "admitted",
    actual: {
      n: 3,
      text: "Admitted to OUH. Hours in the waiting room, then a rolling bed, a blood test and an IV. Nice staff, but I felt sick.",
      touched: "Blood test, IV, telling the nurse how I felt.",
    },
    future: {
      text: "The Comfort Kit is handed over at admission: schedule screen, headphones and a sleep mask.",
      tags: ["sight", "hearing", "touch"],
    },
  },
  {
    wd: "Sat", d: "16", m: "Oct",
    actual: {
      n: 4,
      text: "I lost all autonomy and could not sleep. A very quiet room with only German or boring Danish TV.",
      touched: "Daily blood tests, IV and medicine.",
    },
    future: {
      text: "My own music in headphones, a tablet with games, dimmable lights and a flavoured ice lolly for the throat.",
      tags: ["hearing", "sight", "taste", "touch"],
    },
  },
  {
    wd: "Sun", d: "17", m: "Oct",
    actual: {
      n: 5,
      text: "Slowly getting used to the IV. Family visiting. A wine gum to suck on, but not to swallow.",
      touched: "Bed, duvet, pillow, needles.",
    },
    future: {
      text: "Numbing cream before needles, a sleep mask and a soft blanket. The schedule screen shows when the next test comes.",
      tags: ["touch", "sight"],
    },
  },
  {
    wd: "Mon", d: "18", m: "Oct", chip: "home",
    actual: {
      n: 6,
      text: "Out of the hospital. Better already, and no more needles. Back in my own bed.",
      touched: "My own bed.",
    },
    future: {
      text: "A recovery timeline app that shows how long fatigue is likely to last.",
      tags: ["sight"],
    },
  },
  {
    wd: "Autumn", d: "break", m: "",
    actual: {
      n: 7,
      text: "Resting and playing Stardew Valley instead of only watching TV. Playing lifted my mood. Hearing was perfect again, smell and taste came back fast.",
      touched: "Stardew Valley.",
    },
    future: {
      text: "Favourite smells and foods planned in as taste and smell return.",
      tags: ["smell", "taste"],
    },
  },
  {
    wd: "Weeks", d: "later", m: "",
    actual: {
      text: "A slightly sore throat and fatigue for months. The only estimate I got was “a few months”.",
      touched: "",
    },
    future: {
      text: "The timeline app tracks fatigue, food and throat soreness, so progress is visible.",
      tags: ["sight"],
    },
  },
];

// x is in column units: 0 = left edge of the first column, 9 = right edge of the last.
// label offsets (dx, dy, a) place the black-line labels.
const CURVE_NOW = [
  { x: 0, y: 0.5 },
  { x: 0.5, y: 0.35, n: 1, label: "birthday", dx: 10, dy: 44, a: "start" },
  { x: 1.5, y: 0.1, n: 2, label: "worse, no energy", dy: 34 },
  { x: 2.4, y: 0.1, n: 3, label: "admitted", dx: -12, dy: 26, a: "end" },
  { x: 3.25, y: -0.85, n: 4, label: "no say, no sleep", dy: 30 },
  { x: 4.5, y: -0.78, n: 5, label: "used to the IV", dy: 30 },
  { x: 5.5, y: -0.4, n: 6, label: "no more needles", dx: 12, dy: 34, a: "start" },
  { x: 6.5, y: 0.5, n: 7, label: "playing Stardew Valley", dx: 14, dy: 44, a: "start" },
  { x: 8, y: 0.3 },
];

const CURVE_NEXT = [
  { x: 0, y: 0.6 },
  { x: 0.5, y: 0.4, pin: "neck wrap + soft cold food", dx: -70, dy: -24, a: "start" },
  { x: 1.5, y: 0.5, pin: "one clear explanation", dx: -10, dy: -34, a: "start" },
  { x: 2.4, y: 0.15, pin: "Comfort Kit handed over", dy: -26 },
  { x: 3.25, y: -0.05 },
  { x: 4.5, y: 0.05, pin: "numbing cream + sleep mask", dy: -26 },
  { x: 5.5, y: 0.25 },
  { x: 6.5, y: 0.65, pin: "recovery timeline app", dy: -22 },
  { x: 8, y: 0.75 },
];

// How each sense felt, per column. Categories from my own notes, not measurements.
// reduced = lost or weaker, uncomfortable = painful or scary, fine, returning
const SENSES = [
  { name: "sight", states: ["uncomfortable", "uncomfortable", "fine", "fine", "fine", "fine", "fine", "fine"] },
  { name: "hearing", states: ["reduced", "fine", "fine", "fine", "fine", "fine", "returning", "fine"] },
  { name: "smell", states: ["reduced", "reduced", "reduced", "reduced", "reduced", "returning", "returning", "fine"] },
  { name: "taste", states: ["reduced", "reduced", "reduced", "reduced", "reduced", "returning", "returning", "fine"] },
  { name: "touch", states: ["uncomfortable", "uncomfortable", "uncomfortable", "uncomfortable", "uncomfortable", "fine", "fine", "fine"] },
];

const WISHES = [
  { stage: "1 Sore throat", wish: "I wanted to eat, sleep, have energy and do my schoolwork.", but: "the illness itself. Nothing to solve yet." },
  { stage: "2 Doctor's appointment", wish: "I wanted to speak properly, go to school, and get clear answers.", but: "the staff seemed overly surprised by my infection levels, which scared me." },
  { stage: "3 Hospitalized at OUH", wish: "I wanted some agency, to be able to do something.", but: "mostly the illness, but also no say in decisions, and only German or boring Danish TV." },
  { stage: "4 Recovery at home", wish: "I wanted to know how long recovery would take.", but: "the only estimate was “a few months of fatigue”." },
];

// Draft mediation theory + Product Impact Tool analysis. Check against the lecture slides.
// PIT quadrants: force (weak/strong) x visibility of influence (apparent/hidden)
const KIT = [
  {
    id: "headphones",
    name: "Headphones with own music",
    senses: "Hearing",
    mediation: "Reduction and amplification: turns the empty quiet of the room into something chosen. Invites resting and listening.",
    pit: "persuasive",
    pitNote: "weak force, apparent: I choose it",
    evidence: "Kuuse et al., 2023 (music in paediatric hospitals)",
  },
  {
    id: "screen",
    name: "Schedule screen",
    senses: "Sight",
    mediation: "Hermeneutic relation: makes the hospital day readable, so I know what comes next. Gives back some agency.",
    pit: "persuasive",
    pitNote: "weak force, apparent: information, not instruction",
    evidence: "Heuvelmans et al., 2026 (dignity and lived experience)",
  },
  {
    id: "lollies",
    name: "Flavoured ice lollies",
    senses: "Taste, touch",
    mediation: "Amplifies a pleasant taste and cold while reducing throat pain. Invites eating and drinking again.",
    pit: "seductive",
    pitNote: "weak force, hidden: pleasure pulls me in",
    evidence: "add source",
  },
  {
    id: "mask",
    name: "Sleep mask",
    senses: "Sight, touch",
    mediation: "Reduces visual input from a lit ward and invites sleep, the thing I lost most.",
    pit: "persuasive",
    pitNote: "weak force, apparent: I put it on myself",
    evidence: "Sturge et al., 2025 (mediation framework)",
  },
  {
    id: "patch",
    name: "Numbing patch before needles",
    senses: "Touch",
    mediation: "Reduces the felt sensation of the needle. Works without me doing anything.",
    pit: "decisive",
    pitNote: "strong force, hidden: it simply works",
    evidence: "add source",
  },
];

const REFERENCES = [
  "Frankel, L., with the Sense-It! Team (Houle, A., Vasut, C., McCauley, L., King, M., Hipolito, K., Wasiak, M., Clark, D., & Bamber, A.) (2023). <i>Sense-It!: Insights into Multisensory Design</i>. eCampusOntario Pressbooks. https://ecampusontario.pressbooks.pub/sensoryaspectsofdesign/",
  "Heuvelmans, C., Günay, A., Ludden, G., & Sturge, J. (2026). Designing for dignity: A method to explore emotional lived experiences of stigma and dignity in perinatal mental health environments. <i>DRS2026</i>, Edinburgh. https://doi.org/10.21606/drs.2026.1463",
  "Kuuse, A. K., Paulander, A. S., & Eulau, L. (2023). Characteristics and impacts of live music interventions on health and wellbeing for children, families, and health care professionals in paediatric hospitals: A scoping review. <i>International Journal of Qualitative Studies on Health and Well-being, 18</i>(1), 2180859.",
  "Pink, S., Fors, V., Lanzeni, D., Duque, M., Sumartojo, S., & Strengers, Y. (2022). Approach. In <i>Design ethnography: Research, responsibilities, and futures</i> (pp. 1-21). Taylor & Francis. https://doi.org/10.4324/9781003083665-1",
  "Sturge, J., Eggink, W., Gasca, O. M., Ludden, G., & Annemans, M. (2025). Human-building-technology interactions in healthcare environments: A guiding analytical framework based on mediation theory. <i>HERD: Health Environments Research & Design Journal</i>.",
  "Tromp, N., Hekkert, P., & Verbeek, P. P. (2011). Design for socially responsible behavior: A classification of influence based on intended user experience. <i>Design Issues, 27</i>(3), 3-19.",
  "Verbeek, P. P. (2015). Cover story: Beyond interaction: A short introduction to mediation theory. <i>interactions, 22</i>(3), 26-31.",
];
