# Il campo: personaggi della classifica

Nella scheda «Mondo» della classifica, accanto ai giocatori veri, ci sono gli **spiriti del campo**, personaggi del gioco (nella schermata hanno un'etichetta (ora «competitor») e una nota che dice che le righe con quell'etichetta sono personaggi, non persone).
Tutto vive in un solo file: `src/data/campo.json`.

## Il file
```json
{
 "version": 1,
 "label": "competitor",
 "boardSize": 500,
 "realPlayers": 0,
 "players": [
  {"id":"s001","name":"Luna Grigia","pace":295,"regularity":0.9,"face":"bot-nonno"}
 ]
}
```
- `label`: testo accanto ai personaggi. È sempre mostrato e non può essere vuoto.
- `boardSize`: posti in classifica (500).
- `realPlayers`: giocatori veri già iscritti. Ognuno toglie un personaggio **dalla fine della lista** (chi sta giocando conta sempre come uno).
  Si aggiorna a mano: il server dei giocatori (`PlayersDO`) esiste, ma non lo fornisce ancora.
- Ogni personaggio: `id` (stabile: da lui dipendono i punti, quindi si può rinominare senza cambiare i punteggi), `name` (3–20 caratteri, unico),
  `pace` (punti medi nei giorni in cui gioca), `regularity` (0–1, quanto spesso gioca), `face` (0–19 oppure `bot-lepre|bot-fiume|bot-falco|bot-nonno`).
- L'ordine della lista conta: i primi restano, gli ultimi escono per primi.

## Come modificarlo
**Con l'editor** (consigliato): apri `tools/editor-campo.html` nel browser (doppio clic, funziona anche offline).
1. «Parti dal campo attuale», oppure importa un tuo `campo.json`.
2. Cambia nomi, volti, ritmi, ordine; aggiungi o elimina personaggi; imposta il numero di giocatori veri e l'etichetta.
   Le righe già sostituite da giocatori veri sono evidenziate; gli errori (nomi corti, doppi, caratteri non ammessi, etichetta vuota) bloccano l'esportazione.
3. «Scarica campo.json» e sostituisci `src/data/campo.json` nel repository. Commit, push, merge: il sito si aggiorna.

**A mano**: modifica il JSON (un personaggio per riga) e, prima del commit, importalo nell'editor per controllarlo oppure lancia `npx vitest run`:
i test convalidano il file.

Se cambia il campo attuale, rigenera l'editor con `scripts/buildEditor.sh` (incorpora il file come punto di partenza).
Il file iniziale è stato creato con `npx tsx scripts/generaCampo.ts`: non rilanciarlo se hai già modificato `campo.json`.

## Classifica
- Sono mostrati i primi `boardSize`. Chi è fuori non compare, ma vede «Non sei ancora in classifica» con i punti che mancano per entrare.
- Con più giocatori veri di `boardSize`, i personaggi spariscono tutti e restano solo i primi `boardSize` giocatori.
