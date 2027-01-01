export interface Bundesland {
  code: string;
  name: string;
}

export const BUNDESLAENDER: Bundesland[] = [
  { code: 'BW', name: 'Baden-Württemberg' },
  { code: 'BY', name: 'Bayern' },
  { code: 'BE', name: 'Berlin' },
  { code: 'BB', name: 'Brandenburg' },
  { code: 'HB', name: 'Bremen' },
  { code: 'HH', name: 'Hamburg' },
  { code: 'HE', name: 'Hessen' },
  { code: 'MV', name: 'Mecklenburg-Vorpommern' },
  { code: 'NI', name: 'Niedersachsen' },
  { code: 'NW', name: 'Nordrhein-Westfalen' },
  { code: 'RP', name: 'Rheinland-Pfalz' },
  { code: 'SL', name: 'Saarland' },
  { code: 'SN', name: 'Sachsen' },
  { code: 'ST', name: 'Sachsen-Anhalt' },
  { code: 'SH', name: 'Schleswig-Holstein' },
  { code: 'TH', name: 'Thüringen' },
];

// Anonymous Gregorian Easter Sunday algorithm (valid for all Gregorian years)
function getEasterSunday(year: number): Date {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31); // 3=March, 4=April
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(year, month - 1, day);
}

function addDays(date: Date, days: number): Date {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  d.setDate(d.getDate() + days);
  return d;
}

function toKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

// Buß- und Bettag (Wednesday before Nov 23, Sachsen only)
function getBussUndBettag(year: number): Date {
  const nov22 = new Date(year, 10, 22);
  const dow = nov22.getDay(); // 0=Sun..3=Wed..6=Sat
  const offset = (dow - 3 + 7) % 7;
  return addDays(nov22, -offset);
}

export function getGermanHolidays(year: number, stateCode: string): Map<string, string> {
  const map = new Map<string, string>();
  const easter = getEasterSunday(year);

  const set = (d: Date, name: string) => map.set(toKey(d), name);

  // Bundesweite Feiertage
  set(new Date(year, 0, 1), 'Neujahr');
  set(addDays(easter, -2), 'Karfreitag');
  set(addDays(easter, 1), 'Ostermontag');
  set(new Date(year, 4, 1), 'Tag der Arbeit');
  set(addDays(easter, 39), 'Christi Himmelfahrt');
  set(addDays(easter, 50), 'Pfingstmontag');
  set(new Date(year, 9, 3), 'Tag der Deutschen Einheit');
  set(new Date(year, 11, 25), '1. Weihnachtstag');
  set(new Date(year, 11, 26), '2. Weihnachtstag');

  // Regionale Feiertage nach Bundesland
  if (['BW', 'BY', 'ST'].includes(stateCode)) {
    set(new Date(year, 0, 6), 'Heilige Drei Könige');
  }
  if (['BE', 'MV'].includes(stateCode)) {
    set(new Date(year, 2, 8), 'Internationaler Frauentag');
  }
  if (['BW', 'BY', 'HE', 'NW', 'RP', 'SL'].includes(stateCode)) {
    set(addDays(easter, 60), 'Fronleichnam');
  }
  if (stateCode === 'SL') {
    set(new Date(year, 7, 15), 'Mariä Himmelfahrt');
  }
  if (stateCode === 'TH') {
    set(new Date(year, 8, 20), 'Weltkindertag');
  }
  if (['BB', 'HB', 'HH', 'MV', 'NI', 'SN', 'ST', 'SH', 'TH'].includes(stateCode)) {
    set(new Date(year, 9, 31), 'Reformationstag');
  }
  if (['BW', 'BY', 'NW', 'RP', 'SL'].includes(stateCode)) {
    set(new Date(year, 10, 1), 'Allerheiligen');
  }
  if (stateCode === 'SN') {
    set(getBussUndBettag(year), 'Buß- und Bettag');
  }

  return map;
}

export interface DeadlineResult {
  rawEnd: Date;
  finalEnd: Date;
  shiftedReason: string | null;
}

/**
 * Berechnet Fristende nach §§ 187 Abs. 1, 188 Abs. 1/2, 193 BGB.
 * Eingangsdatum (Zugang) wird nicht mitgezählt (§ 187 Abs. 1 BGB).
 * Fällt das Fristende auf Samstag, Sonntag oder gesetzlichen Feiertag,
 * verschiebt es sich auf den nächsten Werktag (§ 193 BGB).
 */
export function calculateBetrVGDeadline(
  receivedIso: string,
  daysToAdd: number,
  stateCode: string
): DeadlineResult | null {
  const parts = receivedIso.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return null;

  const start = new Date(parts[0], parts[1] - 1, parts[2]);
  const rawEnd = addDays(start, daysToAdd);

  let current = new Date(rawEnd.getTime());
  const reasons: string[] = [];

  for (let guard = 0; guard < 10; guard++) {
    const dow = current.getDay();
    const holidays = getGermanHolidays(current.getFullYear(), stateCode);
    const holidayName = holidays.get(toKey(current));

    if (dow === 6) {
      reasons.push('Samstag');
      current = addDays(current, 1);
    } else if (dow === 0) {
      reasons.push('Sonntag');
      current = addDays(current, 1);
    } else if (holidayName) {
      reasons.push(`Feiertag (${holidayName})`);
      current = addDays(current, 1);
    } else {
      break;
    }
  }

  return {
    rawEnd,
    finalEnd: current,
    shiftedReason:
      reasons.length > 0
        ? `Fristende gem. § 193 BGB verschoben wegen ${[...new Set(reasons)].join(' & ')}`
        : null,
  };
}

export function formatLongDateDe(d: Date): string {
  return d.toLocaleDateString('de-DE', {
    weekday: 'long',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

// Exakte gesetzliche Staffeln nach § 9 und § 38 BetrVG
export function calculateBrSize(employees: number): number {
  if (employees < 5) return 0;
  if (employees <= 20) return 1;
  if (employees <= 50) return 3;
  if (employees <= 100) return 5;
  if (employees <= 200) return 7;
  if (employees <= 400) return 9;
  if (employees <= 700) return 11;
  if (employees <= 1000) return 13;
  if (employees <= 1500) return 15;
  if (employees <= 2000) return 17;
  if (employees <= 2500) return 19;
  if (employees <= 3000) return 21;
  if (employees <= 3500) return 23;
  if (employees <= 4000) return 25;
  if (employees <= 4500) return 27;
  if (employees <= 5000) return 29;
  if (employees <= 6000) return 31;
  if (employees <= 7000) return 33;
  if (employees <= 9000) return 35;
  const extraSteps = Math.ceil((employees - 9000) / 3000);
  return 35 + extraSteps * 2;
}

export function calculateFreistellungen(employees: number): number {
  if (employees < 200) return 0;
  if (employees <= 500) return 1;
  if (employees <= 900) return 2;
  if (employees <= 1500) return 3;
  if (employees <= 2000) return 4;
  if (employees <= 3000) return 5;
  if (employees <= 4000) return 6;
  if (employees <= 5000) return 7;
  if (employees <= 6000) return 8;
  if (employees <= 7000) return 9;
  if (employees <= 8000) return 10;
  if (employees <= 9000) return 11;
  if (employees <= 10000) return 12;
  const extraSteps = Math.ceil((employees - 10000) / 2000);
  return 12 + extraSteps;
}
