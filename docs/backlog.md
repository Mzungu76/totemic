# Cose in attesa (aggiornato al 05/12/2026)

## Da fare
- **Filtro dei soprannomi**: `checkNickname` (`src/domain/rating/nickname.ts`) è pronto e testato ma non è collegato né al profilo né al
  server, e i soprannomi ora sono pubblici (classifica, amici). Va applicato nel profilo e in `PlayersDO`.
- **Orologio nelle partite online** (a testa, come agli scacchi): oggi vale solo per le partite locali. Serve un orologio sul server (Durable
  Object con `alarm`, mossa di «tempo scaduto» nel protocollo `src/online/protocol.ts` e in `match.ts`, nuova versione del protocollo) perché
  non sia aggirabile. Da valutare se il tempo debba dare bravure diverse.
- **Vista iniziale degli enigmi**: alcuni Makoka del giorno partono con quasi tutte le teste di schiena (es. 3 dicembre, `4,3,3,3`); girare la
  vista iniziale verso le facce renderebbe più chiaro cosa succede.
- **Account su più dispositivi**: l'account vive nel browser; un accesso Google/Apple (`docs/classifica-elo.md`) permetterebbe di ritrovarlo.
- **Spiriti del campo e giocatori veri**: `realPlayers` in `src/data/campo.json` si aggiorna a mano; potrebbe fornirlo `PlayersDO`.

## Idee (priorità bassa)
- **Versione Advanced** separata (`docs/modalita-advanced.md`): candidato «l'Aquila scende di un posto, una volta per partita».
- **Modalità Sciamano** (in pausa, `docs/modalita-sciamano.md`): poteri delle teste o degli spiriti, da prototipare prima nel motore.
- **Aquila**: rigenerare le 12 viste con la stessa inquadratura degli altri animali.
- **Cronologia delle partite** («Le tue partite»).
- **Suoni**: i temi musicali sono quelli dell'autore (`public/audio/`); offline la musica non c'è (non è nella cache della PWA).
- **Variante inversa** (chi allinea per ultimo perde): non cambia l'equilibrio, solo il finale.
- **Potatura del motore**: in `sleep.ts` restano regole non più raggiungibili (Paura, Spezza e Sigilla, versione torneo 2); in `src/domain`
  restano i motori delle prime varianti (Nim, carte, identità segrete). Da togliere se non servono più.
