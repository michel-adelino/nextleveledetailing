import hero from '../assets/hero-foam.jpg'
import polish from '../assets/polish.jpg'
import transform from '../assets/transform.jpg'
import interior from '../assets/interior.jpg'
import engine from '../assets/engine.jpg'
import type { Area, Catalog, CatalogItem, Rig } from '../types'
import { atClock, seedSchedulingSettings, weekHours } from '../lib/scheduling'
import { toDateKey } from '../lib/slots'

const roof =
  'We never work on the roof ("sky") of a car. That exclusion is part of every visit.'

const utm = (url: string, source: string) =>
  `${url}${url.includes('?') ? '&' : '?'}utm_source=nextleveledetailing&utm_medium=social&utm_campaign=${source}`

function item(partial: Omit<CatalogItem, 'durationMin' | 'active'> & { active?: boolean }): CatalogItem {
  return {
    ...partial,
    active: partial.active ?? true,
    durationMin: partial.runtimeMinutes.coupe,
  }
}

type AreaCopy = { slug: string; name: string; headline: string; body: string; local: string }

const HOA =
  'Yes. The rig is battery-powered and quiet, and the wash stays on a zero-runoff containment mat. That is the setup approved for strict HOAs and underground garages.'

const CITY_META: Record<string, { zipCodes: string[]; neighborhoods: string[]; landmarks: string[] }> = {
  'pacific-palisades': {
    zipCodes: ['90272'],
    neighborhoods: ['The Village', 'The Huntington', 'Castellammare'],
    landmarks: ['Will Rogers State Beach', 'Palisades Village'],
  },
  brentwood: {
    zipCodes: ['90049'],
    neighborhoods: ['Brentwood Park', 'Brentwood Circle', 'Mandeville Canyon'],
    landmarks: ['Brentwood Country Mart', 'Getty Center'],
  },
  westwood: {
    zipCodes: ['90024'],
    neighborhoods: ['Westwood Village', 'Holmby Hills edge'],
    landmarks: ['Westwood Village', 'UCLA'],
  },
  'century-city': {
    zipCodes: ['90067'],
    neighborhoods: ['Century Park', 'Constellation corridor'],
    landmarks: ['Century City mall', 'Fox Plaza'],
  },
  'beverly-hills': {
    zipCodes: ['90210', '90212'],
    neighborhoods: ['The Flats', 'Trousdale'],
    landmarks: ['Rodeo Drive', 'Beverly Gardens Park'],
  },
  'west-la': {
    zipCodes: ['90025', '90064'],
    neighborhoods: ['Sawtelle', 'Barrington'],
    landmarks: ['Sawtelle Japantown', 'Santa Monica Boulevard'],
  },
  'santa-monica': {
    zipCodes: ['90401', '90402', '90405'],
    neighborhoods: ['Ocean Park', 'Wilshire Montana', 'Sunset Park'],
    landmarks: ['Santa Monica Pier', 'Third Street Promenade'],
  },
  'culver-city': {
    zipCodes: ['90232', '90230'],
    neighborhoods: ['Downtown Culver', 'Blair Hills', 'Hayden Tract'],
    landmarks: ['Culver Studios', 'The Culver Steps'],
  },
  'playa-vista': {
    zipCodes: ['90094'],
    neighborhoods: ['Campus', 'Silicon Beach'],
    landmarks: ['Runway Playa Vista', 'Ballona Creek'],
  },
  venice: {
    zipCodes: ['90291'],
    neighborhoods: ['Oakwood', 'Walk streets', 'Abbot Kinney'],
    landmarks: ['Abbot Kinney Boulevard', 'Venice Canals'],
  },
  'marina-del-rey': {
    zipCodes: ['90292'],
    neighborhoods: ['Marina Peninsula', 'Admiralty Way'],
    landmarks: ['Burton Chace Park', 'Fisherman’s Village'],
  },
  'playa-del-rey': {
    zipCodes: ['90293'],
    neighborhoods: ['The Bluffs', 'The Jungle'],
    landmarks: ['Playa del Rey beach', 'Del Rey Lagoon'],
  },
  'el-segundo': {
    zipCodes: ['90245'],
    neighborhoods: ['Downtown El Segundo', 'Campus El Segundo'],
    landmarks: ['El Segundo beach', 'Main Street'],
  },
  'manhattan-beach': {
    zipCodes: ['90266'],
    neighborhoods: ['The Sand Section', 'Tree Section', 'Hill Section'],
    landmarks: ['Manhattan Beach Pier', 'The Strand'],
  },
  'hermosa-beach': {
    zipCodes: ['90254'],
    neighborhoods: ['The Strand', 'East Hermosa'],
    landmarks: ['Hermosa Pier', 'The Strand'],
  },
}

function withCity(copy: AreaCopy): Area {
  const meta = CITY_META[copy.slug] ?? { zipCodes: [], neighborhoods: [], landmarks: [] }
  return {
    ...copy,
    zipCodes: meta.zipCodes,
    neighborhoods: meta.neighborhoods,
    landmarks: meta.landmarks,
    localNotes: copy.local,
    uniqueIntro: copy.body,
    faqs: [
      { q: `What should we know before a visit in ${copy.name}?`, a: copy.local },
      { q: 'Can you work in an HOA or an underground garage?', a: HOA },
    ],
    active: true,
  }
}

export const SEED: Catalog = {
  version: 1,
  settings: {
    phone: '3105550148',
    phoneDisplay: '(310) 555-0148',
    email: 'book@nextleveledetailing.com',
    heroVideo: '',
    polishVideo: '',
    afterVideo: '',
    clubMonthly: 175,
    clubHeadline: 'Gold care, held at the Silver price',
    clubBody:
      'Book Gold or higher once and your next visit is Gold-level treatment at the Silver price. An optional club is $175 a month, and you can leave it anytime with no fee.',
    referralCode: 'NEIGHBOR',
    referralOff: 40,
    reviewDelayMinutes: 15,
    googleReviewUrl: 'https://www.google.com/maps/search/?api=1&query=Next+Level+E-Detailing+Los+Angeles',
    reviewMessage:
      'The keys are back. If you have a minute, a public review helps other owners on the corridor. There is no discount and no gift for reviewing.',
  },
  packages: [
    item({
      id: 'silver',
      slug: 'silver',
      kind: 'package',
      tier: 'silver',
      title: 'Silver',
      short: 'Exterior wash, de-iron, and sealant.',
      description: `A full exterior detail for cars that live outside. Foam, a de-ironizing wash, wheels, and a spray sealant. ${roof}`,
      checklist: [
        'Foam cannon pre-wash',
        'De-ironizing contact wash',
        'Wheels, tires, and wheel wells',
        'Hand dry and exterior glass',
        'Tire dressing',
        'Paint-safe spray sealant',
        'Zero-runoff containment mat on site',
        'No work on the roof (sky)',
      ],
      runtimeMinutes: { coupe: 90, mid: 105, full: 120 },
      prices: { coupe: 189, mid: 229, full: 279 },
      poster: hero,
      videoUrl: '',
    }),
    item({
      id: 'gold',
      slug: 'gold',
      kind: 'package',
      tier: 'gold',
      title: 'Gold',
      short: 'Inside and out, including steam where fabric needs it.',
      description: `Silver’s exterior plus a full interior: vacuum, steam, extraction where the fabric needs it, and interior glass. ${roof}`,
      checklist: [
        'Everything in Silver',
        'Full interior vacuum',
        'Steam and hot-water extraction where fabric needs it',
        'Wipe of panels, vents, and console',
        'Interior glass and door jambs',
        'Light interior dressing',
        'No work on the roof (sky)',
      ],
      runtimeMinutes: { coupe: 150, mid: 180, full: 210 },
      prices: { coupe: 349, mid: 419, full: 499 },
      poster: interior,
      videoUrl: '',
    }),
    item({
      id: 'platinum',
      slug: 'platinum',
      kind: 'package',
      tier: 'platinum',
      title: 'Platinum',
      short: 'Gold, plus a one-step gloss enhancement.',
      description: `The Gold inside-and-out detail plus one machine polishing step to lift light swirls and raise gloss. Deep chips stay. ${roof}`,
      checklist: [
        'Everything in Gold',
        'One-step gloss enhancement on painted panels',
        'Extra attention to water spots',
        'Sealant after the gloss step',
        'No work on the roof (sky)',
      ],
      caution:
        'A one-step enhancement improves light swirls. It does not remove deep rock chips or scratches through the clear coat.',
      runtimeMinutes: { coupe: 210, mid: 255, full: 300 },
      prices: { coupe: 549, mid: 649, full: 769 },
      poster: polish,
      videoUrl: '',
    }),
    item({
      id: 'diamond',
      slug: 'diamond',
      kind: 'package',
      tier: 'diamond',
      title: 'Diamond',
      short: 'Full inside and out, engine bay, and Bio-Bombs odor reset.',
      description: `The top bundle: full inside and out, the Platinum gloss step, an engine bay wash, and a Bio-Bombs odor reset. Pay the full price or four equal installments. ${roof}`,
      checklist: [
        'Full inside and out',
        'One-step gloss enhancement',
        'Engine bay wash',
        'Bio-Bombs odor reset',
        'Sealant on painted panels',
        'Four equal installments with no fee added',
        'No work on the roof (sky)',
      ],
      runtimeMinutes: { coupe: 300, mid: 360, full: 420 },
      prices: { coupe: 799, mid: 949, full: 1129 },
      installments: 4,
      poster: transform,
      videoUrl: '',
    }),
  ],
  singles: [
    item({
      id: 'outside',
      slug: 'outside-detail',
      kind: 'single',
      title: 'Outside Detail',
      short: 'Foam, de-iron wash, wheels, and sealant.',
      description: `The standalone exterior: foam cannon, de-ironizing wash, wheels, glass, and sealant. ${roof}`,
      checklist: [
        'Foam cannon pre-wash',
        'De-ironizing contact wash',
        'Wheels, tires, and wells',
        'Hand dry and exterior glass',
        'Spray sealant',
        'No work on the roof (sky)',
      ],
      runtimeMinutes: { coupe: 90, mid: 105, full: 120 },
      prices: { coupe: 189, mid: 229, full: 279 },
      poster: hero,
      videoUrl: '',
    }),
    item({
      id: 'inside',
      slug: 'inside-detail',
      kind: 'single',
      title: 'Inside Detail',
      short: 'Vacuum, steam, and extraction where fabric needs it.',
      description: `A full cabin reset. Leather is wiped. Fabric gets steam and hot-water extraction where it needs it. ${roof}`,
      checklist: [
        'Full vacuum, including crevices',
        'Steam on touch points',
        'Hot-water extraction where fabric needs it',
        'Interior glass',
        'Door jambs',
        'No work on the roof (sky)',
      ],
      runtimeMinutes: { coupe: 120, mid: 135, full: 150 },
      prices: { coupe: 169, mid: 209, full: 249 },
      poster: interior,
      videoUrl: '',
    }),
    item({
      id: 'engine',
      slug: 'engine-bay',
      kind: 'single',
      title: 'Engine Bay Wash + Bio-Bombs',
      short: 'Engine bay wash plus an odor reset.',
      description: `A careful engine bay wash and Bio-Bombs odor reset. Covers stay on sensitive components. ${roof}`,
      checklist: [
        'Engine bay degrease and rinse',
        'Dress of plastics and hoses',
        'Bio-Bombs odor reset in the cabin',
        'No work on the roof (sky)',
      ],
      runtimeMinutes: { coupe: 60, mid: 60, full: 75 },
      prices: { coupe: 149, mid: 179, full: 209 },
      poster: engine,
      videoUrl: '',
    }),
    item({
      id: 'pet',
      slug: 'pet-hair-removal',
      kind: 'single',
      title: 'Pet Hair Removal',
      short: 'Hair lifted from carpets, seats, and crevices.',
      description: `Embedded pet hair is lifted from carpets, seats, and crevices. This is removal, not a full interior detail. ${roof}`,
      checklist: [
        'Carpets and floor mats',
        'Seat bolsters and crevices',
        'Trunk or cargo area',
        'No work on the roof (sky)',
      ],
      runtimeMinutes: { coupe: 45, mid: 60, full: 75 },
      prices: { coupe: 89, mid: 109, full: 129 },
      poster: interior,
      videoUrl: '',
    }),
    item({
      id: 'gloss',
      slug: 'gloss-enhancement',
      kind: 'single',
      title: '1-Step Gloss Enhancement',
      short: 'One polishing step for light swirls and gloss.',
      description: `One machine polishing step to lift light swirls and raise gloss, then sealant. ${roof}`,
      checklist: [
        'Wash before polishing',
        'One polishing step on painted panels',
        'Sealant after the pass',
        'No work on the roof (sky)',
      ],
      caution:
        'This step improves light swirls. Deep rock chips and scratches through the clear coat cannot be polished out.',
      runtimeMinutes: { coupe: 180, mid: 210, full: 240 },
      prices: { coupe: 249, mid: 299, full: 359 },
      poster: polish,
      videoUrl: '',
    }),
    item({
      id: 'correction',
      slug: 'paint-correction',
      kind: 'single',
      title: 'Multi-Stage Paint Correction',
      short: 'Staged polishing for moderate swirls and light marring.',
      description: `Two or more polishing stages for moderate swirls and light marring. Plan on a long window. ${roof}`,
      checklist: [
        'Wash and inspection before compounding',
        'Multi-stage correction on painted panels',
        'Panel wipe and sealant',
        'Honest finish notes at arrival',
        'No work on the roof (sky)',
      ],
      caution:
        'Deep rock chips and scratches that have gone through the clear coat cannot be removed by polishing. A long correction has to finish by the evening cutoff.',
      runtimeMinutes: { coupe: 360, mid: 420, full: 480 },
      prices: { coupe: 649, mid: 799, full: 949 },
      poster: polish,
      videoUrl: '',
    }),
  ],
  coupons: [{ code: 'WESTSIDE', label: 'Westside return', percent: 10 }],
  faqs: [
    {
      q: 'Can you work in an HOA or an underground garage?',
      a: 'Yes. The rig is battery-powered and quiet, and the wash stays on a zero-runoff containment mat. That is the setup approved for strict HOAs and underground garages. Tell us the stall height and any gate code when you book.',
    },
    {
      q: 'Where does the wash water go?',
      a: 'It stays on the containment mat. We do not run a hose down a driveway or into a storm drain. The mat is part of every exterior service.',
    },
    {
      q: 'What does coastal salt air do to the paint?',
      a: 'Salt air leaves a film on paint and glass and speeds oxidation, especially from Santa Monica through Hermosa. A de-iron wash and a sealant slow that film. They do not fill chips.',
    },
    {
      q: 'Is this safe on EV and luxury paint?',
      a: 'Yes. Washes, towels, and pads are chosen for modern clear coats, including EV paint. We do not cut paint protection film, and we do not polish through a failing clear coat.',
    },
    {
      q: 'Do you detail the roof?',
      a: 'No. We never work on the roof (the “sky”) of a car. The rule is on every service card and on the waiver.',
    },
    {
      q: 'Do you travel outside the Westside and the beach cities?',
      a: 'Online booking covers Pacific Palisades through Hermosa Beach. Extended-area and high-ticket work is scheduled by phone or text so travel time is agreed before anyone is on the calendar.',
    },
    {
      q: 'Can you get pet hair out?',
      a: 'Yes. Pet Hair Removal lifts embedded hair from carpets, seats, and crevices. Heavy hair on a large SUV takes longer and is priced by vehicle size. It can be added to a package.',
    },
    {
      q: 'What is the odor reset?',
      a: 'Bio-Bombs is an odor reset for smoke, pets, and stale cabins. It is included in Diamond and sold with the engine bay wash. It is not a promise to erase saturated foam or mold.',
    },
    {
      q: 'Do you steam and extract interiors?',
      a: 'Inside Detail and the Gold, Platinum, and Diamond packages include steam on touch points and hot-water extraction where fabric needs it. Leather is cleaned and dressed, not flooded.',
    },
    {
      q: 'How do cancellations and reschedules work?',
      a: 'Your confirmation includes a reschedule link. Moving the booking is free until 12 hours before the window. Inside 12 hours, call or text. The slot opens again once the change is saved.',
    },
  ],
  reviews: [
    {
      name: 'Elena M.',
      area: 'Santa Monica',
      text: 'They set the mat in our garage and the car was quiet the whole time. Salt film on the black paint was gone.',
    },
    {
      name: 'James R.',
      area: 'Brentwood',
      text: 'Booked Diamond before a weekend. Engine bay and the cabin smell were both handled, and the checklist matched the car at arrival.',
    },
    {
      name: 'Priya S.',
      area: 'Manhattan Beach',
      text: 'Pet hair in a Yukon. They were honest about what a polish would not remove and still left the paint glossy.',
    },
  ],
  socials: [
    { id: 'ig', short: 'IG', label: 'Instagram', href: utm('https://www.instagram.com/nextleveledetailing/', 'ig') },
    { id: 'tt', short: 'TT', label: 'TikTok', href: utm('https://www.tiktok.com/@nextleveledetailing', 'tt') },
    { id: 'yt', short: 'YT', label: 'YouTube', href: utm('https://www.youtube.com/@nextleveledetailing', 'yt') },
    { id: 'fb', short: 'FB', label: 'Facebook', href: utm('https://www.facebook.com/nextleveledetailing', 'fb') },
    { id: 'x', short: 'X', label: 'X', href: utm('https://x.com/nextleveledetailing', 'x') },
    {
      id: 'gbp',
      short: 'GBP',
      label: 'Google',
      href: utm('https://www.google.com/maps/search/?api=1&query=Next+Level+E-Detailing+Los+Angeles', 'gbp'),
    },
    {
      id: 'yelp',
      short: 'YELP',
      label: 'Yelp',
      href: utm('https://www.yelp.com/search?find_desc=Next+Level+E-Detailing&find_loc=Los+Angeles%2C+CA', 'yelp'),
    },
    { id: 'nd', short: 'ND', label: 'Nextdoor', href: utm('https://nextdoor.com/', 'nd') },
    { id: 'in', short: 'IN', label: 'LinkedIn', href: utm('https://www.linkedin.com/company/nextleveledetailing', 'in') },
    { id: 'th', short: 'TH', label: 'Threads', href: utm('https://www.threads.net/@nextleveledetailing', 'th') },
  ],
  areas: ([
    {
      slug: 'pacific-palisades',
      name: 'Pacific Palisades',
      headline: 'Bluff homes, canyon streets, and gate codes.',
      body: 'Palisades cars sit in marine layer and then bake on the way up Sunset. We stage on the containment mat in driveways and podium garages, and we keep the rig quiet for HOA gates.',
      local: 'Send the gate code with the booking. Stall height matters in the village garages.',
    },
    {
      slug: 'brentwood',
      name: 'Brentwood',
      headline: 'Long driveways north of Sunset.',
      body: 'Brentwood estates collect tree debris and irrigation spots. The visit is scheduled so we are not blocking a shared motor court, and the wash never leaves the mat.',
      local: 'Shaded driveways are ideal for gloss work. Tell us if the car lives under oaks.',
    },
    {
      slug: 'westwood',
      name: 'Westwood',
      headline: 'Village condos and campus towers.',
      body: 'Westwood cars often live in stacked underground garages near the village. The battery rig and the containment mat are how we work a stall without a hose to the street.',
      local: 'Guest stalls and loading zones need a window that matches building rules.',
    },
    {
      slug: 'century-city',
      name: 'Century City',
      headline: 'High-rise garages between office and home.',
      body: 'Century City paint sits all week in a tower and picks up brake dust. We book the stall, roll in quiet, and keep every rinse on the mat.',
      local: 'Loading-dock access is faster than a visitor elevator. Add the level and stall in the notes.',
    },
    {
      slug: 'beverly-hills',
      name: 'Beverly Hills',
      headline: 'Motor courts and dark, delicate paint.',
      body: 'Beverly Hills finishes show every towel mark. We arrive on the agreed window, work paint-safe products, and leave the roof alone.',
      local: 'If the house requires a call from the gate, put the name on the booking.',
    },
    {
      slug: 'west-la',
      name: 'West LA',
      headline: 'Sawtelle and Barrington condos.',
      body: 'West LA is a mix of street-adjacent podiums and small guest stalls. We pick a window that fits the stall and keep the setup inside the mat.',
      local: 'Tight guest parking is normal. A mid-day window is usually easier than the evening rush.',
    },
    {
      slug: 'santa-monica',
      name: 'Santa Monica',
      headline: 'Salt air east of the bluffs.',
      body: 'Santa Monica cars wear a salt film year-round. We are city licensed here, and the de-iron wash plus sealant is the maintenance that actually matches this air.',
      local: 'Permit streets and alley garages both work if the mat can sit flat.',
    },
    {
      slug: 'culver-city',
      name: 'Culver City',
      headline: 'Studio lots and new courtyard housing.',
      body: 'Culver City mixes production dust, tree sap, and new podium garages. We treat each address as its own access problem and keep water off the courtyard drains.',
      local: 'If the car is in a studio lot, confirm visitor hours before you choose a window.',
    },
    {
      slug: 'playa-vista',
      name: 'Playa Vista',
      headline: 'Campus garages and a lot of EVs.',
      body: 'Playa Vista garages are clean, painted, and strict. The quiet electric rig and the containment mat are the reason this address works. EV paint gets the same careful wash as any other finish.',
      local: 'Tell us if the stall has a charger cable so we can work around it.',
    },
    {
      slug: 'venice',
      name: 'Venice',
      headline: 'Narrow walks and coastal film on the glass.',
      body: 'Venice streets are tight and the air is salty. We only set up where the mat sits fully under the car, and we do not run water toward the walk street.',
      local: 'Alley access is often better than the front walk. Note the best side in the address.',
    },
    {
      slug: 'marina-del-rey',
      name: 'Marina del Rey',
      headline: 'Marina humidity and podium parking.',
      body: 'Marina air holds moisture and metal dust. Glass and paint film over faster here. The wash is de-ironed, and the mat stays between the car and the garage deck.',
      local: 'Podium clearance varies by building. Low stalls are fine for the rig if you can open the doors.',
    },
    {
      slug: 'playa-del-rey',
      name: 'Playa del Rey',
      headline: 'Bluff wind, sand, and smaller driveways.',
      body: 'Playa del Rey cars pick up sand and salt on the same day. We stage the mat square on short driveways and keep the setup inside the property line.',
      local: 'Wind off the bluff matters for drying. A morning window is usually cleaner.',
    },
    {
      slug: 'el-segundo',
      name: 'El Segundo',
      headline: 'Ocean wind beside the aviation corridor.',
      body: 'El Segundo paint sees salt plus fine dust from the coast. Newer garages here are strict about water. The containment mat is not optional on these jobs.',
      local: 'If the building posts a wash ban, mention it. The mat is how we stay inside that rule.',
    },
    {
      slug: 'manhattan-beach',
      name: 'Manhattan Beach',
      headline: 'Sand, walk-street garages, and family SUVs.',
      body: 'Manhattan Beach sand lives in carpets and along the rockers. Interiors and full-size SUVs are priced for that, and exterior work stays on the mat.',
      local: 'Walk-street garages need a window when the alley is clear. Add a gate note.',
    },
    {
      slug: 'hermosa-beach',
      name: 'Hermosa Beach',
      headline: 'Short driveways and a steady salt film.',
      body: 'Hermosa driveways are short and the air is wet with salt. We square the mat, work the panels we are allowed to touch, and leave the roof alone.',
      local: 'If the car has to move for a neighbor, book the 8:00 AM window.',
    },
  ] satisfies AreaCopy[]).map(withCity),
}

export function seedRigs(now = Date.now()): Rig[] {
  const day = new Date(now)
  day.setHours(12, 0, 0, 0)
  const plus = (days: number, time: string) => {
    const next = new Date(day)
    next.setDate(day.getDate() + days)
    return new Date(atClock(toDateKey(next), time)).toISOString()
  }
  return [
    {
      id: 'rig-1',
      name: 'Rig 1',
      technicianName: 'Alex',
      active: true,
      color: '#D4AF37',
      workingHours: weekHours(),
      googleCalendarConnected: false,
      mockBusyBlocks: [
        { start: plus(1, '10:00'), end: plus(1, '11:30') },
        { start: plus(2, '13:00'), end: plus(2, '15:00') },
      ],
    },
  ]
}

export { seedSchedulingSettings }
