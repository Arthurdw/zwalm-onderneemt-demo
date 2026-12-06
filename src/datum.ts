// Alle datums zijn kalenderdagen in Brussel, als "2026-12-14".

const brussel = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Europe/Brussels",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export function vandaag(nu = new Date()): string {
  return brussel.format(nu);
}

export function plusDagen(datum: string, dagen: number): string {
  const d = new Date(`${datum}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + dagen);
  return d.toISOString().slice(0, 10);
}

export function dagenTussen(van: string, tot: string): number {
  return Math.round((Date.parse(`${tot}T00:00:00Z`) - Date.parse(`${van}T00:00:00Z`)) / 86_400_000);
}

export function volgendeMaandag(datum: string): string {
  const weekdag = new Date(`${datum}T00:00:00Z`).getUTCDay(); // zondag = 0
  return plusDagen(datum, weekdag === 0 ? 1 : 8 - weekdag);
}

export function bestaat(datum: string): boolean {
  const t = Date.parse(`${datum}T00:00:00Z`);
  return !Number.isNaN(t) && new Date(t).toISOString().slice(0, 10) === datum;
}

const voluit = new Intl.DateTimeFormat("nl-BE", {
  timeZone: "UTC",
  weekday: "long",
  day: "numeric",
  month: "long",
});

export function leesbaar(datum: string): string {
  return voluit.format(new Date(`${datum}T00:00:00Z`));
}
