# Balzo senza limite (MAKOKA_VAR=balzolibero)

Come la variante Balzo, ma senza il limite di un Balzo per animale per Luna. Con questa regola una Luna può non finire (due animali
di terra possono scambiarsi avanti e indietro all'infinito), quindi il solutore normale (`solve`, ricerca in profondità con memoria)
non è valido. Si usa `technical/engine/retro.cpp`: analisi retrograda su tutte le posizioni raggiungibili, con le posizioni da cui
nessuno dei due può forzare la vittoria classificate come PATTE.

Validazione: sulle regole attuali e sul Balzo con limite (senza cicli) `retro` dà gli stessi numeri di `solve` (posizioni, posizioni
vinte, prime mosse vincenti) e 0 patte.

- `retro_n4_scint.txt`: Scintilla a 4 teste, 3 Magie a testa.
- `retro_n4_magie012.txt`: la stessa Luna con 0, 1 e 2 Magie a testa.
- `retro_n5_scint.txt`: Scintilla a 5 teste (limite di 13 GB e 2 ore).
