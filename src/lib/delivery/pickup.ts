// Pickup schedule at Pretoriusstraat 35. Shared by the cart picker and the checkout check,
// so a customer can never submit a moment the shop does not offer.
type Hours = readonly [open: string, close: string];
export const pickupSchedule = {
  timeZone: 'Europe/Amsterdam',
  slotMinutes: 30,
  // A slot must start at least this long after the order, so there is time to bake.
  leadMinutes: 120,
  hours: ['09:00', '15:00'] as Hours,
  // Season 2026: weeks 45–47 Friday, 48–51 Tuesday and Friday (except 1 December), week 52 on 22 and 26 December, week 53 on 29–31 December.
  // Every other date is closed for pickup.
  dates: [
    '2026-11-06', '2026-11-13', '2026-11-20',
    '2026-11-24', '2026-11-27', '2026-12-04', '2026-12-08', '2026-12-11', '2026-12-15', '2026-12-18',
    '2026-12-22', '2026-12-26',
    '2026-12-29', '2026-12-30', '2026-12-31',
  ],
  // Dates with different opening hours than `hours`.
  specialHours: {} as Record<string, Hours>,
  // Home delivery runs on the same dates; the courier calls ahead with the exact time.
  deliveryHours: ['13:00', '19:00'] as Hours,
} as const;

export interface PickupDay { date: string; label: string; slots: string[] }
const pad = (value: number) => String(value).padStart(2, '0');
const minutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
const clock = (total: number) => `${pad(Math.floor(total / 60))}:${pad(total % 60)}`;

function amsterdamNow(now: Date) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: pickupSchedule.timeZone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(now).map(part => [part.type, part.value]));
  return { year: Number(parts.year), month: Number(parts.month), day: Number(parts.day), minute: Number(parts.hour) * 60 + Number(parts.minute) };
}

export function pickupDays(now = new Date()): PickupDay[] {
  const today = amsterdamNow(now);
  const todayDate = `${today.year}-${pad(today.month)}-${pad(today.day)}`;
  const earliest = today.minute + pickupSchedule.leadMinutes;
  const days: PickupDay[] = [];
  for (const date of [...pickupSchedule.dates].sort()) {
    if (date < todayDate) continue;
    const hours = pickupSchedule.specialHours[date] ?? pickupSchedule.hours;
    const slots: string[] = [];
    for (let start = minutes(hours[0]); start + pickupSchedule.slotMinutes <= minutes(hours[1]); start += pickupSchedule.slotMinutes) {
      if (date > todayDate || start >= earliest) slots.push(clock(start));
    }
    if (slots.length) days.push({ date, label: dayLabel(date, { weekday: 'short', day: 'numeric', month: 'short' }), slots });
  }
  return days;
}

// Delivery days: the pickup dates, and today only while the lead time still fits before the delivery window opens.
export function deliveryDays(now = new Date()): string[] {
  const today = amsterdamNow(now);
  const todayDate = `${today.year}-${pad(today.month)}-${pad(today.day)}`;
  const sameDay = today.minute + pickupSchedule.leadMinutes <= minutes(pickupSchedule.deliveryHours[0]);
  return [...pickupSchedule.dates].sort().filter(date => date > todayDate || (date === todayDate && sameDay));
}

export function isDeliveryDate(date: unknown, now = new Date()) {
  return typeof date === 'string' && deliveryDays(now).includes(date);
}

export function formatDeliveryDate(date: string) {
  const [open, close] = pickupSchedule.deliveryHours;
  return `${dayLabel(date, { weekday: 'long', day: 'numeric', month: 'long' })}, ${open}–${close}`;
}

// Formats a YYYY-MM-DD calendar date; UTC on the plain date avoids daylight-saving shifts.
export function dayLabel(date: string, options: Intl.DateTimeFormatOptions) {
  const [year, month, day] = date.split('-').map(Number);
  return new Intl.DateTimeFormat('nl-NL', { timeZone: 'UTC', ...options }).format(new Date(Date.UTC(year, month - 1, day)));
}

export function isPickupSlot(date: unknown, time: unknown, now = new Date()) {
  return typeof date === 'string' && typeof time === 'string' && pickupDays(now).some(day => day.date === date && day.slots.includes(time));
}

export function formatPickupSlot(date: string, time: string) {
  return `${dayLabel(date, { weekday: 'long', day: 'numeric', month: 'long' })}, ${time}–${clock(minutes(time) + pickupSchedule.slotMinutes)}`;
}
