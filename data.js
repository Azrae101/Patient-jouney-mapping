// All content lives here. Edit text in this file, not in the HTML.
// Factual basis: notes.txt (transcribed physical journey map) + facts Clara added on 9 Dec 2026.
const CONFIG = {
  showName: true, // consent decision: set to false to stay anonymous
  name: "Clara Holst",
};

const META = {
  title: "Two paths through mono",
  subtitle:
    "In October 2021 I was treated for infectious mononucleosis (mono) in Denmark, first by my GP and then at Odense University Hospital. Read the map as a calendar. The solid line is how I felt. The dotted line is how it could have felt if the care had let me take part instead of only wait.",
  who: "Me, 17 years old",
  where: "My GP, then Odense Universitetshospital (OUH)",
  when: "11 to 18 October 2021, then the winter after",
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
const COLW = [1.05, 1.6, 1.05, 1.25, 1.05, 1.4, 1.3, 1.3];

const STAGES = [
  { n: 1, name: "Sore throat", from: 0, to: 0 },
  { n: 2, name: "Doctor's appointment", from: 1, to: 1 },
  { n: 3, name: "Hospitalised at OUH", from: 2, to: 4 },
  { n: 4, name: "Recovery at home", from: 5, to: 7 },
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
    wd: "Fri", d: "15", m: "Oct", chip: "admitted",
    actual: {
      n: 3,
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
      n: 4,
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
      n: 5,
      text: "Slowly feeling a bit better and getting used to the IV. Family visiting. A wine gum to suck on, but not to swallow.",
      touched: "Bed, duvet, pillow, the daily blood test.",
    },
    future: {
      text: "The schedule screen shows when the next blood test, meal and visit come, so I can prepare. Numbing cream before the needle, and an ice lolly I can actually swallow.",
      kit: true,
      tags: ["sight", "touch", "taste"],
    },
  },
  {
    wd: "Mon", d: "18", m: "Oct", chip: "home",
    actual: {
      n: 6,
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
      n: 7,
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

// x is in column units: 0 = left edge of the first column, 8 = right edge of the last.
// y: +1 = very good, 0 = neutral, -1 = very bad. Shapes follow the drawn graph in my notes.
// label offsets (dx, dy, a) place the labels.
const CURVE_NOW = [
  { x: 0, y: 0.45 },
  { x: 0.5, y: 0.35, n: 1, label: "birthday, but ill", dx: 10, dy: 40, a: "start" },
  { x: 1.5, y: 0.1, n: 2, label: "scared, no energy", dy: 34 },
  { x: 2.4, y: 0.08, n: 3, label: "admitted", dx: -12, dy: 30, a: "end" },
  { x: 3.25, y: -0.85, n: 4, label: "can't do anything", dx: 16, dy: 22, a: "start" },
  { x: 4.5, y: -0.6, n: 5, label: "used to the IV", dy: 34 },
  { x: 5.5, y: -0.1, n: 6, label: "home, no more needles", dx: 14, dy: 34, a: "start" },
  { x: 6.5, y: 0.5, n: 7, label: "doing something again", dx: 14, dy: 40, a: "start" },
  { x: 8, y: 0.2 },
];

// Possible future: above the solid line before and during the appointment,
// flat just below neutral in hospital (no deep dip), rising steeply after.
const CURVE_NEXT = [
  { x: 0, y: 0.55 },
  { x: 0.5, y: 0.45, pin: "checked early", dx: -40, dy: -24, a: "start" },
  { x: 1.5, y: 0.45, pin: "I understand my results", dy: -26 },
  { x: 2.4, y: 0.05, pin: "I know what's next", dx: -8, dy: -44, a: "end" },
  { x: 3.25, y: -0.12, pin: "I choose what I do", dy: -26 },
  { x: 4.5, y: -0.1, pin: "prepared for the needle", dy: -26 },
  { x: 5.5, y: 0.35, pin: "a plan to go home with", dy: -26 },
  { x: 6.5, y: 0.8 },
  { x: 8, y: 0.85, pin: "followed up, not alone", dx: -8, dy: -22, a: "end" },
];

const CHART_NOTE =
  "I did not feel well due to the illness itself. This means that the possibilities for improving the experience are also limited, as not everything can become positive when experiencing a severe illness. Regardless of what healthcare professionals could have done differently, this would still have been a difficult experience.";

// How each sense felt, per column. Categories from my notes, not measurements.
// reduced = lost or weaker, uncomfortable = painful or scary, fine, returning
// Hearing was not really affected; I only had less energy to process sounds around me.
const SENSES = [
  { name: "sight", states: ["uncomfortable", "uncomfortable", "fine", "fine", "fine", "fine", "fine", "fine"] },
  { name: "hearing", states: ["fine", "fine", "fine", "fine", "fine", "fine", "fine", "fine"] },
  { name: "smell", states: ["reduced", "reduced", "reduced", "reduced", "reduced", "returning", "returning", "fine"] },
  { name: "taste", states: ["reduced", "reduced", "reduced", "reduced", "reduced", "returning", "returning", "fine"] },
  { name: "touch", states: ["uncomfortable", "uncomfortable", "uncomfortable", "uncomfortable", "uncomfortable", "fine", "fine", "fine"] },
];

const WISHES = [
  { stage: "1 Sore throat", wish: "I wanted to eat, sleep, have energy and do my schoolwork.", but: "being ill. Nothing the care could have changed here." },
  { stage: "2 Doctor's appointment", wish: "I wanted to speak properly, go to school, eat, sleep and get clear answers from the doctor.", but: "the staff seemed overly surprised by my infection levels, which scared me." },
  { stage: "3 Hospitalised at OUH", wish: "I wanted some agency, to be able to do something.", but: "being ill, but also having no say in decisions and only German or boring Danish TV." },
  { stage: "4 Recovery at home", wish: "I wanted to know how long it would take to fully recover.", but: "no follow-up, and the only estimate was “a few months of fatigue”." },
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
    id: "cream",
    name: "Numbing cream before needles",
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
