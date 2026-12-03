# Cose in attesa (da ricordare)

- **Versione Advanced** (separata dal Classico, che resta congelato: `docs/versioni.md`). Primo esperimento: **spostamenti verticali** dei blocchi, risultati e ragionamento in `docs/modalita-advanced.md` (candidato: l'Aquila scende di un posto, una volta per partita, condivisa).

- **Classifica ed Elo** — in lavorazione: decisioni e piano in `docs/classifica-elo.md` (accesso Google/Apple, filtro soprannomi, puzzle solo personale). Fatti: Elo e filtro soprannomi con test; manca D1, accesso, coda classificata.
- **Secondo strato di profondità (Modalità Sciamano, in pausa)** — analisi in `docs/modalita-sciamano.md`; poteri delle teste (una volta per partita, condivisi) o poteri degli spiriti scelti dal giocatore: da prototipare nel motore con il solutore prima di toccare l'interfaccia.
- **Aquila**: rigenerare le 12 viste con la stessa inquadratura degli altri animali (prompt già pronto). Per ora lasciata com'è.
- **Cronologia delle partite** («Le tue partite») e **suono**: rimandati dopo la sistemazione delle pagine.
- **Variante inversa** (chi allinea per ultimo perde): i calcoli dicono che non cambia l'equilibrio, solo il finale. Priorità bassa.
- **Sonno nel gioco base** (fatto ovunque tranne il Makoka del giorno): online (protocollo 4), partita guidata, partenze equilibrate dedicate, bot in un Web Worker. Resta solo il **Makoka del giorno**, che è un puzzle con le sole rotazioni: adattarlo al Sonno richiede una nuova generazione dei puzzle e delle soluzioni. Vedi `docs/versioni.md`.
- **Orologio di partita online** (a testa, come agli scacchi): oggi vale solo per le partite locali. Serve un orologio sul server (Durable Object con `alarm`, mossa di «salto turno» nel protocollo `src/online/protocol.ts` e in `match.ts`, nuova versione del protocollo) perché non sia aggirabile. Da valutare anche se il tempo debba dare punti Elo diversi.
- **Suoni veri**: i temi musicali sono quelli dell'autore (`public/audio/`); gli effetti Caos/Ordine/tempo sono ancora sintetizzati e provvisori. Offline la musica non c'è (non è nella cache della PWA).
- **Torneo 2**: le nuove regole (Rabbia con vicino, Paura con blocco) non sono state misurate con un solutore.
- **Punteggio ufficiale convalidato dal server**: oggi la bravura ufficiale (solo partite tra giocatori) è nel browser; per renderla vera serve l'accesso e la scrittura del risultato dal `MatchDO` (`docs/classifica-elo.md`).
- **Maestro a 6 teste**: batte il Difficile solo il 68% con l'Inseguimento (obiettivo ≈90%): servono una ricerca migliore (ordinamento delle mosse, tabelle di trasposizione più compatte) o un solutore esatto più leggero. **Icona vera dell'Inseguimento**. **Tempo per turno online** e **punteggio ufficiale convalidato dal server** (già in elenco).
