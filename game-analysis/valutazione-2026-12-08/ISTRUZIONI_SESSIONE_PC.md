# Istruzioni per una sessione di Claude Code sul PC dell'utente

Obiettivo: far girare sul PC i calcoli che nel cloud non entrano in memoria o vengono interrotti dai riavvii,
e salvare i risultati nello stesso ramo del repository.

## Preparazione (Windows: usare WSL con Ubuntu)
```
sudo apt update && sudo apt install -y g++ git
git clone https://github.com/Mzungu76/totemic.git
cd totemic && git checkout ccr-3c0b3b14-dnatdp
cd game-analysis/valutazione-2026-12-08/technical/engine
./build.sh
```
Gli strumenti sono in C++17 senza dipendenze (g++ 13). `build.sh` usa `-march=native`: i programmi compilati vanno rifatti su ogni PC e non si salvano nel repository.

## Cosa lanciare (Balzo con scavalcamento, `MAKOKA_VAR=balzosalto`)
- Tre Lune esatta a 5 teste: `./run_balzosalto_exact5.sh` (serve circa 9–13 GB di RAM, fino a 2 ore).
- Partite tra programmi mancanti: `NS="4" ./run_balzosalto_sims.sh` e `NS="5" ./run_balzosalto_sims.sh`
  (le serie con un CSV già completo vengono saltate).
- A 6 teste restano: `NS="6" ./run_balzosalto_sims.sh`.
- Sono prive di salvataggio intermedio: ogni serie scrive il proprio CSV solo alla fine.

## Regole
- Non modificare il codice del gioco: l'analisi sta solo in `game-analysis/valutazione-2026-12-08/`.
- Salvare ogni serie finita con `git add` dei suoi file (`games/*.txt`, `raw/**/*.csv`) e `git push` sul ramo `ccr-3c0b3b14-dnatdp`. Non salvare i `log.txt` finché le serie girano.
- Non inventare né simulare risultati.
