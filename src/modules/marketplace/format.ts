const TZ = "Africa/Nairobi";

export function formatDuration(min: number): string {
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m ? `${h} h ${m} min` : `${h} h`;
}

export function formatSessionDate(d: Date): string {
  return new Intl.DateTimeFormat("en-KE", { weekday: "short", day: "numeric", month: "short", timeZone: TZ }).format(d);
}

export function formatSessionTime(start: Date, end: Date): string {
  const f = new Intl.DateTimeFormat("en-KE", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: TZ });
  return `${f.format(start)} to ${f.format(end)}`;
}
