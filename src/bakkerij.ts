import { dagenTussen, bestaat, leesbaar, plusDagen, vandaag, volgendeMaandag } from "./datum.ts";

export const MAX_AGENDA = 20;
export const MAX_LOGBOEK = 12;
export const MAX_ONDERWERP = 120;
export const MAX_TEKST = 1500;
export const MAX_TITEL = 100;

/** Een fout die de AI (of de bezoeker) mag lezen. */
export class Weigering extends Error {}

type FactuurBasis = { nummer: string; klant: string; bedrag: number; vervaltOver: number; betaald: boolean };

// De vervaldatums schuiven mee met vandaag, zodat de demo altijd klopt.
const FACTUREN: FactuurBasis[] = [
  { nummer: "F-118", klant: "Feestzaal De Linde", bedrag: 486, vervaltOver: -63, betaald: false },
  { nummer: "F-121", klant: "Brasserie Het Plein", bedrag: 312.5, vervaltOver: -49, betaald: false },
  { nummer: "F-124", klant: "Basisschool De Kiem", bedrag: 145, vervaltOver: -45, betaald: true },
  { nummer: "F-130", klant: "B&B Molenzicht", bedrag: 98.4, vervaltOver: -17, betaald: false },
  { nummer: "F-133", klant: "Chiro", bedrag: 210, vervaltOver: -10, betaald: true },
  { nummer: "F-137", klant: "Traiteur Janssens", bedrag: 264, vervaltOver: 4, betaald: false },
];

export type Factuur = {
  nummer: string;
  klant: string;
  bedrag_euro: number;
  vervaldatum: string;
  status: "betaald" | "onbetaald";
  dagen_te_laat: number;
};

export type Herinnering = {
  factuur: string;
  klant: string;
  onderwerp: string;
  tekst: string;
  status: "klaargezet" | "verstuurd";
};

export type Afspraak = { datum: string; start: string; einde: string; titel: string; door_ai: boolean };
export type LogRegel = { tijd: string; tekst: string };

export function facturen(nu = new Date()): Factuur[] {
  const dag = vandaag(nu);
  return FACTUREN.map((f) => {
    const vervaldatum = plusDagen(dag, f.vervaltOver);
    return {
      nummer: f.nummer,
      klant: f.klant,
      bedrag_euro: f.bedrag,
      vervaldatum,
      status: f.betaald ? "betaald" : "onbetaald",
      dagen_te_laat: f.betaald ? 0 : Math.max(0, dagenTussen(vervaldatum, dag)),
    };
  });
}

function minuten(tijd: string): number {
  const [u, m] = tijd.split(":").map(Number);
  return u! * 60 + m!;
}

function alsTijd(min: number): string {
  return `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;
}

export class Bakkerij {
  herinneringen: Herinnering[] = [];
  agenda: Afspraak[];
  logboek: LogRegel[] = [];

  constructor(nu = new Date()) {
    const maandag = volgendeMaandag(vandaag(nu));
    const vast = (dag: number, start: string, einde: string, titel: string): Afspraak => ({
      datum: plusDagen(maandag, dag),
      start,
      einde,
      titel,
      door_ai: false,
    });
    this.agenda = [
      vast(0, "09:00", "10:00", "Levering bloem en boter"),
      vast(1, "14:00", "15:00", "Afspraak met de boekhouder"),
      vast(2, "09:30", "11:00", "Onderhoud van de oven"),
    ];
  }

  noteer(tekst: string, nu = new Date()): void {
    this.logboek.unshift({ tijd: nu.toISOString(), tekst });
    this.logboek.length = Math.min(this.logboek.length, MAX_LOGBOEK);
  }

  zetHerinneringKlaar(nummer: string, onderwerp: string, tekst: string): Herinnering {
    const factuur = facturen().find((f) => f.nummer === nummer.trim().toUpperCase());
    if (!factuur) throw new Weigering(`Factuur ${nummer} bestaat niet. Bekijk eerst de facturen.`);
    if (factuur.status === "betaald") {
      throw new Weigering(`${factuur.klant} heeft ${factuur.nummer} al betaald. Een herinnering is niet nodig.`);
    }
    const bestaand = this.herinneringen.find((h) => h.factuur === factuur.nummer);
    if (bestaand?.status === "verstuurd") {
      throw new Weigering(`De herinnering voor ${factuur.klant} is al verstuurd.`);
    }
    // Eén herinnering per factuur: een nieuwe versie vervangt de vorige.
    const nieuw: Herinnering = {
      factuur: factuur.nummer,
      klant: factuur.klant,
      onderwerp,
      tekst,
      status: "klaargezet",
    };
    if (bestaand) Object.assign(bestaand, nieuw);
    else this.herinneringen.push(nieuw);
    this.noteer(`Zette een herinnering klaar voor ${factuur.klant}`);
    return nieuw;
  }

  /** Alleen de website roept dit aan. De AI heeft hier geen knop voor. */
  verstuur(nummer: string): void {
    const h = this.herinneringen.find((x) => x.factuur === nummer);
    if (!h) throw new Weigering("Deze herinnering bestaat niet meer.");
    h.status = "verstuurd";
  }

  planIn(titel: string, datum: string, start: string, duur: number, nu = new Date()): Afspraak {
    if (this.agenda.length >= MAX_AGENDA) {
      throw new Weigering(`De agenda van deze demo zit vol (maximaal ${MAX_AGENDA} afspraken).`);
    }
    const dag = vandaag(nu);
    if (!bestaat(datum)) throw new Weigering(`${datum} is geen bestaande datum.`);
    if (datum < dag || datum > plusDagen(dag, 60)) {
      throw new Weigering(`Kies een datum tussen ${dag} en ${plusDagen(dag, 60)}.`);
    }
    const van = minuten(start);
    const tot = van + duur;
    if (tot >= 24 * 60) throw new Weigering("De afspraak moet voor middernacht eindigen.");
    const botst = this.agenda.find((a) => a.datum === datum && van < minuten(a.einde) && minuten(a.start) < tot);
    if (botst) {
      throw new Weigering(`Dan staat er al iets: ${botst.titel} (${botst.start} tot ${botst.einde}). Kies een ander moment.`);
    }
    const afspraak: Afspraak = { datum, start, einde: alsTijd(tot), titel, door_ai: true };
    this.agenda.push(afspraak);
    this.agenda.sort((a, b) => `${a.datum}${a.start}`.localeCompare(`${b.datum}${b.start}`));
    this.noteer(`Plande iets in op ${leesbaar(datum)} om ${start}`);
    return afspraak;
  }

  overzicht() {
    return {
      vandaag: vandaag(),
      facturen: facturen(),
      herinneringen: this.herinneringen,
      agenda: this.agenda,
      logboek: this.logboek,
    };
  }
}
