import { createReadStream, existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { isIP } from "node:net";
import { pathToFileURL } from "node:url";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { Bakkerij, Weigering } from "./bakkerij.ts";
import { Limiet } from "./limiet.ts";
import { maakMcp } from "./mcp.ts";
import { CODE, Opslag } from "./opslag.ts";

const MAX_BODY = 64 * 1024;

const pagina = (naam: string, type: string, cache = "no-cache") => ({
  inhoud: readFileSync(new URL(`../public/${naam}`, import.meta.url)),
  type,
  cache,
});
const LANG = "public, max-age=31536000, immutable";
const html = pagina("index.html", "text/html; charset=utf-8");
const BESTANDEN = new Map([
  ["/", html],
  ["/podium", html],
  ["/stijl.css", pagina("stijl.css", "text/css; charset=utf-8")],
  ["/app.js", pagina("app.js", "text/javascript; charset=utf-8")],
  ["/icoon.svg", pagina("icoon.svg", "image/svg+xml")],
  ["/fonts/bagel-fat-one.woff2", pagina("fonts/bagel-fat-one.woff2", "font/woff2", LANG)],
  ["/fonts/figtree.woff2", pagina("fonts/figtree.woff2", "font/woff2", LANG)],
]);

// De slides van de presentatie. Alleen bestanden die er bij de start staan worden geserveerd,
// en ze worden gestreamd: de video's zijn te groot om in het geheugen te houden.
const SOORT: Record<string, string> = {
  html: "text/html; charset=utf-8",
  js: "text/javascript; charset=utf-8",
  css: "text/css; charset=utf-8",
  woff2: "font/woff2",
  mp4: "video/mp4",
  jpg: "image/jpeg",
};
type Slide = { pad: URL; grootte: number; type: string; cache: string; etag: string };
function slides(): Map<string, Slide> {
  const map = new URL("../public/slides/", import.meta.url);
  const lijst = new Map<string, Slide>();
  if (!existsSync(map)) return lijst;
  for (const naam of readdirSync(map, { recursive: true, encoding: "utf8" })) {
    const pad = new URL(naam.split("/").map(encodeURIComponent).join("/"), map);
    const type = SOORT[naam.split(".").pop()!];
    const st = statSync(pad);
    if (!type || !st.isFile()) continue;
    const zwaar = type.startsWith("video/") || type.startsWith("image/") || type.startsWith("font/");
    lijst.set(`/slides/${naam}`, {
      pad,
      grootte: st.size,
      type,
      cache: zwaar ? "public, max-age=3600" : "no-cache",
      etag: `"${st.size.toString(36)}-${Math.trunc(st.mtimeMs).toString(36)}"`,
    });
  }
  const index = lijst.get("/slides/index.html");
  if (index) lijst.set("/slides/", index);
  return lijst;
}
const SLIDES = slides();

function dienSlide(req: IncomingMessage, res: ServerResponse, b: Slide): void {
  const kop = { "content-type": b.type, "cache-control": b.cache, etag: b.etag, "accept-ranges": "bytes" };
  if (req.headers["if-none-match"] === b.etag) {
    res.writeHead(304, kop);
    return void res.end();
  }
  let van = 0;
  let tot = b.grootte - 1;
  const bereik = req.headers.range;
  if (bereik) {
    const m = /^bytes=(\d*)-(\d*)$/.exec(bereik);
    if (m && (m[1] || m[2])) {
      if (m[1]) {
        van = Number(m[1]);
        if (m[2]) tot = Math.min(Number(m[2]), tot);
      } else van = Math.max(0, b.grootte - Number(m[2]));
    }
    if (!m || (!m[1] && !m[2]) || van > tot) {
      res.writeHead(416, { "content-range": `bytes */${b.grootte}` });
      return void res.end();
    }
  }
  res.writeHead(bereik ? 206 : 200, {
    ...kop,
    "content-length": tot - van + 1,
    ...(bereik ? { "content-range": `bytes ${van}-${tot}/${b.grootte}` } : {}),
  });
  if (req.method === "HEAD") return void res.end();
  const stroom = createReadStream(b.pad, { start: van, end: tot });
  stroom.on("error", () => res.destroy());
  res.on("close", () => stroom.destroy());
  stroom.pipe(res);
}

function bezoeker(req: IncomingMessage): string {
  const hop = String(req.headers["x-forwarded-for"] ?? "").split(",").pop()!.trim();
  return isIP(hop) ? hop : (req.socket.remoteAddress ?? "onbekend");
}

function json(res: ServerResponse, status: number, data: unknown): void {
  res.writeHead(status, { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" });
  res.end(JSON.stringify(data));
}

function rpcFout(res: ServerResponse, status: number, message: string): void {
  json(res, status, { jsonrpc: "2.0", error: { code: -32000, message }, id: null });
}

async function leesJson(req: IncomingMessage): Promise<unknown> {
  const stukken: Buffer[] = [];
  let grootte = 0;
  for await (const stuk of req) {
    grootte += stuk.length;
    if (grootte > MAX_BODY) throw new Weigering("Bericht te groot");
    stukken.push(stuk);
  }
  try {
    return JSON.parse(Buffer.concat(stukken).toString("utf8"));
  } catch {
    throw new Weigering("Ongeldige JSON");
  }
}

export function maakServer(opslag = new Opslag()) {
  // Ruim per adres: een hele zaal zit achter één wifi-adres, en alle gebruikers
  // van Claude of ChatGPT komen binnen vanaf dezelfde paar servers.
  const perAdres = new Limiet(1200, 60_000);
  const perBakkerij = new Limiet(120, 60_000);

  async function mcp(req: IncomingMessage, res: ServerResponse, code?: string): Promise<void> {
    if (req.method !== "POST") {
      res.setHeader("allow", "POST");
      return rpcFout(res, 405, "Gebruik POST");
    }
    if (code && !perBakkerij.mag(code)) return rpcFout(res, 429, "Even rustig aan: te veel vragen per minuut");
    const body = await leesJson(req);
    // Geen bundels: anders telt een bericht met duizend opdrachten als één vraag.
    if (Array.isArray(body)) return rpcFout(res, 400, "Stuur één bericht per keer");
    const server = code ? maakMcp(opslag.open(code), () => opslag.gewijzigd(code)) : maakMcp(new Bakkerij());
    const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
    res.on("close", () => void server.close());
    await server.connect(transport);
    await transport.handleRequest(req, res, body);
  }

  function stroom(req: IncomingMessage, res: ServerResponse, code: string): void {
    const stuur = (b: Bakkerij) => res.write(`data: ${JSON.stringify(b.overzicht())}\n\n`);
    let stop: (() => void) | undefined;
    const eerste: Bakkerij[] = [];
    stop = opslag.kijk(code, (b) => (res.headersSent ? stuur(b) : eerste.push(b)));
    res.writeHead(200, {
      "content-type": "text/event-stream",
      "cache-control": "no-store",
      "x-accel-buffering": "no",
    });
    eerste.forEach(stuur);
    const hartslag = setInterval(() => res.write(": hallo\n\n"), 20_000);
    req.on("close", () => {
      clearInterval(hartslag);
      stop?.();
    });
  }

  async function behandel(req: IncomingMessage, res: ServerResponse): Promise<void> {
    const pad = new URL(req.url ?? "/", "http://x").pathname;
    if (pad === "/healthz") return json(res, 200, { ok: true });

    res.setHeader("x-content-type-options", "nosniff");
    res.setHeader("referrer-policy", "no-referrer");
    res.setHeader(
      "content-security-policy",
      "default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self'; media-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
    );
    // Voor de limiet: een zaal achter één wifi-adres haalt samen veel video's op, en
    // vaste bestanden kosten niets. Cloudflare houdt ze bovendien in zijn cache.
    if (pad === "/slides") {
      res.writeHead(301, { location: "/slides/" });
      return void res.end();
    }
    const slide = SLIDES.get(pad);
    if (slide && (req.method === "GET" || req.method === "HEAD")) return dienSlide(req, res, slide);

    if (!perAdres.mag(bezoeker(req))) return rpcFout(res, 429, "Even rustig aan: te veel vragen per minuut");

    const bestand = BESTANDEN.get(pad);
    if (bestand && (req.method === "GET" || req.method === "HEAD")) {
      res.writeHead(200, { "content-type": bestand.type, "cache-control": bestand.cache });
      res.end(req.method === "HEAD" ? undefined : bestand.inhoud);
      return;
    }

    if (pad === "/mcp") return mcp(req, res);

    const [, b, code = "", actie, nummer, rest] = pad.split("/");
    if (b === "b" && CODE.test(code) && rest === undefined) {
      if (actie === "mcp" && nummer === undefined) return mcp(req, res, code);
      if (actie === "stroom" && nummer === undefined && req.method === "GET") return stroom(req, res, code);
      if (actie === "opnieuw" && nummer === undefined && req.method === "POST") {
        opslag.opnieuw(code);
        return json(res, 200, { ok: true });
      }
      if (actie === "verstuur" && nummer && req.method === "POST") {
        opslag.open(code).verstuur(nummer);
        opslag.gewijzigd(code);
        return json(res, 200, { ok: true });
      }
    }
    json(res, 404, { fout: "Niet gevonden" });
  }

  const server = createServer((req, res) => {
    behandel(req, res).catch((fout) => {
      const bekend = fout instanceof Weigering;
      if (!bekend) console.error(fout);
      if (res.headersSent) res.end();
      else rpcFout(res, bekend ? 400 : 500, bekend ? fout.message : "Er ging iets mis");
    });
  });
  const opruimen = setInterval(() => {
    opslag.ruimOp();
    perAdres.ruimOp();
    perBakkerij.ruimOp();
  }, 60_000);
  opruimen.unref();
  return server;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const poort = Number(process.env.PORT ?? 3000);
  const server = maakServer();
  server.listen(poort, () => console.log(`Bakkerij Jan is open op poort ${poort}`));
  process.on("SIGTERM", () => {
    server.close(() => process.exit(0));
    server.closeAllConnections();
  });
}
