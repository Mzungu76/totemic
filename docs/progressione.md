# Punti, serie e classifica

Punti esperienza, gradi, serie e traguardi sono locali (salvati nel browser) e i premi sono **solo estetici**. La bravura ufficiale e la
classifica dei giocatori veri stanno sul server (`docs/classifica-elo.md`).

## Punti (`src/domain/progress/rules.ts`)
- Contro gli spiriti: 5 / 10 / 20 / 40 per vittoria (Lepre Veloce, Fiume Calmo, Falco Notturno, Luna Grigia), 2 per partecipare; Tre Lune ×1,5; tetto 120 al giorno.
- Online: 40 per vittoria, 8 per partecipare; tetto 160 al giorno. Contro l'Ospite sullo stesso telefono e nella partita guidata non si guadagna.
- Makoka del giorno (solo il tentativo ufficiale): 40 + 20 per stella, 5 se non riesce. Gli allenamenti non danno punti.
- Gradi: Apprendista, Cacciatore (500), Sciamano (2500), Gran Sciamano (8000), Spirito del Totem (20000).

## Serie e traguardi (`streak.ts`)
- Serie = giorni consecutivi con il Makoka del giorno risolto. Ogni 7 giorni di fila si guadagna un **giorno di grazia** (al massimo 2 in scorta)
  che copre da solo un giorno saltato. Si calcola dalla cronologia, senza stato da salvare.
- Traguardi a 3, 7, 14, 30, 60, 100 giorni: bonus di punti una volta sola e una cornice colorata attorno al volto del profilo.

## Classifica (`spirits.ts`, `BoardScreen.tsx`)
- Stagione = mese (UTC). Scheda «Mondo»: i giocatori veri della stagione (dal server) accanto a 500 «spiriti del campo» (20 con nome e carattere, 480 generati: quasi tutti principianti, pochi assidui): personaggi del gioco, dichiarati come tali
  nella schermata, che guadagnano punti ogni giorno in modo deterministico. Non sono persone e non fingono di esserlo.
- Scheda «Amici»: tu e i tuoi amici. Quando ci saranno abbastanza giocatori veri, gli spiriti potranno ridursi (`realPlayers` in `docs/campo.md`).

## Cartolina del risultato (`shareCard.ts`)
Formato storia 9:16 con il totem vero (le teste degli animali), stelle, mosse, ultimi sette giorni (con i giorni di grazia) e l'invito
«Batti il mio Makoka!». Si condivide come immagine; senza foglio di condivisione si scarica.

## Album delle stelle (`AlbumScreen.tsx`)
Calendario del mese con il risultato ufficiale di ogni Makoka del giorno (stelle, non riuscito, non giocato) e i totali del mese; «mese completo»
se tutti i giorni sono risolti. I giorni passati si aprono in allenamento (senza stelle né punti) e mostrano subito la soluzione.

Il campo (nomi, etichetta, giocatori veri) si gestisce da `src/data/campo.json` o dall'editor `tools/editor-campo.html`: vedi `docs/campo.md`.


## Punteggio di classifica = bravura; la costanza è un parametro a parte (`src/domain/progress/score.ts`)
- **Bravura ufficiale** (stile Elo, resta tra le stagioni): parte da 1000 e cambia solo con le partite Tre Lune online, calcolata dal server
  (K = 40 nelle prime 20 partite, 24 dopo). Dettagli in `docs/classifica-elo.md`.
- **Bravura di allenamento**: stessa formula contro gli spiriti (Lepre Veloce 800, Fiume Calmo 1200, Falco Notturno 1500, Luna Grigia 2100,
  calibrati facendo giocare i bot tra loro); non entra in classifica. Il Makoka del giorno non cambia nessuna delle due.
- **Costanza** (si azzera a ogni stagione): +5 per ogni giorno del mese in cui si è giocato (partita o Makoka del giorno ufficiale), al massimo 150.
  Misura l'assiduità e **non entra nel punteggio**: la classifica ordina per la sola bravura. Si vede nella scheda «Costanza» della Classifica
  (es. «90 / 150 · 18 giorni giocati questo mese») ed è pensata come base per premi di fedeltà.
- I punti esperienza (tabella sopra) restano solo per i gradi e le cornici: non entrano in classifica.
- Niente tetti giornalieri sulla bravura: l'Elo riduce da solo i guadagni contro avversari deboli.
- Spiriti del campo: punteggio = bravura = 850 + 3,2·ritmo (con piccola variazione mensile); la costanza non conta. Misurato a fine novembre: primo ≈ 1.780,
  decimo ≈ 1.540, cinquantesimo ≈ 1.370, centesimo ≈ 1.260, mediana ≈ 1.070.
