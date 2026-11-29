/*
 * All site copy, typed. Mirrors /content/site-content.md word for word.
 * Change wording in the .md first, then here.
 */

export const PERSON = {
  name: 'Ramakrishnan R',
  short: 'Ramki',
  email: 'ramki.uiux07@gmail.com',
  phone: '+91 87786 21851',
  tel: '+918778621851',
  linkedin: 'https://www.linkedin.com/in/ramakrishnan-r-344043233/',
  linkedinLabel: '/in/ramakrishnan-r',
  resume: 'images/Ramakrishnan-R-Resume.pdf',
  status: 'Taking projects · 2027',
};

export const HERO = {
  label: ['UX / UI Designer', 'Coimbatore → Worldwide'],
  h1a: "Hi, I'm Ramki.",
  h1b: 'I design how products feel.',
  lede: [
    'An electronics engineer turned experience designer. I design ',
    'product UX, web experiences and interfaces',
    ' for clients in the UK, Australia, Qatar and India, and I build what I design.',
  ],
  note: "psst… that's Madurai, where I'm from",
};

export const TICKER = [
  'Coimbatore → Worldwide',
  'UK · Ireland · Qatar · India · Australia',
  'Engineer turned designer',
  'MSc UX Design · Portsmouth · Jan 2027',
];

export const WORK = {
  label: ['Work', 'Selected 2024–2026'],
  h2a: "Things I've designed.",
  h2b: 'Most of them are live.',
  metrics: [
    ['12', 'Projects on this sheet'],
    ['5', 'Regions · UK to Australia'],
    ['2+', 'Years of practice'],
    ['01.27', 'MSc UX starts · Portsmouth'],
  ] as [string, string][],
  regions: ['UK', 'Ireland', 'Qatar', 'India', 'Australia'],
};

export type CaseId = 'nepty' | 'eivaa' | 'samko' | 'fastnangs' | 'about';

export interface Project {
  n: string;
  title: string;
  kind: string;
  text: string;
  tags?: string[];
  live?: boolean;
  img?: string;
  imgAlt?: string;
  phones?: string[];
  url?: string;
  urlLabel?: string;
  caseId?: CaseId;
  caseLabel?: string;
  nda?: [string, string];
}

export const PROJECTS: Record<'case' | 'web' | 'ent' | 'concept', Project[]> = {
  case: [
    {
      n: '01', title: 'Nepty', kind: 'Case study · Product UX',
      text: 'A digital ecosystem for everyday life inside a gated community. Billing, services, helpdesk, SOS, chat and a neighbourhood feed in one calm home.',
      tags: ['6 modules', 'Competitive review', 'Mobile'],
      phones: ['amenities', 'passes', 'ticket', 'community'],
      caseId: 'nepty', caseLabel: 'Read case study →',
    },
    {
      n: '02', title: 'Eivaa Homess', kind: 'Case study · Web + build · Coimbatore',
      text: 'A home builder with no website, given a digital experience that carries what it believes and how its homes feel to live in. Designed in Figma, then built with AI-assisted development.',
      tags: ['Design → build', 'Room sequence'], live: true,
      img: 'img/eivaa-shot.webp', imgAlt: 'Eivaa Homess homepage: aerial view of the villa community with the headline Homes Designed for Life to Unfold',
      caseId: 'eivaa', caseLabel: 'Read case study →',
      url: 'https://www.eivaahomess.in', urlLabel: 'Visit site ↗',
    },
  ],
  web: [
    {
      n: '03', title: 'Samko Holdings', kind: 'UK · Corporate / multi-sector',
      text: 'Hospitality, real estate, energy, healthcare and restaurants under one office. The site moves a visitor from story, to sectors, to contact.',
      img: 'img/samko-shot.webp', imgAlt: 'Samko Holdings homepage with a dark globe and gold headline',
      caseId: 'samko', caseLabel: "How it's structured", url: 'https://samko-holdings.com/', urlLabel: 'Visit ↗',
    },
    {
      n: '04', title: 'Raasa', kind: 'UK · Restaurant',
      text: 'Modern Indian dining in Locksbottom, London. Menu discovery up front and a booking path that works on a phone.',
      img: 'img/raasa-shot.webp', imgAlt: 'Raasa homepage with plated dishes and a Book now button',
      url: 'https://www.raasarestaurant.co.uk/', urlLabel: 'Visit ↗',
    },
    {
      n: '05', title: "Raven's Ait", kind: 'UK · Hospitality',
      text: 'Island venue on the Thames. Gallery-first, built to turn browsing into bookings.',
      img: 'img/ravens-shot.webp', imgAlt: "Raven's Ait homepage showing the island venue",
      url: 'https://ravensait.co.uk/', urlLabel: 'Visit ↗',
    },
    {
      n: '06', title: 'Whitfield', kind: 'UK · Service / retail',
      text: 'Service station and partner food brands. Clear services, simple actions, local trust.',
      img: 'img/whitfield-shot.webp', imgAlt: 'Whitfield Service Station homepage',
      url: 'https://whitfieldservicestation.co.uk/', urlLabel: 'Visit ↗',
    },
    {
      n: '07', title: 'Fastnangs', kind: 'Australia · E-commerce',
      text: 'One flow from landing to completed order: discover, decide, order, receive. 24/7 across Sydney.',
      img: 'img/fastnangs-shot.webp', imgAlt: 'Fastnangs homepage with product banners',
      caseId: 'fastnangs', caseLabel: 'See the flow',
    },
  ],
  ent: [
    {
      n: '08', title: 'Construction ERP portal', kind: 'Enterprise UX · Information architecture',
      text: 'Procurement, inventory, planning and approvals. Dense operational data organised into repeatable workflows.',
      nda: ['In progress · Under NDA', 'Systems + workflows'],
    },
    {
      n: '09', title: 'L&T piling-rig monitoring', kind: 'Operational UX · Data & monitoring',
      text: 'Live rig telemetry and maintenance. Real-time status made legible for people working in the field.',
      nda: ['In progress · Under NDA', 'Data + operations'],
    },
  ],
  concept: [
    { n: '10', title: 'Warren House Hotel', kind: 'UK · Hospitality concept', text: 'Heritage architecture, room experiences and an effortless booking flow for a premium hotel.' },
    { n: '11', title: 'Salam Technologies', kind: 'Qatar · Enterprise B2B', text: 'Enterprise technology platform designed for clarity, credibility and lead generation.' },
    { n: '12', title: 'National Cyber Security Service', kind: 'India · Public sector concept', text: 'A service platform for a national audience, built on trust signals and institutional clarity.' },
  ],
};

export const NDA_NOTE = 'Redacted views available on request';

type Step = [string, string];
export interface CaseStudy {
  k: [string, string];
  t: string;
  lead: string;
  blocks: (
    | { p: string }
    | { strongP: [string, string] }
    | { honest: string }
    | { phones: string[] }
    | { laptop: [string, string] }
    | { steps: Step[] }
    | { link: [string, string] }
    | { tools: string }
  )[];
}

export const CASES: Record<CaseId, CaseStudy> = {
  nepty: {
    k: ['Case study', 'Product UX'], t: 'Nepty', lead: 'A digital ecosystem for everyday life inside a gated community.',
    blocks: [
      { p: "I reviewed four kinds of existing product. Visitor-first gate apps approve guests fast, but everything beyond the gate feels bolted on. Billing portals handle dues but nothing about safety or community. RWA admin tools manage records while treating residents as an afterthought. Neighbourhood feeds are lively but have no operational backbone. Nepty's answer: one calm home where everyday tasks, requests, community and protection coexist." },
      { phones: ['home', 'amenities', 'passes', 'ticket', 'community'] },
      { steps: [['Billing', 'Dues sit on the home screen, beside everything else.'], ['Services', 'Amenities, halls and facilities, grouped and bookable.'], ['Helpdesk', 'Requests become tickets with a visible lifecycle.'], ['SOS', 'Hold-to-trigger, reachable from every screen.'], ['Chat', 'Residents talk to each other, apart from operations.'], ['Feed', 'Association notices and neighbourhood updates.']] },
      { honest: "The competitive review is a desk review of patterns, not user research. No usability testing has been run on Nepty yet. Next I'd test whether the most important actions are obvious, whether residents can finish tasks without help, which services create the most friction, and whether the information architecture matches real behaviour." },
    ],
  },
  eivaa: {
    k: ['Case study', 'Web experience + build'], t: 'Eivaa Homess', lead: 'From no digital presence to a digital experience.',
    blocks: [
      { p: 'A home builder in Coimbatore with no website, given a site that carries what it believes and how its homes feel to live in. Full-bleed architecture sells a way of living ahead of specs or plans.' },
      { laptop: ['img/eivaa-shot.webp', 'Eivaa Homess homepage'] },
      { steps: [['Journey', 'About, projects, gallery and contact carry a visitor toward an enquiry.'], ['Craft', 'Crafted villas and meaningful living: villas, not just houses.'], ['Belief', 'Homes designed for life to unfold: comfort, balance, Vastu.'], ['Trust', '"Embrace generations" frames the brand as permanent and dependable.']] },
      { laptop: ['img/eivaa-rooms.webp', 'Horizontal room sequence with a progress line'] },
      { strongP: ["I don't stop at the Figma file.", " I define the experience, AI-assisted development turns it into working code faster, and I review the build against the intent and refine it. I direct and review the code; I don't present myself as a software engineer."] },
      { link: ['https://www.eivaahomess.in', 'eivaahomess.in ↗'] },
    ],
  },
  samko: {
    k: ['UK deep dive', 'Corporate'], t: 'Samko Holdings', lead: 'Designing clarity for a complex organisation.',
    blocks: [
      { p: 'Hospitality, real estate, energy, healthcare and restaurants under one office: multiple sectors, multiple audiences, one broad organisation.' },
      { laptop: ['img/samko-shot.webp', 'Samko Holdings homepage'] },
      { steps: [['Information architecture', 'Many businesses, one clear structure.'], ['Sector grouping', 'Each business visible as part of the group.'], ['Navigation', 'A short top level and one call to action.'], ['Visual storytelling', 'Story first, then sectors, then contact.']] },
      { laptop: ['img/samko-2.webp', 'Samko Holdings What we do section with key figures and sector cards'] },
    ],
  },
  fastnangs: {
    k: ['Australia', 'E-commerce'], t: 'Fastnangs', lead: 'Not to inform, but to move a visitor from landing to a completed order.',
    blocks: [
      { p: "Fast delivery across Sydney, with product selection, ordering and secure checkout in one flow. Open 24/7, 20–40 minutes to the door, as stated on the client's site." },
      { laptop: ['img/fastnangs-shot.webp', 'Fastnangs homepage'] },
      { steps: [['Discover', 'Banners and navigation surface the product lines.'], ['Decide', 'Size, spec and benefit lead each banner.'], ['Order', 'Persistent cart, then secure checkout.'], ['Receive', '20–40 minute delivery, 24/7, Sydney-wide.']] },
    ],
  },
  about: {
    k: ['Notebook', 'About me'], t: "Hi, I'm Ramki.", lead: 'Senior UX/UI Designer at IVA Technos, and Founder & Design Director at Make & Grow Studios.',
    blocks: [
      { p: "I studied Electronics & Communication Engineering at KPR Institute of Engineering and Technology. A 10-month internship at KONE Elevators showed me UX as a structured way to solve problems for real people, and I've worked that way since: community apps, enterprise systems, and websites for clients in the UK, Australia, Qatar and India." },
      { p: 'My work is moving from marketing websites into complex operational products, where the UX problem is density: turning large operational datasets into something a person can act on. In January 2027 I start an MSc in User Experience Design at the University of Portsmouth.' },
      { steps: [['Understand', 'Read context, constraints and people before drawing.'], ['Structure', 'Information architecture and flows before interface.'], ['Explore', 'Sketch many directions before committing to one.'], ['Build', 'Resolve the detail: high-fidelity UI, components, specs.'], ['Reflect', 'Judge the result against the intended experience.']] },
      { tools: 'Figma, FigJam, Adobe Photoshop, Adobe Illustrator, Canva, AI-assisted development.' },
    ],
  },
};

export const THINKING = {
  label: ['Thinking', 'How I work'],
  h2dim: 'I stopped thinking only about the screen.',
  h2: 'I started thinking about the experience.',
  layers: [
    { id: 'interface', text: 'Type, colour, layout, components. Where I started, and still the layer people touch first.', where: ['Raasa', "Raven's Ait", 'Eivaa Homess'] },
    { id: 'flow', text: 'The path between screens. Fastnangs is built as one flow: discover, decide, order, receive.', where: ['Fastnangs', 'Nepty'] },
    { id: 'context', text: 'Where and when the product is used. At KONE that meant lift technicians in a service environment, not someone at a desk.', where: ['KONE', 'L&T rig monitoring'] },
    { id: 'task', text: 'What a person is trying to get done. In Nepty a request becomes a ticket with a visible lifecycle: raised, assigned, on site, resolved.', where: ['Nepty', 'Construction ERP'] },
    { id: 'user', text: 'Who they are and what they need. Samko serves investors, guests and partners across five sectors with one clear structure.', where: ['Samko Holdings', 'Nepty'] },
    { id: 'validation', text: "Does it work for people? Nepty hasn't been usability-tested yet, and these are the questions I'd test next. This is the layer my MSc is for.", where: ['MSc · Portsmouth', 'Nepty next steps'] },
  ],
};

export const CONTACT = {
  label: ['Contact', 'Sheet 04'],
  note: "a little about me — it's all on the desk",
  h2a: "Let's",
  h2b: 'talk.',
  body: 'Open the notebook to read who I am, pull out the CV, or pick something to reach me. Sound is on by default; the switch is in the top rail.',
  notebook: ['About me', 'An engineer who learned to design for people', 'Notebook · open me'],
  cv: ['Résumé', 'Ramakrishnan R', 'Open CV · Nov 2026 ↗'],
  ruler: 'COIMBATORE · 11.0168° N · 76.9558° E',
};

export const FOOTER = ['© 2026 Ramakrishnan R · Est. Coimbatore', 'Set in Archivo, Instrument Sans & JetBrains Mono · Made with filter coffee'];

export const EGGS: Record<string, [string, string]> = {
  train: ['Whistle! The blue-and-cream express pulling out of Madurai Junction.', 'click the train'],
  temple: ['Lamps lit at the Meenakshi Amman temple. I was born in Madurai, in its shadow.', 'visit the hill temple after dark'],
  rings: ['Explored all six rings, from interface to validation.', 'explore every ring'],
  coffee: ['Filter coffee refilled. Most of this site ran on it.', "there's coffee on the desk"],
  sos: ["Held the alarm. Nepty's SOS works the same way: hold to trigger.", 'something on the desk wants to be held'],
};
