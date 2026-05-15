const pad2 = (n: number) => String(n).padStart(2, '0');

/** Hour of day (0–23) in the host system's local timezone. */
export function getHourInLocal(date: Date): number {
  return date.getHours();
}

/** Local wall-clock time as `HH:mm` (e.g. `20:56`). */
export function formatLocalTime(date: Date): string {
  return `${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
}

/** IANA timezone name for the running process (e.g. `Asia/Kolkata`, `America/New_York`). */
export function getLocalTimeZone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone;
}

function formatOffset(date: Date): string {
  const offsetMinutes = -date.getTimezoneOffset();
  const sign = offsetMinutes >= 0 ? '+' : '-';
  const abs = Math.abs(offsetMinutes);
  const hours = String(Math.floor(abs / 60)).padStart(2, '0');
  const minutes = String(abs % 60).padStart(2, '0');
  return `${sign}${hours}:${minutes}`;
}

/** ISO-8601 timestamp in the system's local timezone (with numeric offset). */
export function toIsoStringInLocal(date: Date): string {
  const year = date.getFullYear();
  const month = pad2(date.getMonth() + 1);
  const day = pad2(date.getDate());
  const hour = pad2(date.getHours());
  const minute = pad2(date.getMinutes());
  const second = pad2(date.getSeconds());
  const ms = date.getMilliseconds();
  const fractional = ms > 0 ? `.${String(ms).padStart(3, '0')}` : '';
  return `${year}-${month}-${day}T${hour}:${minute}:${second}${fractional}${formatOffset(date)}`;
}
