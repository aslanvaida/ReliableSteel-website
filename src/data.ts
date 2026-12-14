import { asset } from './asset'
// All company facts below are taken from "Reliable profile- 01.pdf".
// Category groupings of the fabrication catalogue are an editorial
// arrangement of the profile's 50-item service list.

export const company = {
  name: 'Reliable Steel',
  tagline: 'Reliability. Integrity. Excellence.',
  phones: ['+966 507861475', '+966 548379969'],
  emails: ['info@reliablesteel.org', 'atif@reliablesteel.org'],
  website: 'www.reliablesteel.org',
  address: [
    'Al Jubail Expy, King Fahd Industrial Port',
    '4214 Ad Dammam, Al Jubail 35528',
    'Kingdom of Saudi Arabia',
  ],
  intro: [
    'Reliable Steel is a trusted name in steel fabrication, erection, design, and engineering services across multiple sectors, including oil & gas, construction, infrastructure, and industrial projects.',
    'With a strong foundation built on precision, innovation, and technical expertise, we deliver comprehensive steel solutions tailored to meet the unique requirements of every client. From concept and design to fabrication and onsite installation, we ensure excellence at every stage.',
  ],
  mission:
    'Our mission goes beyond delivering quality products — we focus on building long-term customer satisfaction, trust, and strong business relationships. We take pride in our ability to exceed customer expectations through timely execution, high safety standards, and unwavering commitment to quality.',
  vision:
    "To become one of Saudi Arabia's most trusted and innovative steel fabrication partners, delivering high-quality, precision-engineered solutions that support the Kingdom's industrial growth.",
  flexible:
    'Our team is always open to exploring new fabrication solutions based on client demand. Our flexible approach allows us to adapt to a wide range of project requirements, ensuring that we meet the unique needs of each client, no matter the complexity.',
}

export const sectors = [
  { id: 'oil-gas', name: 'Oil & Gas', image: asset('/media/refinery.webp'), note: 'Pipe racks, pipe supports, skids and process-area access steel.' },
  { id: 'construction', name: 'Construction', image: asset('/media/warehouse.webp'), note: 'Warehouses, structural frames, mezzanine decks and rebar works.' },
  { id: 'infrastructure', name: 'Infrastructure', image: asset('/media/steel-frames.webp'), note: 'Towers, lighting poles, trench, grating and manhole covers.' },
  { id: 'industrial', name: 'Industrial', image: asset('/media/grinding.webp'), note: 'Machine guards, conveyor supports, tanks and lifting equipment.' },
] as const

export type CategoryId = 'structural' | 'access' | 'lifting' | 'process'

export type Category = {
  id: CategoryId
  index: string
  name: string
  short: string
  image: string
  summary: string
  items: string[]
  tags: string[]
}

export const categories: Category[] = [
  {
    id: 'structural',
    index: '01',
    name: 'Structural Steel & Frames',
    short: 'Structural',
    image: asset('/media/structural-beams.webp'),
    summary:
      'Primary and secondary steelwork for plants, buildings and process areas — from warehouse frames and pipe racks to the embedded plates and base plates that anchor them.',
    tags: ['Pipe Rack', 'Warehouse', 'Mezzanine'],
    items: [
      'Structural Fabrication', 'Warehouse', 'Mezzanine Deck', 'Platform', 'Tower', 'Pipe Rack',
      'Pipe Support', 'Conveyor Support', 'Skid', 'Accumulator Skid', 'Base Plate', 'Embedded Plate',
      'Embedded Angle', 'Post Base', 'Rebar Works',
    ],
  },
  {
    id: 'access',
    index: '02',
    name: 'Access, Safety & Covers',
    short: 'Access & Safety',
    image: asset('/media/cage-ladder.webp'),
    summary:
      'Safe access and protection steel for operating sites: stairs, ladders, handrails, guarding, barricades and load-bearing covers.',
    tags: ['Stairs', 'Ladders', 'Guarding'],
    items: [
      'Staircase', 'Cage Ladder', 'Monkey Ladder', 'Step Ladder', 'Handrails', 'Guard Rail', 'Fence',
      'Metal Gate', 'Pipe Barricade', 'Personal Protection Guard', 'Pulley Guard', 'Fan Guard',
      'Belt Guard', 'Guard Support', 'Smoking Shelter', 'Trench Cover', 'Grating Cover', 'Manhole Cover',
    ],
  },
  {
    id: 'lifting',
    index: '03',
    name: 'Lifting & Material Handling',
    short: 'Lifting & Handling',
    image: asset('/media/transport-rack.webp'),
    summary:
      'Fabricated handling equipment for moving people, cylinders and materials around site — baskets, saddles, trolleys, skips and lifting points.',
    tags: ['Baskets', 'Pad Eye', 'Saddles'],
    items: [
      'Man Basket', 'Material Basket', 'Cylinder Basket', 'Lifting Hook', 'Pad Eye', 'Transport Saddle',
      'Boat Trolley', 'Skip', 'Template',
    ],
  },
  {
    id: 'process',
    index: '04',
    name: 'Process & Equipment Steel',
    short: 'Process & Equipment',
    image: asset('/media/welding.webp'),
    summary:
      'Equipment-grade fabrication for process and utility systems — tanks, hoppers, fin tubes, fire boxes and the brackets and poles that support them.',
    tags: ['Tanks', 'Fintube', 'Fire Box'],
    items: [
      'Tank', 'Hopper Tank', 'Fintube', 'Fire Box', 'Soil Strainer', 'Muffler Support Bracket',
      'Lighting Poles', 'Pollard',
    ],
  },
]

export const catalogueCount = categories.reduce((n, c) => n + c.items.length, 0)

export const process = [
  {
    index: '01',
    title: 'Concept & Design',
    body: 'Every solution starts from the client’s own requirements. We take each brief from concept into design, tailored to the unique needs of the project rather than forced into a standard template.',
    points: ['Client-specific solutions', 'Open to new fabrication requests', 'Concept-to-installation scope'],
  },
  {
    index: '02',
    title: 'Engineering',
    body: 'Our engineering team includes professionals registered with the Saudi Council of Engineers (SCE), and work is delivered in compliance with the Saudi Building Code (SBC).',
    points: ['SCE-registered engineers', 'Saudi Building Code (SBC)', 'Precision-engineered details'],
  },
  {
    index: '03',
    title: 'Fabrication & Welding',
    body: 'Fabrication and welding are carried out in accordance with applicable ASME and AWS standards, under an ISO 9001:2015 Quality Management System.',
    points: ['ASME & AWS standards', 'ISO 9001:2015 QMS', 'ISO 14001:2015 EMS'],
  },
  {
    index: '04',
    title: 'Erection & Installation',
    body: 'We carry work through to onsite installation, with timely execution and high safety standards backed by an ISO 45001:2018 Occupational Health & Safety Management System.',
    points: ['Onsite erection', 'ISO 45001:2018 OH&S', 'Timely execution'],
  },
]

export const standards = [
  { code: 'ISO 9001:2015', name: 'Quality Management System' },
  { code: 'ISO 14001:2015', name: 'Environmental Management System' },
  { code: 'ISO 45001:2018', name: 'Occupational Health & Safety Management System' },
  { code: 'ASME · AWS', name: 'Fabrication and welding in accordance with applicable standards' },
  { code: 'SBC', name: 'Compliance with the Saudi Building Code' },
  { code: 'SCE', name: 'Engineers registered with the Saudi Council of Engineers' },
]

export const trustMarks = [
  'ISO 9001:2015', 'ISO 14001:2015', 'ISO 45001:2018', 'ASME', 'AWS', 'Saudi Building Code',
  'Saudi Council of Engineers', 'Saudi Vision 2030',
]

export const gallery = [
  { src: asset('/media/steel-frames.webp'), caption: 'Structural fabrication', tag: 'Structural', span: 'wide' },
  { src: asset('/media/cage-ladder.webp'), caption: 'Cage ladder', tag: 'Access', span: 'tall' },
  { src: asset('/media/grating-yard.webp'), caption: 'Grating covers', tag: 'Covers', span: 'base' },
  { src: asset('/media/platform-stairs.webp'), caption: 'Platform & stair access', tag: 'Access', span: 'base' },
  { src: asset('/media/pipe-barricade.webp'), caption: 'Pipe barricades', tag: 'Safety', span: 'wide' },
  { src: asset('/media/staircase.webp'), caption: 'Staircase', tag: 'Access', span: 'tall' },
  { src: asset('/media/warehouse.webp'), caption: 'Warehouse steel frame', tag: 'Structural', span: 'base' },
  { src: asset('/media/pipe-supports.webp'), caption: 'Pipe supports', tag: 'Structural', span: 'base' },
  { src: asset('/media/grating-panels.webp'), caption: 'Grating panels', tag: 'Covers', span: 'base' },
  { src: asset('/media/structural-beams.webp'), caption: 'Structural members', tag: 'Structural', span: 'base' },
] as const

export const nav = [
  { id: 'company', label: 'Company' },
  { id: 'capabilities', label: 'Capabilities' },
  { id: 'process', label: 'Process' },
  { id: 'projects', label: 'Projects' },
  { id: 'contact', label: 'Contact' },
]

// Certificate of Appreciation. The recognition and its wording come from the
// company profile PDF ("Recognition & Appreciation"); the issuing unit,
// registration number, date and signatory are transcribed from the certificate
// scan reproduced in that PDF (public/media/certificate.webp).
export const commendation = {
  registry: 'CR NO. 7052574758 · ISSUED 1448/02/12 AH',
  authority: 'Royal Saudi Air Defense Forces',
  units: ['5th Air Defense Group', 'Command of Battalion (108) Patriot', 'Saudi Ministry of Defense'],
  authorityAr: 'قوات الدفاع الجوي الملكي السعودي · مجموعة الدفاع الجوي الخامسة · قيادة الكتيبة ١٠٨ بيتريوت',
  body: 'Reliable Steel received a Certificate of Appreciation from the Command of Battalion (108) Patriot, 5th Air Defense Group — a unit of the Royal Saudi Air Defense Forces under the Saudi Ministry of Defense — in recognition of our commitment, professionalism and valuable contribution to supporting military operations through the successful execution of steel fabrication works.',
  closing: 'It reflects our dedication to quality, reliability and excellence in every project we undertake.',
  rows: [
    {
      k: 'Signatory',
      v: 'Staff Colonel Zaher bin Hassan Al-Bariqi',
      sub: 'Commander of Battalion (108), Air Defense Group (5)',
      ar: 'العقيد الركن زاهر بن حسن البارقي',
    },
    { k: 'Recipient', v: 'Reliable Steel Company', ar: 'شركة ريليابل ستيل' },
    { k: 'Registration', v: 'Commercial Registration 7052574758' },
    { k: 'Issued', v: '12/02/1448 AH' },
    { k: 'Standards', v: 'ISO 9001:2015 · ISO 14001:2015 · ISO 45001:2018 · SBC · ASME & AWS' },
  ],
}
