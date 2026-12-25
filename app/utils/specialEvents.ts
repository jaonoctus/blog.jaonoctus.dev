export type SpecialEvent = 'newyear' | 'easter' | 'xmas'

export const SPECIAL_EVENT_DAYS = 5

export const SPECIAL_EVENT_LABELS: Record<SpecialEvent, string> = {
  newyear: 'Happy New Year',
  easter: 'Feliz Páscoa',
  xmas: 'Merry Christmas'
}

const SPECIAL_EVENTS = Object.keys(SPECIAL_EVENT_LABELS) as SpecialEvent[]

interface Ymd { year: number, month: number, day: number }

function easterSunday(year: number): { month: number, day: number } {
  const a = year % 19
  const b = Math.floor(year / 100)
  const c = year % 100
  const d = Math.floor(b / 4)
  const e = b % 4
  const f = Math.floor((b + 8) / 25)
  const g = Math.floor((b - f + 1) / 3)
  const h = (19 * a + b - d - g + 15) % 30
  const i = Math.floor(c / 4)
  const k = c % 4
  const l = (32 + 2 * e + 2 * i - h - k) % 7
  const m = Math.floor((a + 11 * h + 22 * l) / 451)
  const n = h + l - 7 * m + 114
  return { month: Math.floor(n / 31), day: (n % 31) + 1 }
}

function eventDate(event: SpecialEvent, year: number): Ymd {
  if (event === 'newyear') return { year, month: 1, day: 1 }
  if (event === 'xmas') return { year, month: 12, day: 25 }
  return { year, ...easterSunday(year) }
}

function dayNumber({ year, month, day }: Ymd): number {
  return Math.round(Date.UTC(year, month - 1, day) / 86_400_000)
}

export function specialEventOn(date: Ymd): SpecialEvent | null {
  const today = dayNumber(date)
  const reach = (SPECIAL_EVENT_DAYS - 1) / 2
  for (const year of [date.year - 1, date.year, date.year + 1]) {
    for (const event of SPECIAL_EVENTS) {
      if (Math.abs(today - dayNumber(eventDate(event, year))) <= reach) return event
    }
  }
  return null
}

export function brazilToday(now: Date = new Date()): Ymd {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Sao_Paulo',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric'
  }).formatToParts(now)
  const get = (type: string) => Number(parts.find(part => part.type === type)?.value)
  return { year: get('year'), month: get('month'), day: get('day') }
}
