<div class="cover">

# VALUTAZIONE INDIPENDENTE DEL GIOCO – RAPPORTO SCIENTIFICO E COMPARATIVO

**Gioco:** MAKOKA (nome di lavoro precedente: TOTEM, «Nim a incastro»)

**Versione analizzata:** repository `mzungu76/totemic`, ramo `main`, commit `b2ab60d` del 5 dicembre 2026 (`package.json` 0.1.0, protocollo online 9,
regole «Tre Lune con le Magie» in vigore dal 3 dicembre 2026)

**Modalità valutate:** Tre Lune (al meglio di tre Lune, l'unica classificata) e Scintilla (una Luna), con totem di 4, 5 e 6 teste

**Data:** 5 dicembre 2026 · **Lingua:** italiano

**Natura del documento:** analisi indipendente. Motore, solutore, agenti e statistiche sono stati riscritti da zero. Gli strumenti e i dati
delle analisi precedenti presenti nel repository (`docs/analisi-indipendente/`) non sono stati riusati; i loro risultati sono citati solo come
termine di confronto. Il repository non è stato modificato: tutto il lavoro è nella cartella separata `game-analysis/`.

</div>

## Come leggere questo rapporto

Ogni risultato porta una lettera che dice da dove viene:

| Classe | Significato |
|---|---|
| **A – Dimostrato** | Dimostrazione matematica, oppure esplorazione completa di tutti gli stati con un motore validato |
| **B – Computazionale** | Esplorazione automatica di stati, con limiti dichiarati |
| **C – Statistico** | Partite simulate tra agenti artificiali, con intervalli di confidenza |
| **D – Ipotesi** | Interpretazione ancora da verificare |
| **E – Valutazione soggettiva** | Giudizio dell'analista (non ci sono dati di giocatori umani) |

Le parole «vince chi inizia» si riferiscono sempre al **gioco perfetto** (entrambi i giocatori non sbagliano mai) quando la classe è A. Quando la
classe è C si riferiscono alle partite tra agenti, che sbagliano.

Glossario minimo:
- **Mezzo turno**: una singola mossa di un giocatore. Una «mossa» per giocatore = due mezzi turni.
- **Posizione vinta / persa**: con gioco perfetto da lì in poi, chi deve muovere vince / perde.
- **Errore decisivo**: una mossa che trasforma una posizione vinta in una persa.
- **Agente**: un giocatore artificiale (casuale, tattico, ricerca alpha-beta, Monte Carlo, perfetto…).

