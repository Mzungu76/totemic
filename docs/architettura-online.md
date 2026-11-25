# Makoka online

Il gioco online usa **Cloudflare Workers + Durable Objects**, senza database e senza account.

```
Browser A ──┐                        ┌── MatchDO (una per stanza, codice di 5 caratteri)
            ├─ WebSocket ─ Worker ───┤        tiene seme, chi inizia, mosse, serie
Browser B ──┘      (worker/index.ts)  └── LobbyDO (una sola, la coda «Trova avversario»)
```

## Perché è semplice

Makoka ha **informazioni pubbliche**: non ci sono segreti. La stanza non manda «viste» diverse ai giocatori: salva solo il **seme** del totem, **chi inizia** e l'**elenco delle mosse**. Ogni client rigioca le mosse con lo stesso motore (`src/domain/interlock/model.ts`) e ottiene lo stesso stato. Il server controlla ogni mossa con il motore (turno, ordine, legalità): un client non può barare.

## File

| File | Cosa fa |
|---|---|
| `src/online/protocol.ts` | Messaggi, tipi e costanti (tempi di abbandono) |
| `src/online/match.ts` | `MatchCore`: logica pura di una partita (due posti, serie, mosse, abbandoni). Testata in `match.test.ts` |
| `src/online/derive.ts` | Dal `MatchView` allo stato del motore «dal punto di vista di chi gioca» (io = giocatore 0) |
| `worker/match-do.ts` | Durable Object della stanza: WebSocket con «hibernation», salvataggio, allarme per gli abbandoni |
| `worker/lobby-do.ts` | Coda per «Trova avversario»: accoppia due giocatori con le stesse scelte e crea la stanza |
| `worker/index.ts` | Instradamento: `/api/rooms`, `/api/rooms/:codice/ws`, `/api/queue/ws`, `/api/health` |
| `src/client/matchClient.ts` | Collegamento del browser: si ricollega da solo e ricorda il gettone del posto |
| `src/features/online/OnlineScreen.tsx` | Atrio, sala d'attesa e partita (riusa `Play` della partita locale) |

## Regole di una stanza

- Il primo che entra ha il posto 0, il secondo il posto 1; la partita parte quando sono in due. Chi inizia la prima partita è casuale, poi inizia chi ha perso.
- Meglio di tre o partita singola; tra una partita e l'altra (e per la rivincita) serve il «pronto» di entrambi.
- Un gettone (salvato nel browser) riporta lo stesso giocatore al suo posto dopo un ricaricamento.
- Se un giocatore resta assente per **90 secondi** durante la partita, l'altro vince a tavolino. Se spariscono entrambi per 15 minuti, la stanza si chiude; una stanza in cui non entra nessuno si chiude dopo 30 minuti.
- Un solo collegamento per posto: se si apre una seconda scheda, la prima viene chiusa.

## Prove

`npm test` prova `MatchCore` e `derive`. `e2e/online.spec.ts` apre due browser contro il Worker vero (`vite preview` esegue Worker e Durable Object in locale con workerd): stanza privata fino a Makoka e rivincita, stanza piena, codice sbagliato, coda «Trova avversario», ricaricamento in partita.

## Cosa manca (per ora)

Nessun limite di tempo per mossa, nessuna classifica, nessuna chat. Il Worker non limita le richieste per indirizzo: se servisse, si aggiunge con le regole di rate limiting di Cloudflare.
