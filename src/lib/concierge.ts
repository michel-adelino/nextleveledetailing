import type { Catalog } from '../types'
import { formatMoney } from './format'
import { allItems } from './pricing'

const OUTSIDE = [
  'malibu',
  'pasadena',
  'hollywood',
  'downtown',
  'inglewood',
  'long beach',
  'torrance',
  'redondo',
  'calabasas',
  'glendale',
  'burbank',
  'compton',
  'lax',
]

export function conciergeReply(
  question: string,
  catalog: Catalog,
): { text: string; book?: boolean } {
  const q = question.toLowerCase().trim()
  const phone = catalog.settings.phoneDisplay
  const has = (...words: string[]) => words.some((word) => q.includes(word))

  if (!q) return { text: 'Ask about a service, a neighborhood, or a house rule.' }

  if (has('roof', 'sky')) {
    return {
      text: 'We never work on the roof (the “sky”) of a car. That rule is on every service and on the waiver you sign before arrival.',
    }
  }

  if (has('hoa', 'underground', 'garage', 'runoff', 'containment', 'battery', 'quiet')) {
    return {
      text: 'The rig is battery-powered and quiet. Wash water stays on a zero-runoff containment mat, which is why the setup is approved for strict HOAs and underground garages.',
    }
  }

  if (has('salt', 'ocean', 'oxid', 'marine')) {
    return {
      text: 'Salt air leaves a film on paint and glass and speeds oxidation. The wash is de-ironed, and a sealant or gloss step slows that film between visits. It does not remove chips.',
    }
  }

  if (has('ev', 'tesla', 'ppf', 'clear bra', 'ceramic')) {
    return {
      text: 'Washes and pads are chosen for luxury paint and EVs. Polishing does not remove deep rock chips or scratches through the clear coat, and we do not cut film or work the roof.',
    }
  }

  if (has('video', 'camera', 'privacy', 'plate', 'blur', 'face')) {
    return {
      text: 'The job is recorded for insurance and for work-only social clips. Addresses, house numbers, license plates, faces, and people are blurred or cut out.',
    }
  }

  if (has('cancel', 'reschedule', 'move my')) {
    return {
      text: `Move a booking from the link on your confirmation. Rescheduling is free until 12 hours before the window. Inside 12 hours, call or text ${phone}.`,
    }
  }

  if (has('fee', 'surcharge', 'apple pay', 'google pay', 'installment', 'upfront', 'stripe')) {
    return {
      text: 'The visit is paid 100% upfront by card, Apple Pay, Google Pay, or 4 interest-free payments. No card fee and no convenience fee is added.',
      book: true,
    }
  }

  if (has('club', 'subscription', 'monthly', 'member')) {
    return { text: catalog.settings.clubBody, book: true }
  }

  if (has('pet', 'dog', 'cat')) {
    const pet = catalog.singles.find((item) => item.id === 'pet')
    const price = pet ? ` From ${formatMoney(pet.prices.coupe)} on a coupe or sedan.` : ''
    return {
      text: `Pet hair removal covers carpets, seats, and crevices.${price} It is booked on its own or added to a package.`,
      book: true,
    }
  }

  if (has('odor', 'smell', 'bio', 'smoke')) {
    return {
      text: 'Bio-Bombs is the odor reset. It is included with Diamond and can be booked with the engine bay wash on its own.',
      book: true,
    }
  }

  if (has('steam', 'extract')) {
    return {
      text: 'Inside Detail includes a vacuum, steam, and hot-water extraction where the fabric needs it. Leather is wiped, not soaked.',
      book: true,
    }
  }

  if (has('insur', 'bond', 'licen', 'ida', 'certified', 'famous detail')) {
    return {
      text: 'Next Level is insured and bonded, trained through IDA and Famous Detail Academy, and licensed with the City of Los Angeles and the City of Santa Monica.',
    }
  }

  if (has('8:00', '1:00', '5:00', 'window', 'what time', 'slot', 'available', 'book')) {
    return {
      text: 'Start times are offered through the day on a 30-minute grid. A travel buffer sits after each job, and a long correction has to finish by the evening cutoff.',
      book: true,
    }
  }

  const named = allItems(catalog).find((item) => q.includes(item.title.toLowerCase()))
  if (named) {
    return {
      text: `${named.title}: ${named.short} From ${formatMoney(named.prices.coupe)} for a coupe or sedan. The full checklist is on the service card.`,
      book: true,
    }
  }

  if (has('price', 'cost', 'how much', 'package', 'menu', 'diamond', 'platinum')) {
    const brief = catalog.packages
      .map((item) => `${item.title} from ${formatMoney(item.prices.coupe)}`)
      .join('. ')
    return {
      text: `Coupe and sedan starting prices. ${brief}. SUV and truck prices update when you choose a vehicle. Diamond also shows four equal installments.`,
      book: true,
    }
  }

  const area = catalog.areas.find((item) => q.includes(item.name.toLowerCase()))
  if (area) {
    return {
      text: `${area.name} is inside the core corridor. ${area.local}`,
      book: true,
    }
  }

  if (OUTSIDE.some((city) => q.includes(city)) || has('extended', 'outside', 'how far')) {
    return {
      text: `That is outside the core Westside and coastal corridor. Extended and high-ticket work is scheduled by phone or text at ${phone}.`,
    }
  }

  if (has('where', 'area', 'city', 'serve', 'location', 'neighborhood')) {
    const names = catalog.areas.map((item) => item.name).join(', ')
    return {
      text: `Online booking covers ${names}. Anywhere past that list is a phone or text conversation.`,
    }
  }

  return {
    text: `I only answer from the menu, the service area, and the house rules. For anything else, call or text ${phone}.`,
    book: true,
  }
}
