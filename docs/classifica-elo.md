# Classifica e bravura

> Stato al 07/12/2026. Il progetto iniziale prevedeva l'accesso con Google/Apple e un database D1; si è scelta una strada più semplice:
> **account anonimo nel browser** e dati nel Durable Object `PlayersDO` (`docs/architettura-online.md`). L'accesso con Google/Apple resta
> possibile in futuro, per ritrovare l'account su un altro dispositivo.

## Cosa conta
- **Iscritti (premium) e visitatori** (dal 11/12/2026). Per ora l'iscrizione è gratuita (`POST /api/premium`, bottone «Iscriviti» in Profilo, in
  Classifica e nella pagina «Contro una persona»); quando ci saranno i pagamenti cambierà solo la condizione che la concede.
  - **Visitatore**: bot, Makoka del giorno, amici (stanze private), Tutorial. **Non** può cercare avversari sconosciuti; vede la classifica
    ufficiale e una **stima** della propria posizione, calcolata sul telefono con la bravura di allenamento: non è ufficiale, non va al
    server e la vede solo lui.
  - **Iscritto**: tutto quanto sopra, più la coda «Cerca un avversario», la bravura ufficiale e la posizione in classifica, visibile a tutti.
    Alla prima iscrizione la bravura ufficiale riparte da 1000 (quella dichiarata dal browser non conta). Chi aveva già giocato partite
    classificate prima di questa regola (`games > 0`) resta iscritto.
- **Bravura ufficiale** (stile Elo): cambia **solo** con le partite **Tre Lune a 6 teste online** trovate dalla coda «Cerca un avversario»
  (`isRanked` in `src/online/protocol.ts`: richiede `config.queued`, che mette solo il server): **non** quelle delle stanze con un amico, così
  non si possono costruire partite finte per spostare il punteggio. Le partite online a 4 o 5 teste, la Scintilla e le stanze con un amico
  danno solo punti esperienza (gradi e cornici), che non entrano mai nell'Elo. La calcola il server quando la stanza (`MatchDO`) gli manda
  il risultato: il browser non manda mai punteggi. In classifica compaiono solo gli iscritti.
- **Tempo e abbandono** (dal 07/12/2026): un solo ritmo per la classifica, quindi una sola bravura (3/4/5 minuti a testa con 4/5/6 teste,
  +3 secondi a mossa). Chi finisce il tempo, chi preme «Abbandona» e chi resta scollegato oltre 90 secondi **perde** la partita, con la
  stessa variazione di bravura di una sconfitta. Se però non aveva ancora fatto **2 mosse**, la partita è **annullata**: la bravura non
  cambia per nessuno. Gli abbandoni si contano: 2 nelle ultime 10 partite = 30 s di attesa in più in coda, 3 o più = 60 s.
- **Non contano** per la bravura ufficiale: Tre Lune con un amico (anche a 6 teste), Tre Lune a 4 o 5 teste, Scintilla, partite contro gli spiriti, partite in due sullo stesso telefono, Makoka del giorno.
  Contro gli spiriti si muove una bravura di allenamento separata, che non entra in classifica; il Makoka del giorno non tocca nessuna
  delle due (conta solo come giorno di costanza, che è a parte).
- **Costanza**: +5 punti per ogni giorno della stagione in cui si è giocato (partita classificata o Makoka del giorno ufficiale), al massimo
  150; si azzera a ogni stagione.
- **Punteggio di classifica = bravura**. La costanza non si somma: è un parametro distinto (assiduità, base per i premi di fedeltà). Stagione = mese (UTC).

## Formula (`src/domain/progress/score.ts`, `src/online/players.ts`)
- Bravura iniziale 1000; alla registrazione il server accetta quella del browser fino a 1600 (`SIGNUP_RATING_MAX`).
- Dopo una partita: K·(risultato − atteso), con K = 40 nelle prime 20 partite (punteggio «provvisorio») e 24 dopo; limiti 400–3000.
- Ogni risultato si applica una sola volta (chiave `stanza-partita`).

## Classifica (`src/features/progress/BoardScreen.tsx`)
- In cima la scheda «Tu» (posizione, punti = bravura, punti che mancano alla posizione sopra) e la scheda «Costanza» (punti 0–150 e giorni giocati nel mese, a parte), poi la lista in tre viste: **Primi 10**,
  **Intorno a me** (di partenza, si allarga di 5 in 5) e **Tutti** (a pagine di 25, con la ricerca per soprannome). Le regole del punteggio sono
  nella pagina indipendente `#/punteggio` (`ScoreScreen.tsx`), aperta da «Come funziona» e dal punto interrogativo.
- La costanza che si vede in app conta solo i giorni delle partite che valgono (Tre Lune a 6 teste online, Makoka del giorno), come sul server:
  le partite contro gli spiriti non la fanno salire.
- **Mondo**: i primi 100 giocatori veri della stagione (`/api/board`) insieme agli **spiriti del campo**, personaggi del gioco dichiarati come
  tali che tengono piena la classifica (`docs/campo.md`, `docs/progressione.md`).
- **Amici**: tu e i tuoi amici, con il loro punteggio della stagione.
- Gradi e cornici del profilo vengono dai punti esperienza (`docs/progressione.md`), non dalla bravura.

## Soprannomi (`src/domain/rating/nickname.ts`)
Nel profilo il soprannome ha da 3 a 14 caratteri (lettere, numeri, spazi e `. _ ' -`). Il filtro `checkNickname` normalizza accenti,
scritture con numeri e ripetizioni e rifiuta radici offensive da una lista italiano/inglese:
- **nel profilo** un soprannome offensivo non si salva (messaggio sotto il campo, «Salva» disattivato);
- **sul server** (`publicNick` in `src/online/match.ts`) un soprannome offensivo diventa «Giocatore», sia quando arriva (account, stanze)
  sia quando esce (classifica, amici, sfide), così vale anche per quelli già salvati.

## Possibili sviluppi
1. Accesso con Google/Apple (stessa identità su più dispositivi; l'email non sarebbe mai pubblica).
2. Ritmi diversi (lampo, lento) con bravure separate, se ci saranno abbastanza giocatori.
3. Meno spiriti del campo man mano che arrivano giocatori veri.
