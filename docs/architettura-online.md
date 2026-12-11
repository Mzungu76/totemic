# Makoka online

Il gioco online usa **Cloudflare Workers + Durable Objects** (SQLite dei Durable Object), senza database esterni e senza registrazione.

```
                                  ┌── MatchDO (una per stanza, codice di 5 caratteri): seme, posti, mosse, Lune, risultato
Browser ── HTTP / WebSocket ─ Worker (worker/index.ts) ──┼── LobbyDO «main»: coda «Trova avversario», giocatori in linea
                                  └── PlayersDO «main»: giocatori, bravura ufficiale, amici, inviti, classifica
```

## Perché è semplice

Makoka ha **informazioni pubbliche**: non ci sono segreti. La stanza salva solo il **seme** del totem, **chi inizia** e l'**elenco delle
mosse**; ogni client rigioca le mosse con lo stesso motore (`src/domain/interlock/sleep.ts`) e ottiene lo stesso stato. Il server controlla
ogni mossa con il motore (turno, legalità, Magie): un client non può barare. La bravura ufficiale la calcola solo il server.

## File

| File | Cosa fa |
|---|---|
| `src/online/protocol.ts` | Messaggi, tipi e costanti (`PROTOCOL_VERSION` 10: Tre Lune/Scintilla con le Magie e il Volo; orologio; abbandono; codici; messaggi rapidi) |
| `src/online/match.ts` | `MatchCore`: logica pura di una stanza (posti, Lune, mosse, orologio, «Abbandona», assenze, rivincita). Test in `match.test.ts` |
| `src/online/queue.ts` | Abbinamento della coda per bravura vicina (finestra che si allarga con l'attesa, `searchWindow`). Test in `queue.test.ts` |
| `src/online/players.ts` | Regole pure del server dei giocatori: codice amico, bravura iniziale, Elo dopo una partita, giorni di costanza, attesa in coda di chi abbandona. Test in `players.test.ts` |
| `src/online/derive.ts` | Dalla vista della stanza allo stato del motore «dal punto di vista di chi gioca» (io = giocatore 0) |
| `worker/index.ts` | Instradamento: `POST /api/rooms`, `/api/rooms/:codice/ws`, `/api/queue/ws`, `/api/me`, `/api/friends`, `/api/invite`, `/api/board`, `/api/stats`, `/api/health` |
| `worker/match-do.ts` | Stanza: WebSocket con «hibernation», salvataggio, allarme per gli abbandoni e per l'orologio; a fine partita manda il risultato a `PlayersDO` (bravura con la Tre Lune, abbandoni sempre) |
| `worker/lobby-do.ts` | Coda «Trova avversario» (con l'attesa in più per chi abbandona spesso) e conteggio dei giocatori in linea (`/api/stats`) |
| `worker/players-do.ts` | Giocatori (tabelle `players`, `days`, `friends`, `invites`, `results`, `played`) |
| `src/client/matchClient.ts` | Collegamento del browser alla stanza: si ricollega da solo e ricorda il gettone del posto |
| `src/services/account.ts` | Account del browser: registrazione automatica, sincronizzazione ogni 20 s, amici, sfide, classifica |
| `src/features/online/OnlineScreen.tsx` | Coda, stanza privata, sala d'attesa e partita (riusa `Play` della partita locale) |
| `src/features/friends/` | Schermata Amici e avviso delle sfide ricevute (`InviteBanner.tsx`) |

## Stanze

- Il primo che entra ha il posto 0, il secondo il posto 1; la partita parte quando sono in due. La prima Luna la inizia la sorte, poi chi ha
  perso. Tra una partita e l'altra (e per la rivincita) serve il «pronto» di entrambi.
- Un gettone (salvato nel browser) riporta lo stesso giocatore al suo posto dopo un ricaricamento; un solo collegamento per posto.
- **Orologio** (dal protocollo 10): 3/4/5 minuti a testa con 4/5/6 teste (metà nella Scintilla) +3 s a mossa. Lo tiene `MatchCore`
  (`game.clock`: tempo rimasto, di chi scorre, da quando); la vista lo manda con l'ora del server (`clock.now`) e il client lo fa scorrere
  correggendo la differenza tra gli orologi. Chi lo finisce perde (`end.reason: 'timeout'`); l'allarme della stanza (`nextCheck`) se ne
  accorge anche senza messaggi.
- **Abbandoni**: «Abbandona» (`{t:'resign'}`) e chi resta assente **90 secondi** perdono (`end.reason` `resign`/`forfeit`); prima di 2 mosse
  di chi lascia la partita è annullata (`end.void`, nessun vincitore, la bravura non cambia). La stanza manda a `PlayersDO` chi ha lasciato;
  la coda chiede a `PlayersDO` l'attesa in più (`/penalty`, interno) per chi entra con l'account. Se spariscono entrambi per 15 minuti la
  stanza si chiude; una stanza in cui non entra nessuno si chiude dopo 30 minuti.
- Messaggi rapidi (`QUICK_MESSAGES`), non testo libero.
- Le stanze salvate con un protocollo precedente si chiudono.

## Giocatori, amici e classifica (`PlayersDO`)

- **Account senza registrazione**: alla prima apertura il browser chiede `/api/me` e riceve un **id**, un **segreto** (sul server se ne
  salva solo l'hash SHA-256) e un **codice amico** pubblico di sei caratteri. Li tiene in `localStorage` (`makoka.account.v1`). Senza rete
  tutto il resto funziona in locale.
- **Iscrizione (premium)**: colonna `premium` di `players`. `/api/premium` la concede (per ora gratis) e riporta la bravura ufficiale a 1000;
  `/status` (interno) la dice alla coda, che rifiuta con `code: 'premium'` chi non è iscritto (il playtest ha i suoi accessi: `PtLobbyDO.admits`).
  La classifica (`/api/board`) mostra solo gli iscritti.
- **Bravura ufficiale**: parte da 1000 all'iscrizione (chi giocava già resta com'è); poi cambia solo con le partite **Tre Lune a 6 teste della coda**
  (`config.queued`, messo dal lobby), non con quelle delle stanze con un amico, quando la stanza manda il risultato (una volta sola per partita: chiave `stanza-partita`). Regole in `docs/classifica-elo.md`.
- **Costanza**: il browser dichiara i giorni in cui ha giocato; il server accetta solo quelli a un giorno da oggi.
- **Amici**: si aggiungono con il codice (o il link `#/friends/CODICE`); l'amicizia è reciproca, al massimo 100. Un amico è «in linea» se si
  è fatto sentire negli ultimi 75 secondi.
- **Sfide**: un invito porta il codice di una stanza e scade dopo 10 minuti; chi lo riceve vede l'avviso in basso e può entrare.
- **Classifica** (`/api/board`): i primi 100 della stagione (il mese), ordinati per bravura (la costanza è a parte e non conta nell'ordine); la schermata li mescola con gli
  spiriti del campo («Mondo») oppure mostra solo te e i tuoi amici («Amici»).

## Prove

`npm test` prova `MatchCore`, la coda, `derive` e le regole dei giocatori. `e2e/online.spec.ts` e `e2e/friends.spec.ts` aprono due browser
contro il Worker vero (`vite preview` esegue Worker e Durable Object in locale con workerd): partita fino a Makoka e rivincita, stanza
piena, codice sbagliato, coda, ricaricamento, amicizia, sfida, classifica degli amici.

## Cosa manca

- **Account su più dispositivi**: l'account vive nel browser; un accesso Google/Apple permetterebbe di ritrovarlo altrove.
- Il Worker non limita le richieste per indirizzo: se servisse, si aggiunge con le regole di rate limiting di Cloudflare.
