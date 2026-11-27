# Resoconto: il gioco diventa un inseguimento meccanico (per la prossima chat)

## Problema (feedback utente)
Dopo molte partite l'utente batte Difficile e quasi Luna Grigia. Il gioco si riduce presto a un inseguimento su due allineamenti mancanti, quindi diventa meccanico. Le prime rotazioni contano poco. Più teste non aiutano: il sistema converge sempre a "due collegamenti mancanti".

## Stato del codice (branch `ccr-ce9528f5-wbkr95`, PR #18 aperta come draft)
- Il Sonno è parte del gioco base (online protocollo 4, tutorial, tabelle di partenza bilanciate `startClassesSleep.ts`, Maestro in Web Worker).
- Il Makoka del giorno è ancora classico.
- Livelli bot: profondità [1,3,5,99] (Facile / Medio / Difficile = Falco Notturno / Maestro = Nonno Luna Grigia).

## Diagnosi misurata (Difficile vs Difficile, 6 blocchi)
- Il 52% delle mosse avviene con ≤2 collegamenti aperti. Questa fase inizia dopo il 44% della partita.
- Le mosse vincenti nelle prime fasi sono circa il 16% (2,4 su 15), ma non sono visibili senza calcolo profondo.
- I bot sono sfruttabili perché cercano solo a profondità 5.
- Lo spazio degli stati è piccolo (6^N), quindi un solutore esatto lo domina e un umano impara le formule del finale.
- Un punteggio semplice "+1 per collegamento" è stato provato ed è scartato: 52% di pareggi.

## Divieto di K collegamenti aperti (`scripts/lab/forbidLab.ts`, regole classiche, 6 blocchi)
| Variante | 1° vince | Esiti cambiati | Mezze mosse | Concentrazione |
|---|---|---|---|---|
| Classico | 53,2% | – | 37,6 | 2 aperti 23% |
| Vieta 2 | 52,5% | 47% | 34,3 | 3 aperti 57% |
| Vieta 3 | 51,9% | 48% | 38,8 | 4+ aperti 80% |

- **Vieta 2:** sposta solo l'inseguimento a 3 aperti. Il giocatore perfetto vince il 76% contro l'orizzonte 20, quindi è leggermente più facile.
- **Vieta 3:** ritarda il finale a circa il 78% della partita e porta il perfetto al 90% contro l'orizzonte 20.
- In tutte le varianti il bilanciamento regge.
- Non ancora misurato sotto le regole con il Sonno.

## Conclusione
I ritocchi sulle regole spostano la fase meccanica ma non la eliminano. Serve cambiare le dinamiche, cioè aggiungere elementi che rendano il finale non memorizzabile o non calcolabile.

## Opzioni aperte
1. **Modificatori casuali per partita** (es. massimo 3 scatti, misère, collegamento "bloccato"), così non esiste una formula unica da imparare. È la più coerente con il criterio "molte più variabili, stessa semplicità".
2. **Informazione nascosta o asimmetrica** (es. una testa o un obiettivo segreto per giocatore). È pesante ma rompe davvero la soluzione esatta.
3. **Bot "Esperto"** (profondità 8–9) come livello intermedio. Non cambia il gioco, solo la difficoltà.
4. **Vieta 3 / vieta 4** da rimisurare con il Sonno (script pronto, esiti già buoni).
5. Ricordare che il vincolo delle regole è: le regole del nucleo sono protette, e ogni nuova regola deve aumentare molto le variabili senza complicare.

## Altri pendenti
- Piccole animazioni sulle facce (respiro, ringhio del lupo): servono frame con bocca aperta. Vedi `docs/passaggio-di-consegne.md`.
- Makoka del giorno col Sonno.
- Login Google/Apple, storico e suoni, variante misère (vedi `docs/backlog.md`).

## Strumenti di laboratorio
`scripts/lab/` contiene sleepLab, sleep2Lab, treeLab, distLab, moveLab, onceLab, tiltLab, ownLab, lockLab, mountLab e forbidLab. Misure dettagliate in `docs/modalita-advanced.md`.
