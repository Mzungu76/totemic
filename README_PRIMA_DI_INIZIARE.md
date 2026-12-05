# TOTEM — Kit per Claude Code

> **Archivio.** Kit iniziale del progetto «TOTEM», oggi MAKOKA: per lo stato attuale leggere `README.md` e `docs/passaggio-di-consegne.md`.

Questo pacchetto contiene il prompt di sviluppo e i due riferimenti grafici da fornire a Claude Code.

## Contenuto

- `PROMPT_CLAUDE_CODE_TOTEM.md` — specifica completa per realizzare l'app.
- `references/totem-ui-reference.png` — mockup mobile approvato, con il totem monumentale in vista frontale.
- `references/comic-style-reference.jpg` — riferimento per lo stile fumettoso dei personaggi e il tratto illustrato.

## Come utilizzarlo

1. Crea un repository GitHub vuoto, ad esempio `totem-game`.
2. Estrai il contenuto di questo ZIP nella cartella del repository, mantenendo la cartella `references`.
3. Apri la cartella del repository con Claude Code.
4. Incolla a Claude Code il contenuto di `PROMPT_CLAUDE_CODE_TOTEM.md` oppure chiedigli: «Leggi `PROMPT_CLAUDE_CODE_TOTEM.md` e segui tutte le istruzioni. Usa le immagini in `references/` come riferimenti grafici».
5. Lascia che realizzi prima il motore e i test delle regole, poi il renderer e l'interfaccia.

## Nota sulle regole

Il prompt formalizza il movimento attraverso gruppi rigidi: quando blocchi adiacenti si allineano, si uniscono e da quel momento ruotano insieme. Il gruppo ancorato al Fuoco Sacro non può più muoversi. È prevista una regola di progressione configurabile per evitare partite infinite: ogni mossa della modalità MVP deve produrre almeno un nuovo collegamento permanente. Questa assunzione è evidenziata nel prompt e deve essere verificata nei test di gioco.
