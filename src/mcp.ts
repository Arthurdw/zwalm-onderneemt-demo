import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { Bakkerij, MAX_ONDERWERP, MAX_TEKST, MAX_TITEL, Weigering, facturen } from "./bakkerij.ts";
import { leesbaar, vandaag } from "./datum.ts";

const UITLEG = `Dit is de administratie van Bakkerij Jan, een verzonnen bakkerij voor een demo. Alle klanten en bedragen zijn verzonnen.
Je kan facturen en de agenda bekijken, betalingsherinneringen klaarzetten en afspraken inplannen.
Je kan niets versturen: dat doet de gebruiker zelf, met de knop "Verstuur" op de demopagina.
Antwoord kort en in het Nederlands, tenzij de gebruiker een andere taal gebruikt. Onderteken herinneringen met "Bakkerij Jan".`;

const ALLEEN_LEZEN = { readOnlyHint: true, openWorldHint: false };
const SCHRIJVEN = { readOnlyHint: false, destructiveHint: false, openWorldHint: false };

function antwoord(data: unknown) {
  return { content: [{ type: "text" as const, text: JSON.stringify(data, null, 2) }] };
}

function probeer(actie: () => unknown) {
  try {
    return antwoord(actie());
  } catch (fout) {
    if (fout instanceof Weigering) return { ...antwoord({ fout: fout.message }), isError: true };
    throw fout;
  }
}

/** Zonder `gewijzigd` is de server alleen-lezen: dan bestaan de schrijftools niet. */
export function maakMcp(bakkerij: Bakkerij, gewijzigd?: () => void): McpServer {
  const server = new McpServer(
    { name: "bakkerij-jan", title: "Bakkerij Jan (demo)", version: "1.0.0" },
    { instructions: UITLEG },
  );

  const gelezen = (wat: string) => {
    bakkerij.noteer(wat);
    gewijzigd?.();
  };

  server.registerTool(
    "facturen_bekijken",
    {
      title: "Facturen bekijken",
      description: "Geeft de facturen van de bakkerij, met klant, bedrag, vervaldatum, status en hoeveel dagen ze te laat zijn.",
      inputSchema: {
        status: z.enum(["alle", "onbetaald", "betaald"]).default("alle"),
        meer_dan_dagen_te_laat: z.number().int().min(0).max(3650).optional()
          .describe("Alleen onbetaalde facturen die meer dan zoveel dagen over de vervaldatum zijn."),
      },
      annotations: ALLEEN_LEZEN,
    },
    ({ status, meer_dan_dagen_te_laat: grens }) => {
      gelezen("Bekeek de facturen");
      return antwoord({
        vandaag: vandaag(),
        facturen: facturen().filter(
          (f) => (status === "alle" || f.status === status) && (grens === undefined || f.dagen_te_laat > grens),
        ),
      });
    },
  );

  server.registerTool(
    "agenda_bekijken",
    {
      title: "Agenda bekijken",
      description: "Geeft de afspraken in de agenda van de bakker. Kijk hier voor je iets inplant.",
      inputSchema: {},
      annotations: ALLEEN_LEZEN,
    },
    () => {
      gelezen("Bekeek de agenda");
      return antwoord({
        vandaag: `${leesbaar(vandaag())} (${vandaag()})`,
        afspraken: bakkerij.agenda.map((a) => ({ dag: leesbaar(a.datum), ...a })),
      });
    },
  );

  if (!gewijzigd) return server;

  server.registerTool(
    "herinnering_klaarzetten",
    {
      title: "Herinnering klaarzetten",
      description:
        "Zet een betalingsherinnering klaar voor één onbetaalde factuur. Verstuurt niets: de gebruiker leest ze na en verstuurt ze zelf. Een nieuwe versie vervangt de vorige voor dezelfde factuur.",
      inputSchema: {
        factuurnummer: z.string().max(10).describe("Bijvoorbeeld F-118"),
        onderwerp: z.string().trim().min(1).max(MAX_ONDERWERP),
        tekst: z.string().trim().min(1).max(MAX_TEKST).describe("De volledige mail, als gewone tekst zonder opmaak."),
      },
      annotations: SCHRIJVEN,
    },
    ({ factuurnummer, onderwerp, tekst }) =>
      probeer(() => {
        const h = bakkerij.zetHerinneringKlaar(factuurnummer, onderwerp, tekst);
        gewijzigd();
        return { klaargezet_voor: h.klant, verstuurd: false, let_op: "De gebruiker moet ze zelf nalezen en versturen op de demopagina." };
      }),
  );

  server.registerTool(
    "afspraak_inplannen",
    {
      title: "Afspraak inplannen",
      description: "Zet een afspraak of taak in de agenda van de bakker. Weigert als er op dat moment al iets staat.",
      inputSchema: {
        titel: z.string().trim().min(1).max(MAX_TITEL),
        datum: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).describe("JJJJ-MM-DD"),
        start: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).describe("UU:MM, Belgische tijd"),
        duur_minuten: z.number().int().min(5).max(480).default(30),
      },
      annotations: SCHRIJVEN,
    },
    ({ titel, datum, start, duur_minuten }) =>
      probeer(() => {
        const a = bakkerij.planIn(titel, datum, start, duur_minuten);
        gewijzigd();
        return { ingepland: a.titel, dag: leesbaar(a.datum), start: a.start, einde: a.einde };
      }),
  );

  return server;
}
