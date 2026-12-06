# Bakkerij Jan

Een verzonnen bakkerij om AI op los te laten. Je koppelt je eigen AI via **MCP** en vraagt welke facturen te laat zijn. De AI zoekt ze op, schrijft de herinneringen en plant de telefoontjes in. Versturen kan ze niet: die knop is voor jou.

Gemaakt als demo voor een presentatie over AI bij de Zwalmse Ondernemers, december 2026. De code is volledig door AI geschreven (Claude) en draait op [A-Line Cloud](https://a-line.cloud).

## Zelf proberen

Open [zo-demo.arthurdw.com](https://zo-demo.arthurdw.com), kopieer jouw link en volg de stappen op de pagina. Dit werkt in Claude en ChatGPT, ook met een gratis account.

## Wat de AI kan

| Tool | Wat |
| --- | --- |
| `facturen_bekijken` | Facturen opvragen, eventueel alleen wie te laat is |
| `agenda_bekijken` | De agenda van de bakker lezen |
| `herinnering_klaarzetten` | Een betalingsherinnering schrijven, zonder te versturen |
| `afspraak_inplannen` | Iets in de agenda zetten, als er plaats is |

## Waarom dit zonder login mag

- Er zijn geen echte gegevens, en er wordt nooit echt iets verstuurd.
- Elke bezoeker krijgt een eigen bakkerij achter een link die niet te raden is. De algemene link `/mcp` is alleen-lezen.
- Eén herinnering per factuur, hoogstens 20 afspraken per bakkerij, hoogstens 1000 bakkerijen, korte teksten en een limiet per minuut.
- Alles staat in het geheugen. Een ongebruikte bakkerij verdwijnt na een dag, of sneller als het druk is.

Doe dit **niet** met je echte administratie. Daar hoort een login bij.

## Lokaal draaien

Met Node 24 of nieuwer:

```sh
npm install
npm test
npm start
```

Open dan http://localhost:3000. Op `/podium` staat dezelfde bakkerij groot en zonder de geheime link, voor op een projector.

De configuratie voor A-Line Cloud staat in [`deploy/`](deploy).
