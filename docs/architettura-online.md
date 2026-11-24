# Architettura: partita locale e online

Il gioco ha **identità segrete**: se un client conoscesse le identità degli altri, basterebbe leggerle nel codice
o nel traffico di rete. Per questo la partita non vive nell'interfaccia ma in una **stanza** (`Room`), e
l'interfaccia riceve solo ciò che il suo giocatore può sapere.

```
 Interfaccia (React)            Trasporto                     Stanza (autorità)
 ───────────────────            ─────────                     ─────────────────
 useMatch / schermate  ──►  GameConnection  ──►   LocalConnection  ──►  Room + bot   (nel browser)
                                              └─►  RemoteConnection ──►  RoomDO       (Cloudflare)
                                                       WebSocket          RoomHost → Room + bot
```

| Pezzo | Dove | Cosa fa |
|---|---|---|
| Regole e bot | `src/domain/secret` | Motore puro: stato, azioni, round, punti, accuse, bot (L1–L5). Nessun DOM. |
| `Room` | `src/online/room.ts` | Unica autorità: contiene le identità, valida le azioni, muove i bot, produce `RoomView` per posto. |
| `RoomHost` | `src/online/host.ts` | Gettoni dei posti, collegamenti, messaggi, aggiornamento di ognuno con la SUA vista, snapshot/ripristino. Indipendente dal trasporto. |
| Protocollo | `src/online/protocol.ts` | Messaggi `hello / act / ping` → `welcome / state / error / pong`, versionato. |
| Mosse dei bot | `Room.planBot / commitBot` | Un bot prima ANNUNCIA la mossa (`RoomView.intent`: blocco, scatti, accusa), poi la compie dopo una pausa. Così gli umani capiscono cosa succede. Il Durable Object usa due allarmi (pensa 1,7 s, annuncia 1 s). |
| `RoomDO` | `worker/room-do.ts` | Durable Object: WebSocket con hibernation, allarme per i bot, salvataggio dopo ogni azione. |
| Worker | `worker/index.ts` | `POST /api/rooms` crea una stanza, `GET /api/rooms/:code/ws` apre il WebSocket. |
| Connessioni | `src/client` | `GameConnection`: `LocalConnection` (bot nel browser, anche più posti umani su un telefono) e `RemoteConnection` (WebSocket, ricollegamento automatico). |

## Cosa può sapere un client
`RoomView` contiene la vista del **proprio posto**: la propria testa, i punti (pubblici), il log delle azioni (pubblico),
gli eliminati (a quel punto rivelati). Le identità degli altri compaiono solo a partita finita (`reveal`).
I test (`src/online/online.test.ts`) verificano che la vista non contenga mai `owner`, che ogni posto riceva la sua testa
e che un client non possa agire per un altro posto né fuori turno.

## Sicurezza e affidabilità già previste
- **Gettone per posto:** chi lo possiede si siede a quel posto; i bot non hanno gettone. Gettoni da 128 bit casuali.
- **Controllo di sequenza (`seq`):** un client rimasto indietro viene respinto e riceve subito lo stato aggiornato.
- **Ricollegamento:** a ogni `hello` il posto riceve di nuovo lo stato corrente; lo stato è salvato dopo ogni azione.
- **Hibernation:** dopo il risveglio i collegamenti tornano al loro posto (`RoomHost.attach`).
- **Bot nella stanza:** si muovono con un allarme del Durable Object, anche se nessuno è collegato.

## Cosa NON c'è ancora (da fare per l'online vero)
1. **Lobby:** oggi la stanza nasce già con tutti i posti. Servono invito/condivisione del link (un gettone per posto),
   attesa che i posti umani si siedano e pulsante «inizia».
2. **Schermata online nell'app:** creare stanza (`POST /api/rooms`), mostrare i link, entrare con codice e gettone.
3. **Memoria dei bot dopo un riavvio** del Durable Object: la stanza riprende dallo stato, ma i bot ripartono senza il loro
   ragionamento sulle identità (accettabile; si può ricostruire rigiocando il log).
4. **Limiti e abusi:** limite di stanze per IP, scadenza delle stanze inattive, controllo dell'origine del WebSocket.
5. **Account/nome stabile:** oggi un posto è un gettone, non una persona.
6. **Prova con Cloudflare reale:** il codice compila e viene incluso nella build (binding e migrazione), ma non è stato
   mai eseguito su workerd: serve un account e `wrangler dev` o un deploy di prova.

La partita locale usa la stessa `Room`: quando l'online sarà pronto, le regole non cambiano.
