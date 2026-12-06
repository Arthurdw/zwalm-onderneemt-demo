const $ = (id) => document.getElementById(id);
const podium = location.pathname === "/podium";
document.documentElement.classList.toggle("podium", podium);

// De code van jouw bakkerij: 16 tekens, niet te raden, bewaard in deze browser.
function maakCode() {
  const tekens = "abcdefghijklmnopqrstuvwxyz234567";
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => tekens[b % 32]).join("");
}
let code;
try {
  code = localStorage.getItem("bakkerij");
  if (!/^[a-z2-7]{16}$/.test(code ?? "")) localStorage.setItem("bakkerij", (code = maakCode()));
} catch {
  code = maakCode();
}
const basis = `/b/${code}`;
const link = `${location.origin}${basis}/mcp`;
if (!podium) $("link").value = link;

function maak(tag, klasse, tekst) {
  const el = document.createElement(tag);
  if (klasse) el.className = klasse;
  if (tekst !== undefined) el.textContent = tekst;
  return el;
}

const euro = new Intl.NumberFormat("nl-BE", { style: "currency", currency: "EUR" });
const dagMaand = new Intl.DateTimeFormat("nl-BE", { timeZone: "UTC", day: "numeric", month: "long" });
const weekdag = new Intl.DateTimeFormat("nl-BE", { timeZone: "UTC", weekday: "short", day: "numeric", month: "short" });
const uur = new Intl.DateTimeFormat("nl-BE", { timeZone: "Europe/Brussels", hour: "2-digit", minute: "2-digit" });
const alsDatum = (d) => new Date(`${d}T00:00:00Z`);

function status(f) {
  if (f.status === "betaald") return maak("td", "betaald", "Betaald");
  if (f.dagen_te_laat > 0) return maak("td", "laat", `${f.dagen_te_laat} dagen te laat`);
  return maak("td", "", "Nog niet vervallen");
}

async function doe(pad) {
  const r = await fetch(basis + pad, { method: "POST" }).catch(() => null);
  $("verbinding").textContent = r?.ok ? "" : "Dat lukte niet. Probeer het nog eens.";
}

const gezien = new Set();
let eerste = true;
function nieuw(el, sleutel) {
  if (!eerste && !gezien.has(sleutel)) el.classList.add("nieuw");
  gezien.add(sleutel);
  return el;
}

function teken(d) {
  $("facturen").replaceChildren(
    ...d.facturen.map((f) => {
      const rij = maak("tr");
      rij.append(
        maak("td", "", f.klant),
        maak("td", "getal", euro.format(f.bedrag_euro)),
        maak("td", "vervalt", dagMaand.format(alsDatum(f.vervaldatum))),
        status(f),
      );
      return rij;
    }),
  );

  $("agenda").replaceChildren(
    ...d.agenda.map((a) => {
      const li = maak("li", a.door_ai ? "ai" : "");
      li.append(maak("span", "dag", weekdag.format(alsDatum(a.datum))), maak("span", "uur", a.start), maak("span", "", a.titel));
      return nieuw(li, `a${a.datum}${a.start}${a.titel}`);
    }),
  );

  $("geen-herinneringen").hidden = d.herinneringen.length > 0;
  $("herinneringen").replaceChildren(
    ...d.herinneringen.map((h) => {
      const brief = maak("article", `brief ${h.status}`);
      const onder = maak("div", "onder");
      if (h.status === "verstuurd") {
        onder.append(maak("span", "", "Verstuurd. Nu ja, bijna: deze klant bestaat niet."));
      } else {
        const knop = maak("button", "", "Verstuur");
        knop.type = "button";
        knop.setAttribute("aria-label", `Verstuur de herinnering aan ${h.klant}`);
        knop.addEventListener("click", () => doe(`/verstuur/${h.factuur}`));
        onder.append(knop);
      }
      brief.append(maak("h3", "", h.klant), maak("p", "onderwerp", h.onderwerp), maak("p", "tekst", h.tekst), onder);
      return nieuw(brief, `h${h.factuur}${h.tekst}`);
    }),
  );

  $("leeg-logboek").hidden = d.logboek.length > 0;
  $("logboek").replaceChildren(
    ...d.logboek.slice(0, 8).map((l) => {
      const li = maak("li");
      const tijd = maak("time", "", uur.format(new Date(l.tijd)));
      tijd.dateTime = l.tijd;
      li.append(tijd, maak("span", "", l.tekst));
      return nieuw(li, `l${l.tijd}${l.tekst}`);
    }),
  );
  eerste = false;
}

function luister() {
  const bron = new EventSource(`${basis}/stroom`);
  bron.onmessage = (e) => {
    $("verbinding").textContent = "";
    teken(JSON.parse(e.data));
  };
  bron.onerror = () => {
    $("verbinding").textContent = "Geen verbinding. We proberen het opnieuw.";
    if (bron.readyState === EventSource.CLOSED) setTimeout(luister, 3000);
  };
}
luister();

$("opnieuw").addEventListener("click", () => {
  gezien.clear();
  doe("/opnieuw");
});

async function kopieer(knop, tekst, veld) {
  const oud = knop.dataset.oud ?? (knop.dataset.oud = knop.textContent);
  try {
    await navigator.clipboard.writeText(tekst);
    knop.textContent = "Gekopieerd";
  } catch {
    veld?.select?.();
    knop.textContent = "Kopieer zelf";
  }
  setTimeout(() => (knop.textContent = oud), 2000);
}
$("kopieer").addEventListener("click", (e) => kopieer(e.currentTarget, link, $("link")));
$("kopieer-vraag").addEventListener("click", (e) => kopieer(e.currentTarget, $("vraag").textContent.trim()));
