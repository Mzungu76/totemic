**Distribuzione delle scelte (A, istogrammi completi in `results/enum_n*_trelune.txt`).** Il numero di mosse legali è concentrato attorno
a un valore tipico: la moda è 7 mosse a 4 teste, 11 a 5 e 12 a 6 (ciascuna circa nel 14% degli stati). Le posizioni quasi forzate, con 1–3
mosse, sono rare (2% a 4 teste, 0,1% a 6). Quelle molto aperte, con 20 o più mosse, esistono solo con più teste (5% a 6 teste). Nelle
posizioni vinte, chi muove ha **una sola** mossa vincente nel 16% / 13% / 10% dei casi e al più due nel 25% / 23% / 18%.

**Albero di gioco.** La stima classica $b^d$ (Shannon 1950, Allis 1994) usa la media delle mosse legali *b* e la durata media *d* delle
partite. Dà numeri enormi (10^43–10^74), molto più grandi del numero di stati (10^6–10^8) perché le stesse posizioni si raggiungono in
moltissimi ordini diversi. Per MAKOKA la misura che conta per la difficoltà di calcolo è lo **spazio degli stati**, ed è piccolo: il gioco
si risolve in secondi. La grandezza dell'albero dice solo che non si può giocare «a memoria di sequenze»: si deve ragionare per posizioni.
