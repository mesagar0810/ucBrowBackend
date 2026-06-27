
export const INDIA_TIMEZONE = 'Asia/Kolkata';


export function getEndOfToday(timeZone: string): Date {
  const today = new Date().toLocaleDateString('en-CA', { timeZone });
  const [y, m, d] = today.split('-').map(Number);
  const localEodMs = Date.UTC(y, m - 1, d, 23, 59, 59, 999);
  const ref = new Date(Date.UTC(y, m - 1, d, 12, 0, 0, 0));
  const offsetMs = getTimezoneOffsetMs(ref, timeZone);
  return new Date(localEodMs - offsetMs);
}


export function getStartOfToday(timeZone: string): Date {
  const today = new Date().toLocaleDateString('en-CA', { timeZone });
  const [y, m, d] = today.split('-').map(Number);
  const localSodMs = Date.UTC(y, m - 1, d, 0, 0, 0, 0);
  const ref = new Date(Date.UTC(y, m - 1, d, 12, 0, 0, 0));
  const offsetMs = getTimezoneOffsetMs(ref, timeZone);
  return new Date(localSodMs - offsetMs);
}


function getTimezoneOffsetMs(date: Date, timeZone: string): number {
  const parts = new Intl.DateTimeFormat('en', {
    timeZone,
    timeZoneName: 'longOffset',
  }).formatToParts(date);
  const tzPart = parts.find((p) => p.type === 'timeZoneName')?.value;
  if (!tzPart || !tzPart.startsWith('GMT')) return 0;
  const match = tzPart.match(/GMT([+-])(\d+)(?::(\d+))?/);
  if (!match) return 0;
  const sign = match[1] === '+' ? 1 : -1;
  const hours = parseInt(match[2], 10);
  const minutes = parseInt(match[3] ?? '0', 10);
  return sign * (hours * 3600 + minutes * 60) * 1000;
}
