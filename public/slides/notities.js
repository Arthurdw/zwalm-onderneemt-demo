// Spreektekst per slide, uit spreektekst.md. Pas hier gerust zinnen aan: [regie], **nadruk**, > vraag om te typen.
const NOTITIES=[
['titel',`Goedenavond allemaal. Ik ben Arthur De Witte, ik ben van hier, van Zwalm, en ik bouw aan A-Line Cloud. Dat is een platform dat de software en websites van bedrijven veilig online houdt.

Ik werk elke dag met AI. Maar vanavond gaat het niet over mijn sector, maar over die van jullie. En blijf zeker tot het einde, want er zit nog een twist in.`],
['hand',`Eerst even peilen. Steek eens je hand op als je deze week al met ChatGPT, Gemini, Copilot of Claude hebt gewerkt.

[Wacht op de handen]`],
['zaak',`En wie deed dat voor zijn zaak?

[Minder handen:] Zie je dat verschil? Daar gaan we het over hebben.

[Evenveel handen:] Goed bezig. Dan toon ik jullie wat er nog meer kan.`],
['een-op-drie',`Bij de kleine bedrijven gebruikt nu **1 op de 3** AI.`],
['een-op-vijf',`Een jaar geleden was dat nog 1 op de 5.

En je klanten? [klik]`],
['43',`**43%** van de Vlamingen gebruikt het elke maand. Dus je klanten en je concurrenten, die zijn al begonnen.`],
['stagiair',`Wat is AI nu eigenlijk? Zie het als een **stagiair**. Een ongelooflijk snelle stagiair, die alles gelezen heeft, elke taal spreekt en nooit klaagt over overuren.`],
['5',`Maar het blijft een stagiair. Hij kent je zaak niet. En als hij iets niet weet, dan verzint hij het. Met volle zelfzekerheid.`],
['versie',`Dus: **AI maakt de eerste versie.**`],
['baas',`**Jij blijft de baas.**`],
['lokaal',`De meeste mensen gebruiken AI om een mailtje te herschrijven. Maar het kan veel meer.

Alleen zit die stagiair nu in een **leeg lokaal**. Hij kan niet aan je agenda, niet aan je facturen, niet aan je klanten. Je moet alles kopiëren en plakken.`],
['mcp',`Daar bestaat een oplossing voor, en dat noemt **MCP**. Als je vanavond één ding opschrijft, schrijf dan die drie letters op.

[Geef ze even tijd om te schrijven]`],
['verbonden',`MCP is de standaard om AI te verbinden met de programma's die je al gebruikt. Je agenda, je mailbox, je facturatie, je webshop. **Geen export, geen Excel, geen kopiëren en plakken.**`],
['plugin',`In ChatGPT noemt dat een plugin, in Claude een connector. Voor jou komt dat op hetzelfde neer.`],
['zoek',`Hoe begin je eraan? Typ in Google de naam van je programma, met MCP erachter.`],
['wie',`Kijk wel na **wie hem gemaakt heeft**, want je geeft de sleutel van je zaak aan iemand.`],
['manager',`Zo werk ik zelf ook. Vroeger zat ik heel de tijd code te schrijven. Nu voelt het alsof ik een ploeg van tien of twintig man aanstuur. Ik ben meer **manager** dan programmeur. Ik verdeel het werk, ik kijk het na en ik beslis.

Maar stagiairs maken foutjes. Dus let op hoeveel toegang je geeft. Je wilt niet dat je plots... [klik]`],
['vlees',`...**10.000 kilo vlees** hebt gekocht.

[Lach, even wachten]`],
['demo',`Genoeg gepraat, ik ga het tonen. Live, met ChatGPT, op mijn gsm. Dus duim maar mee.

[Wissel naar de bakkerij en de gsm]

Dit is de administratie van Bakkerij Jan. Allemaal verzonnen, dus geen paniek moest je naam ertussen staan. Eerst **zonder MCP**.

> Welke facturen van de bakkerij zijn al meer dan dertig dagen te laat?

Hij weet dat natuurlijk niet. Dat is je stagiair in zijn leeg lokaal.

Nu **met MCP**. Ik heb de bakkerij al gekoppeld, dat is gewoon een link plakken. Dezelfde vraag, met iets extra.

> Welke facturen van de bakkerij zijn al meer dan dertig dagen te laat? Zet voor elk een vriendelijke herinnering klaar, en plan in mijn agenda dat ik ze volgende week bel.

Kijk nu naar de bakkerij. Hij leest de facturen. Hij haalt er de twee klanten uit die echt te laat zijn. Hij schrijft de herinneringen. En hij zoekt een vrij momentje om te bellen.

Eén vraag, en alles staat klaar. Maar er is nog niks verstuurd. Dat kan hij niet eens, want die knop is van mij.

[Klik op Verstuur, wissel terug naar de slides en klik door]

[Maakt hij een fout:] Zie je? Stagiair. Daarom kijk je het na.

[Hangt het langer dan 30 seconden, terug naar de slides en druk V:] En daarom heb ik ook een filmpje.`],
['verstuur',`Voilà. **De stagiair bereidt het voor, de baas verstuurt.**`],
['vier',`Vier dingen om op te letten.`],
['1',`**Eén: wat je erin steekt, ben je kwijt.** Ik zit hier op het gratis plan. Voor een verzonnen bakkerij maakt dat niet uit, maar met mijn echte zaak zou ik dat nooit doen. Op een gratis plan mogen ze leren van wat jij ingeeft, tenzij je dat uitzet. Dus geen klantenlijsten, geen dossiers, geen contracten.`],
['plan',`Neem een zakelijk plan, dat kost 20 tot 25 euro per maand. En de GDPR geldt altijd.`],
['2',`**Twee: jij bent verantwoordelijk.** De chatbot van Air Canada beloofde een klant een korting die niet bestond. Air Canada zei: "Dat heeft onze chatbot gezegd, dat waren wij niet." Ze moesten toch betalen. Dus kijk alles na.`],
['3',`**Drie: je klanten zien het.** Vorig jaar maakte McDonald's in Nederland een kerstreclame met AI. Na **drie dagen** was die offline, door de kritiek. En je kent ze wel, die affiches voor een eetfestijn.`],
['echt',`Je grootste troef als lokale zaak is dat je **echt** bent. Je eigen brood, je eigen gezicht. Dus gebruik AI achter de schermen, niet als het gezicht van je zaak.`],
['4',`**Vier: oplichters gebruiken het ook.** Een perfecte mail van je leverancier met een nieuw rekeningnummer. Of een telefoontje met de stem van je dochter. En sinds de hack bij de containerparken, ook in Zwalm, kennen ze misschien je rijksregisternummer.`],
['bel',`Dus vraagt iemand om te betalen? **Bel zelf terug, op een nummer dat je al had.** Altijd.`],
['label',`En nog dit: maak je zelf een beeld dat **echt lijkt**, dan moet je van de wet zeggen dat het AI is.`],
['taak',`Ik geef jullie één taak mee. Zoek morgen eens of er een MCP bestaat voor **je belangrijkste programma**.`],
['pauze',`En dan had ik nog een twist beloofd.

[Pauze. Zeg eerst de zin, klik dan:]

**Alle slides die je vanavond gezien hebt...**`],
['twist',`**...zijn gemaakt door AI.** Niet door mij.`],
['transcript',`Ik heb mijn verhaal gewoon hardop ingesproken. AI heeft daar structuur in gestoken en er deze slides van gemaakt.`],
['bakkerij',`En die bakkerij van daarnet, die is ook door AI gebouwd. Ik heb daar **geen regel code** voor geschreven. AI heeft ze zelfs zelf online gezet, via de MCP van A-Line Cloud. Ik moest alleen het webadres koppelen en op goedkeuren klikken.

En dat is precies mijn punt. Het verhaal en de keuzes, die blijven van jou.`],
['slot',`**AI maakt de eerste versie. Jij blijft de baas.**`],
['qr',`Wil je het zelf eens proberen? De bakkerij staat online, en je kan niks kapotmaken. Bedankt om te luisteren. Zijn er nog vragen?

[Laten staan tijdens de vragen]`],
['bronnen',`[Alleen als iemand naar de bronnen vraagt]`]];
