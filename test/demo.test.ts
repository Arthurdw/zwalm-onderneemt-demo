import assert from "node:assert/strict";
import type { AddressInfo } from "node:net";
import { after, before, test } from "node:test";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { Bakkerij, MAX_AGENDA, facturen } from "../src/bakkerij.ts";
import { plusDagen, vandaag, volgendeMaandag } from "../src/datum.ts";
import { Opslag } from "../src/opslag.ts";
import { maakServer } from "../src/server.ts";

const A = "a".repeat(16);
const B = "b".repeat(16);
const opslag = new Opslag();
const server = maakServer(opslag);
let url = "";

before(async () => {
  await new Promise<void>((ok) => server.listen(0, ok));
  url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
after(() => {
  server.close();
  server.closeAllConnections();
});

async function verbind(pad: string) {
  const client = new Client({ name: "test", version: "1" });
  await client.connect(new StreamableHTTPClientTransport(new URL(url + pad)));
  const roep = async (name: string, args = {}) => {
    const r = (await client.callTool({ name, arguments: args })) as { isError?: boolean; content: { text: string }[] };
    return { fout: !!r.isError, tekst: r.content[0]!.text };
  };
  return { client, roep };
}

test("op 14 december 2026 kloppen de datums met het verhaal", () => {
  const f = facturen(new Date("2026-12-14T19:00:00Z"));
  assert.deepEqual(f.map((x) => x.vervaldatum), ["2026-10-12", "2026-10-26", "2026-10-30", "2026-11-27", "2026-12-04", "2026-12-18"]);
  assert.deepEqual(f.filter((x) => x.dagen_te_laat > 30).map((x) => x.klant), ["Feestzaal De Linde", "Brasserie Het Plein"]);
  assert.equal(volgendeMaandag("2026-12-14"), "2026-12-21");
  assert.equal(volgendeMaandag("2026-12-13"), "2026-12-14");
});

test("de hele demo via een echte MCP-client, zonder login", async () => {
  const { client, roep } = await verbind(`/b/${A}/mcp`);
  const namen = (await client.listTools()).tools.map((t) => t.name);
  assert.deepEqual(namen, ["facturen_bekijken", "agenda_bekijken", "herinnering_klaarzetten", "afspraak_inplannen"]);

  const laat = JSON.parse((await roep("facturen_bekijken", { meer_dan_dagen_te_laat: 30 })).tekst).facturen;
  assert.equal(laat.length, 2);
  for (const f of laat) {
    const r = await roep("herinnering_klaarzetten", { factuurnummer: f.nummer, onderwerp: "Herinnering", tekst: "Dag" });
    assert.equal(r.fout, false);
  }
  const maandag = volgendeMaandag(vandaag());
  assert.equal((await roep("afspraak_inplannen", { titel: "Bellen", datum: maandag, start: "09:30" })).fout, true);
  assert.equal((await roep("afspraak_inplannen", { titel: "Bellen", datum: maandag, start: "10:00" })).fout, false);
  assert.equal((await roep("herinnering_klaarzetten", { factuurnummer: "F-124", onderwerp: "x", tekst: "x" })).fout, true);
  assert.equal((await roep("herinnering_klaarzetten", { factuurnummer: "F-118", onderwerp: "x", tekst: "x".repeat(1501) })).fout, true);

  assert.deepEqual(opslag.open(A).herinneringen.map((h) => h.status), ["klaargezet", "klaargezet"]);
  assert.equal(opslag.open(B).herinneringen.length, 0, "een andere bakkerij merkt er niets van");

  assert.equal((await fetch(`${url}/b/${A}/verstuur/F-118`, { method: "POST" })).status, 200);
  assert.equal(opslag.open(A).herinneringen[0]!.status, "verstuurd");
  await fetch(`${url}/b/${A}/opnieuw`, { method: "POST" });
  assert.equal(opslag.open(A).herinneringen.length, 0);
  await client.close();
});

test("de gewone /mcp is alleen-lezen", async () => {
  const { client } = await verbind("/mcp");
  assert.deepEqual((await client.listTools()).tools.map((t) => t.name), ["facturen_bekijken", "agenda_bekijken"]);
  await client.close();
});

test("de agenda heeft een maximum", () => {
  const b = new Bakkerij();
  const dag = plusDagen(vandaag(), 30);
  for (let i = b.agenda.length; i < MAX_AGENDA; i++) b.planIn("x", dag, `${String(i).padStart(2, "0")}:00`, 30);
  assert.throws(() => b.planIn("x", plusDagen(dag, 1), "10:00", 30), /vol/);
  assert.throws(() => new Bakkerij().planIn("x", "2026-02-31", "10:00", 30), /bestaande datum/);
});

test("in een volle demo maakt de oudste bakkerij plaats, behalve als iemand ernaar kijkt", () => {
  const [C, D, E] = ["c", "d", "e"].map((l) => l.repeat(16)) as [string, string, string];
  const nu = Date.now();
  const o = new Opslag(3);
  o.kijk(A, () => {});
  const bekeken = o.open(A, nu - 3000);
  o.open(B, nu - 1000);
  const oudste = o.open(C, nu - 2000);
  const nieuw = o.open(D, nu);
  assert.equal(o.aantal, 3);
  assert.equal(o.open(A, nu), bekeken);
  assert.equal(o.open(D, nu), nieuw);
  assert.notEqual(o.open(C, nu), oudste);

  const vol = new Opslag(1);
  vol.kijk(A, () => {});
  assert.throws(() => vol.open(E), /druk/);
});

test("foute verzoeken worden netjes geweigerd", async () => {
  const post = (pad: string, body: string) =>
    fetch(url + pad, { method: "POST", body, headers: { "content-type": "application/json", accept: "application/json, text/event-stream" } });
  assert.equal((await post("/mcp", "[]")).status, 400);
  assert.equal((await post("/mcp", "{")).status, 400);
  assert.equal((await post("/mcp", `"${"x".repeat(70_000)}"`)).status, 400);
  assert.equal((await fetch(`${url}/mcp`)).status, 405);
  assert.equal((await post("/b/kort/mcp", "{}")).status, 404);
  assert.equal((await fetch(`${url}/.well-known/oauth-protected-resource`)).status, 404);
  assert.equal((await fetch(`${url}/`)).status, 200);
});

test("de slides staan op /slides, video's in stukken", async () => {
  const om = await fetch(`${url}/slides`, { redirect: "manual" });
  assert.equal(om.status, 301);
  assert.equal(om.headers.get("location"), "/slides/");
  const index = await fetch(`${url}/slides/`);
  assert.equal(index.status, 200);
  assert.match(await index.text(), /speel\.js/);
  assert.match(index.headers.get("content-security-policy")!, /media-src 'self'/);

  const heel = await fetch(`${url}/slides/clips/01.mp4`);
  const grootte = (await heel.arrayBuffer()).byteLength;
  assert.equal(heel.headers.get("content-type"), "video/mp4");
  const stuk = await fetch(`${url}/slides/clips/01.mp4`, { headers: { range: "bytes=100-199" } });
  assert.equal(stuk.status, 206);
  assert.equal(stuk.headers.get("content-range"), `bytes 100-199/${grootte}`);
  assert.equal((await stuk.arrayBuffer()).byteLength, 100);
  const staart = await fetch(`${url}/slides/clips/01.mp4`, { headers: { range: "bytes=-10" } });
  assert.equal(staart.headers.get("content-range"), `bytes ${grootte - 10}-${grootte - 1}/${grootte}`);
  assert.equal((await fetch(`${url}/slides/clips/01.mp4`, { headers: { range: `bytes=${grootte}-` } })).status, 416);
  assert.equal((await fetch(`${url}/slides/../src/server.ts`)).status, 404);
  assert.equal((await fetch(`${url}/slides/%2e%2e/src/server.ts`)).status, 404);
});
