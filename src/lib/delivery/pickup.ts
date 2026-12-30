// Pickup and delivery schedule. Shared by the cart pickers and the checkout check,
// so a customer can never submit a day the shop does not offer. Customers choose only a day:
// pickup is any time within the opening hours, and the courier calls ahead with the delivery time.
// Ordering for a day closes at 12:00 on that day itself.
type Hours = readonly [open: string, close: string];
export const pickupSchedule = {
  timeZone: 'Europe/Amsterdam',
  hours: ['09:00', '15:00'] as Hours,
  // Season 2026: weeks 45–47 Friday, 48–51 Tuesday and Friday (except 1 December), week 52 on 22 and 24 December, week 53 on 29–31 December.
  // Every other date is closed.
  dates: [
    '2026-11-06', '2026-11-13', '2026-11-20',
    '2026-11-24', '2026-11-27', '2026-12-04', '2026-12-08', '2026-12-11', '2026-12-15', '2026-12-18',
    '2026-12-22', '2026-12-24',
    '2026-12-29', '2026-12-30', '2026-12-31',
  ],
  // Dates with different pickup hours than `hours`.
  specialHours: {} as Record<string, Hours>,
  // Home delivery runs on the same dates.
  deliveryHours: ['13:00', '19:00'] as Hours,
  // Hour in Amsterdam on the day itself after which that day can no longer be ordered.
  orderCutoffHour: 12,
} as const;

const pickupHours = (date: string) => pickupSchedule.specialHours[date] ?? pickupSchedule.hours;
const longDay = (date: string) => dayLabel(date, { weekday: 'long', day: 'numeric', month: 'long' });

function amsterdamNow(now: Date) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: pickupSchedule.timeZone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' }).formatToParts(now).map(part => [part.type, part.value]));
  return { today: `${parts.year}-${parts.month}-${parts.day}`, hour: Number(parts.hour) };
}

// Season dates still open in Amsterdam: today stays on offer until the order cutoff.
function scheduleDays(now: Date) {
  const { today, hour } = amsterdamNow(now);
  return [...pickupSchedule.dates].sort().filter(date => date > today || (date === today && hour < pickupSchedule.orderCutoffHour));
}

export function pickupDays(now = new Date()): string[] {
  return scheduleDays(now);
}

export function isPickupDate(date: unknown, now = new Date()) {
  return typeof date === 'string' && pickupDays(now).includes(date);
}

export function formatPickupDate(date: string) {
  const [open, close] = pickupHours(date);
  return `${longDay(date)}, ${open}–${close}`;
}

export function deliveryDays(now = new Date()): string[] {
  return scheduleDays(now);
}

export function isDeliveryDate(date: unknown, now = new Date()) {
  return typeof date === 'string' && deliveryDays(now).includes(date);
}

export function formatDeliveryDate(date: string) {
  const [open, close] = pickupSchedule.deliveryHours;
  return `${longDay(date)}, ${open}–${close}`;
}

// Formats a YYYY-MM-DD calendar date; UTC on the plain date avoids daylight-saving shifts.
export function dayLabel(date: string, options: Intl.DateTimeFormatOptions) {
  const [year, month, day] = date.split('-').map(Number);
  return new Intl.DateTimeFormat('nl-NL', { timeZone: 'UTC', ...options }).format(new Date(Date.UTC(year, month - 1, day)));
}
