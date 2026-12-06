/** Telt per sleutel hoeveel er in het huidige tijdvak gebeurde. */
export class Limiet {
  #tellers = new Map<string, { aantal: number; tot: number }>();
  #max: number;
  #venster: number;

  constructor(max: number, vensterMs: number) {
    this.#max = max;
    this.#venster = vensterMs;
  }

  mag(sleutel: string, nu = Date.now()): boolean {
    let t = this.#tellers.get(sleutel);
    if (!t || t.tot <= nu) {
      if (this.#tellers.size > 10_000) this.ruimOp(nu);
      t = { aantal: 0, tot: nu + this.#venster };
      this.#tellers.set(sleutel, t);
    }
    return ++t.aantal <= this.#max;
  }

  ruimOp(nu = Date.now()): void {
    for (const [k, t] of this.#tellers) if (t.tot <= nu) this.#tellers.delete(k);
  }
}
