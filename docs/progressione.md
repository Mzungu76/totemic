# Punti, serie e classifica

Tutto è locale (salvato nel browser) e i premi sono **solo estetici**.

## Punti (`src/domain/progress/rules.ts`)
- Contro i bot: 5 / 10 / 20 / 40 per vittoria (Facile, Medio, Difficile, Maestro), 2 per partecipare; meglio di tre ×1,5; tetto 120 al giorno.
- Online: 40 per vittoria, 8 per partecipare; tetto 160 al giorno. Contro l'Ospite sullo stesso telefono e nella partita guidata non si guadagna.
- Makoka del giorno (solo il tentativo ufficiale): 40 + 20 per stella, 5 se non riesce. Gli allenamenti non danno punti.
- Gradi: Apprendista, Cacciatore (500), Sciamano (2500), Gran Sciamano (8000), Spirito del Totem (20000).

## Serie e traguardi (`streak.ts`)
- Serie = giorni consecutivi con il Makoka del giorno risolto. Ogni 7 giorni di fila si guadagna un **giorno di grazia** (al massimo 2 in scorta)
  che copre da solo un giorno saltato. Si calcola dalla cronologia, senza stato da salvare.
- Traguardi a 3, 7, 14, 30, 60, 100 giorni: bonus di punti una volta sola e una cornice colorata attorno al volto del profilo.

## Classifica (`spirits.ts`, `BoardScreen.tsx`)
- Stagione = mese (UTC). La classifica mette il giocatore accanto a 500 «spiriti del campo» (20 con nome e carattere, 480 generati: quasi tutti principianti, pochi assidui): personaggi del gioco, dichiarati come tali
  nella schermata, che guadagnano punti ogni giorno in modo deterministico. Non sono persone e non fingono di esserlo.
- Quando ci saranno abbastanza giocatori veri (con account), li affiancheranno e gli spiriti potranno ridursi.

## Cartolina del risultato (`shareCard.ts`)
Formato storia 9:16 con il totem vero (le teste degli animali), stelle, mosse, ultimi sette giorni (con i giorni di grazia) e l'invito
«Batti il mio Makoka!». Si condivide come immagine; senza foglio di condivisione si scarica.

## Album delle stelle (`AlbumScreen.tsx`)
Calendario del mese con il risultato ufficiale di ogni Makoka del giorno (stelle, non riuscito, non giocato) e i totali del mese; «mese completo»
se tutti i giorni sono risolti. I giorni passati si aprono in allenamento (senza stelle né punti) e mostrano subito la soluzione.

Il campo (nomi, etichetta, giocatori veri) si gestisce da `src/data/campo.json` o dall'editor `tools/editor-campo.html`: vedi `docs/campo.md`.

Taratura (novembre, giorno 30): primo ≈ 8.400 punti, decimo ≈ 5.100, cinquantesimo ≈ 3.000, centesimo ≈ 1.800. Il massimo realistico di un giocatore assiduo senza online è ≈ 220 al giorno (≈ 6.600 al mese): per stare in cima serve giocare quasi al massimo ogni giorno, online compreso.

## Punteggio unico di classifica: bravura + costanza (`src/domain/progress/score.ts`)
- **Bravura** (stile Elo, resta tra le stagioni): parte da 1000; dopo ogni serie classificata cambia di K·(risultato − atteso), K = 40 nelle prime 20 serie e
  24 dopo. Avversari: Facile 800, Medio 1200, Difficile 1500, Maestro 2100 (calibrati facendo giocare i bot tra loro: il Maestro batte il Difficile nel
  97–99% delle partite); Makoka del giorno = avversario da 900 a 1500 secondo il livello (3 stelle = vittoria piena); online = livello dichiarato
  dall'avversario (da convalidare con il server quando ci saranno gli account).
- **Costanza** (si azzera a ogni stagione): +5 per ogni giorno del mese in cui si è giocato (serie classificata o Makoka del giorno ufficiale), al massimo 150.
- **Punteggio = bravura + costanza**; è l'unico numero della classifica. Il profilo mostra le due parti: «1340 punti = 1250 bravura + 90 costanza».
- I punti esperienza (tabella sopra) restano solo per i gradi e le cornici: non entrano in classifica.
- Niente tetti giornalieri sulla bravura: l'Elo riduce da solo i guadagni contro avversari deboli.
- Personaggi del campo: bravura = 850 + 3,2·ritmo (con piccola variazione mensile) più la costanza dei loro giorni di gioco. A fine novembre: primo ≈ 1.900,
  decimo ≈ 1.640, cinquantesimo ≈ 1.460, centesimo ≈ 1.340, mediana ≈ 1.130.
