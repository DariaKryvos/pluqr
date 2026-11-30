// Pickup and delivery schedule. Shared by the cart pickers and the checkout check,
// so a customer can never submit a day the shop does not offer. Customers choose only a day:
// pickup is any time within the opening hours, and the courier calls ahead with the delivery time.
type Hours = readonly [open: string, close: string];
export const pickupSchedule = {
  timeZone: 'Europe/Amsterdam',
  // Orders need this long before they can be collected or delivered, so there is time to bake.
  leadMinutes: 120,
  // Ordering for today closes once less than this is left of the pickup hours after the lead time.
  minPickupMinutes: 30,
  hours: ['09:00', '15:00'] as Hours,
  // Season 2026: weeks 45–47 Friday, 48–51 Tuesday and Friday (except 1 December), week 52 on 22 and 26 December, week 53 on 29–31 December.
  // Every other date is closed.
  dates: [
    '2026-11-06', '2026-11-13', '2026-11-20',
    '2026-11-24', '2026-11-27', '2026-12-04', '2026-12-08', '2026-12-11', '2026-12-15', '2026-12-18',
    '2026-12-22', '2026-12-26',
    '2026-12-29', '2026-12-30', '2026-12-31',
  ],
  // Dates with different pickup hours than `hours`.
  specialHours: {} as Record<string, Hours>,
  // Home delivery runs on the same dates.
  deliveryHours: ['13:00', '19:00'] as Hours,
} as const;

const pad = (value: number) => String(value).padStart(2, '0');
const minutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
const pickupHours = (date: string) => pickupSchedule.specialHours[date] ?? pickupSchedule.hours;
const longDay = (date: string) => dayLabel(date, { weekday: 'long', day: 'numeric', month: 'long' });

function amsterdamNow(now: Date) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: pickupSchedule.timeZone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(now).map(part => [part.type, part.value]));
  return { year: Number(parts.year), month: Number(parts.month), day: Number(parts.day), minute: Number(parts.hour) * 60 + Number(parts.minute) };
}

// Season dates from today on; today only while `openToday` says the lead time still fits.
function scheduleDays(now: Date, openToday: (date: string, earliest: number) => boolean) {
  const today = amsterdamNow(now);
  const todayDate = `${today.year}-${pad(today.month)}-${pad(today.day)}`;
  const earliest = today.minute + pickupSchedule.leadMinutes;
  return [...pickupSchedule.dates].sort().filter(date => date > todayDate || (date === todayDate && openToday(date, earliest)));
}

export function pickupDays(now = new Date()): string[] {
  return scheduleDays(now, (date, earliest) => earliest + pickupSchedule.minPickupMinutes <= minutes(pickupHours(date)[1]));
}

export function isPickupDate(date: unknown, now = new Date()) {
  return typeof date === 'string' && pickupDays(now).includes(date);
}

export function formatPickupDate(date: string) {
  const [open, close] = pickupHours(date);
  return `${longDay(date)}, ${open}–${close}`;
}

// Delivery days: today only while the lead time still fits before the delivery window opens.
export function deliveryDays(now = new Date()): string[] {
  return scheduleDays(now, (_, earliest) => earliest <= minutes(pickupSchedule.deliveryHours[0]));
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
