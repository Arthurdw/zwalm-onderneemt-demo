import { Bakkerij, Weigering } from "./bakkerij.ts";

// Elke bezoeker heeft een eigen bakkerij, achter een code die niet te raden is.
// Alles staat in het geheugen. Een onbekende code krijgt gewoon een verse
// bakkerij, dus een koppeling blijft ook na een herstart werken.

export const MAX_BAKKERIJEN = 1000;
export const MAX_KIJKERS = 5;
const WEG_NA = 24 * 60 * 60_000;

export const CODE = /^[a-z2-7]{16}$/;

type Luisteraar = (bakkerij: Bakkerij) => void;
type Plek = { bakkerij: Bakkerij; laatst: number; kijkers: Set<Luisteraar> };

export class Opslag {
  #plekken = new Map<string, Plek>();
  #max: number;

  constructor(max = MAX_BAKKERIJEN) {
    this.#max = max;
  }

  get aantal(): number {
    return this.#plekken.size;
  }

  #plek(code: string, nu = Date.now()): Plek {
    let plek = this.#plekken.get(code);
    if (!plek) {
      if (this.#plekken.size >= this.#max) this.#maakPlaats();
      if (this.#plekken.size >= this.#max) throw new Weigering("Het is even te druk in de demo. Probeer het straks opnieuw.");
      plek = { bakkerij: new Bakkerij(new Date(nu)), laatst: nu, kijkers: new Set() };
      this.#plekken.set(code, plek);
    }
    plek.laatst = nu;
    return plek;
  }

  /** Vol: de oudste bakkerij waar niemand naar kijkt, maakt plaats. */
  #maakPlaats(): void {
    let oudste: [string, Plek] | undefined;
    for (const rij of this.#plekken) {
      if (rij[1].kijkers.size === 0 && (!oudste || rij[1].laatst < oudste[1].laatst)) oudste = rij;
    }
    if (oudste) this.#plekken.delete(oudste[0]);
  }

  ruimOp(nu = Date.now()): void {
    for (const [code, plek] of this.#plekken) {
      if (plek.kijkers.size === 0 && nu - plek.laatst > WEG_NA) this.#plekken.delete(code);
    }
  }

  open(code: string, nu = Date.now()): Bakkerij {
    return this.#plek(code, nu).bakkerij;
  }

  gewijzigd(code: string): void {
    const plek = this.#plekken.get(code);
    plek?.kijkers.forEach((k) => k(plek.bakkerij));
  }

  opnieuw(code: string): void {
    this.#plek(code).bakkerij = new Bakkerij();
    this.gewijzigd(code);
  }

  kijk(code: string, kijker: Luisteraar): () => void {
    const plek = this.#plek(code);
    if (plek.kijkers.size >= MAX_KIJKERS) throw new Weigering("Deze bakkerij staat al in te veel vensters open.");
    plek.kijkers.add(kijker);
    kijker(plek.bakkerij);
    return () => {
      plek.kijkers.delete(kijker);
      plek.laatst = Date.now();
    };
  }
}
