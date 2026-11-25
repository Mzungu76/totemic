# Classifica ed Elo — progetto

Decisioni prese: accesso con **account Google/Apple**; **filtro** sui soprannomi pubblici (lista italiano/inglese);
**puzzle del giorno solo personale** (resta sul dispositivo).

## Regole di gioco classificato
- Solo serie al meglio di tre dalla coda «Trova avversario», con regola della torta obbligatoria, tra due giocatori **con l'accesso fatto**.
- Un risultato Elo per serie (non per partita); abbandono = sconfitta; contro il bot e le stanze private non contano.
- Elo da 1000; K = 40 nelle prime 20 serie, poi 20 (`src/domain/rating/elo.ts`); chi vince guadagna almeno 1 punto.
- Titoli a tema: Apprendista (< 1100), Sciamano (1100), Gran Sciamano (1400), Spirito del Totem (1700+).
- In classifica dopo 5 serie; mostra i primi 50 più la propria posizione; il punteggio è «provvisorio» (?) finché le serie sono meno di 20.

## Soprannomi (`src/domain/rating/nickname.ts`)
3–20 caratteri, lettere/numeri/spazio e `._'-`; normalizza accenti, scritture con numeri e ripetizioni; rifiuta radici offensive.
La lista è una base di partenza da ampliare; in classifica un nome segnalato si mostra come «Giocatore».

## Architettura (Cloudflare)
- **Identità**: Google Identity Services → ID token inviato al Worker, verificato con le chiavi pubbliche di Google (serve solo l'ID cliente,
  non un segreto). Il Worker crea una sessione propria (cookie `HttpOnly`) e un `playerId` interno; l'email non è mai pubblica.
  Apple: stessa struttura con «Accedi con Apple» (serve un account Apple Developer a pagamento); si aggiunge dopo.
- **Dati**: database **D1** `makoka` con `players(id, provider, subject, nick, rating, games, created_at)`,
  `series(id, a, b, winner, rating_before/after, finished_at)`. Il risultato lo scrive solo il `MatchDO` alla fine della serie
  (il motore ha già arbitrato ogni mossa): il client non invia mai punteggi.
- **Lobby**: la coda classificata abbina per Elo vicino (finestra che si allarga con l'attesa).
- **API**: `POST /api/auth/google`, `GET /api/me`, `PATCH /api/me` (soprannome), `GET /api/leaderboard`.
- **Privacy**: si conservano solo provider, identificativo del provider, soprannome e punteggi; cancellazione dell'account dall'app.

## Da fare, in ordine
1. Pure: Elo e filtro soprannomi con test (fatto).
2. D1 + migrazioni + `GET /api/leaderboard` (vuota) e pagina «Classifica» nella home.
3. Accesso Google (serve l'ID cliente OAuth) + sessione + scelta del soprannome.
4. Coda classificata e scrittura del risultato dal `MatchDO`; titolo e punteggio nel profilo.
5. Accesso con Apple.
