# Facce arrabbiate (variante Rabbia)

Quando viene giocata la Rabbia, l'animale colpito mostra la **faccia feroce** (bocca aperta, zanne, sguardo cattivo) finché è arrabbiato, cioè fino alla mossa successiva. Stessa idea degli occhi chiusi del Sonno (`docs/prompt-occhi-chiusi.md`), con gli stessi script.

## Immagini
- Servono le stesse 5 viste per animale: 0°, 30°, 60°, 300°, 330° (30 immagini). Le altre tessere dell'atlante restano quelle normali.
- Originali in `art-src/rage/<animale>-<angolo>.png` (469×320, sfondo trasparente).

## Come importarle
1. Se il generatore dà **una tavola con i 5 volti** (sfondo bianco, a scacchi o trasparente):
   `python3 scripts/art/importSleepSheet.py <animale> <tavola.png> <angoli> <pole|bbox> rage`
2. `<angoli>` è l'elenco degli angoli **nell'ordine di lettura dei volti** (righe dall'alto, poi da sinistra). Le tavole non sono sempre in ordine 0,30,60,300,330 (a righe da 2+3, 3+2, o tutto su una riga): si scrive l'ordine reale, per esempio `30,300,60,0,330`.
3. Per capire quale volto è 30° e quale 60° (e 330°/300°) si confronta con la vista originale `art-src/<animale>-<angolo>.webp`: a 60° e 300° la testa è più girata, la parte frontale del muso è più di profilo.
4. `pole` (default) allinea altezza e centro del palo; `bbox` allinea l'intero disegno (usato per Bisonte e Aquila, con corna e ali larghe).

Ordine usato per le tavole attuali (lettura → angolo):

| Animale | Ordine di lettura |
|---|---|
| Puma | 30, 300, 60, 0, 330 |
| Gufo | 30, 60, 300, 0, 330 |
| Orso | 0, 300, 330, 60, 30 |
| Bisonte (bbox) | 30, 60, 300, 0, 330 |
| Aquila (bbox) | 60, 0, 300, 30, 330 |
| Lupo (scala ×1,12) | 30, 0, 60, 300, 330 |

La distinzione 30°/60° è stata fatta a occhio e con la silhouette: se in gioco una vista intermedia sembra girata dalla parte sbagliata, basta riordinare gli angoli e reimportare (30° e 330° compaiono solo durante una rotazione o il trascinamento).

## Atlanti e codice
- `python3 scripts/art/buildSleepAtlas.py rage` crea `src/assets/art/<animale>-rage-atlas.webp` (stessa griglia 4×3 dell'atlante normale).
- `src/rendering/sprites/blockSprites.ts`: `BLOCK_RAGE_SPRITES`.
- `src/rendering/scene/campCanvas.ts`: se il blocco è `angry` si disegna l'atlante arrabbiato con una leggera tinta rossa (`ragedImage` in `campImages.ts`). L'intensità è la costante `RAGE_TINT` (0 = nessuna tinta, solo la faccia). Il «Grr!», l'icona delle zanne e i testi di stato non sono cambiati.
- Il Sonno ha la precedenza (un animale non riceve due effetti nella stessa partita).
- Vale ovunque si usi la scena del totem: partita, replay, online.

## Dimensioni
Il volto generato va ingrandito o rimpicciolito finché area e larghezza coincidono con la vista originale (si confrontano con `art-src/<animale>-<angolo>.webp`). Se risulta più piccolo, si passa un moltiplicatore come 6° argomento dello script (`... pole rage 1.12`): il disegno resta ancorato in alto e il bordo inferiore del palo viene tagliato. Per il Lupo serve ×1,12 (altrimenti appare circa il 7% più piccolo); gli altri animali sono già entro il 3%.
