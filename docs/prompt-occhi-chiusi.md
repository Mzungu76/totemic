# Prompt per gli animali con gli occhi chiusi (variante Sonno)

Oggi l'animale addormentato è solo **desaturato** (colori spenti) con uno «Zz». Per renderlo credibile servono le sue immagini con gli **occhi chiusi**.
Questo file dice **quali viste servono davvero**, come generarle senza stravolgere lo stile e contiene i prompt pronti da incollare.

## Quali viste servono
Ogni animale ha 12 viste da 30° in `art-src/<animale>-<angolo>.webp` (469×320 px, sfondo trasparente). In gioco compaiono solo 8 viste per animale (profili puri a 90°, 120°, 240°, 270° non si usano mai), e **gli occhi si vedono solo in 5 di queste**:

| Angolo | Quando compare | Occhi visibili? | Serve? |
|---|---|---|---|
| 0° | testa a riposo, di fronte | sì, entrambi | **sì** |
| 30° | solo durante una rotazione o mentre si gira la vista a dito | sì | **sì** |
| 60° | testa a riposo, tre quarti | sì (uno intero, l'altro in parte) | **sì** |
| 300° | testa a riposo, tre quarti dall'altro lato | sì | **sì** |
| 330° | solo durante una rotazione o mentre si gira la vista a dito | sì | **sì** |
| 150°, 210° | testa a riposo, quasi di spalle | no (solo uno spicchio minuscolo di occhio per Gufo e Aquila) | no (facoltative per Gufo e Aquila) |
| 180° | testa a riposo, di spalle | no | no |
| 90°, 120°, 240°, 270° | non si usano mai | – | no |

**Totale: 5 viste × 6 animali = 30 immagini.** Le viste a 30° e 330° servono solo quando si trascina il totem o durante una rotazione: se si vuole risparmiare, si possono fare per ultime (nel frattempo l'animale addormentato mostrerebbe per un istante gli occhi aperti).

## Come generarle (importante)
- Usare un generatore **con modifica di immagine** (si allega l'immagine originale `art-src/<animale>-<angolo>.webp` e si chiede di chiudere gli occhi): così posa, colori, contorni e pelo restano identici e cambia solo lo sguardo. Generare da zero non darebbe mai lo stesso stile.
- Un'immagine per volta, con la **sua** vista di riferimento allegata. Non allegare altre viste: confonde.
- Risultato: PNG con trasparenza, **469×320 px**, stessa inquadratura. Se il generatore restituisce un'altra dimensione o uno sfondo pieno, ridimensionare/ritagliare e togliere lo sfondo (non si può spostare né ingrandire la testa: nell'atlante le tessere si sovrappongono al palo).
- Salvare in `art-src/sleep/<animale>-<angolo>.png`, per esempio `art-src/sleep/owl-0.png`.
- Controllo a occhio, per ogni immagine: stesso contorno spesso; occhi chiusi come due archi scuri curvi verso il basso; nessuna pupilla; sopracciglia rilassate ma riconoscibili; il resto (becco, naso, corna, orecchie, palo) identico; niente testo né «Zz».
- Coerenza tra le viste dello stesso animale: gli archi devono avere lo stesso spessore e la stessa curva in tutte e 5 le viste. Se una vista esce diversa, rigenerarla allegando anche la vista già buona come riferimento di stile.
- Se un'immagine ha ancora un occhio aperto o ne inventa uno dove nell'originale è nascosto, scartarla.

## Dopo la generazione
Se il generatore restituisce **una tavola con i 5 volti** (ordine di lettura: 0°, 30°, 60°, 300°, 330°, sfondo a scacchi incluso), basta `python3 scripts/art/importSleepSheet.py <animale> <tavola.png>`: toglie lo sfondo (trasparenza vera), ridimensiona e allinea ogni volto alla vista originale (altezza e centro del palo) e salva `art-src/sleep/<animale>-<angolo>.png`. Fatto per **tutti e sei gli animali** (da tavole generate; accetta sfondo a scacchi, bianco o trasparente; per il Bisonte, con le corna molto larghe, `bbox` allinea meglio del palo: `... 0,30,60,300,330 bbox`).

`python3 scripts/art/buildSleepAtlas.py` unisce le immagini in `src/assets/art/<animale>-sleep-atlas.webp` (stessa griglia 4×3 dell'atlante normale: le tessere non fornite restano quelle con gli occhi aperti). Poi il disegno dell'animale addormentato userà questi atlanti al posto della sola desaturazione (da collegare al codice quando le immagini ci sono; la desaturazione può restare come aiuto in più, da decidere guardando il risultato).

## Prompt pronti (in inglese: i generatori di immagini rispondono meglio)
Ogni prompt va incollato **con allegata** l'immagine indicata sopra di esso.


### Eagle (Aquila)

**1. `art-src/eagle-0.webp` → `art-src/sleep/eagle-0.png`**

```
Edit the attached illustration of a carved totem-pole head (Eagle, front view, looking straight at the viewer). Keep EVERYTHING exactly identical: same canvas size (469×320 px), same pose and head position, same silhouette, same colors, same black outline weight, same fur/feather texture, same wooden pole, fully TRANSPARENT background (no shadow, no ground, no text). Change ONLY the eyes: redraw the eagle's eyes (blue-teal eyes with a dark pupil under thick dark-blue brow stripes, next to the golden hooked beak) as peacefully CLOSED, sleeping eyes. Draw each closed eye as a thick, dark, downward-curved eyelid arc (like a sleeping cartoon character), with the same heavy black outline as the rest of the artwork; fill the eyelid with the surrounding fur/feather color; no pupils, no iris, no eyelashes, no sparkles. Relax the brow: keep the same brow marks and colors but slightly lowered and softened, with no angry slant. Both eyes are visible: close both, symmetrical. The eagle also has spread wings: do not touch the wings, the beak, the feathers or the pole. Do not add any "Zz" symbol or other decoration (the game draws it). Same flat cartoon style as the reference. Output: PNG with alpha, 469×320 px.
```

**2. `art-src/eagle-30.webp` → `art-src/sleep/eagle-30.png`**

```
Edit the attached illustration of a carved totem-pole head (Eagle, three-quarter view turned slightly away from the front). Keep EVERYTHING exactly identical: same canvas size (469×320 px), same pose and head position, same silhouette, same colors, same black outline weight, same fur/feather texture, same wooden pole, fully TRANSPARENT background (no shadow, no ground, no text). Change ONLY the eyes: redraw the eagle's eyes (blue-teal eyes with a dark pupil under thick dark-blue brow stripes, next to the golden hooked beak) as peacefully CLOSED, sleeping eyes. Draw each closed eye as a thick, dark, downward-curved eyelid arc (like a sleeping cartoon character), with the same heavy black outline as the rest of the artwork; fill the eyelid with the surrounding fur/feather color; no pupils, no iris, no eyelashes, no sparkles. Relax the brow: keep the same brow marks and colors but slightly lowered and softened, with no angry slant. Both eyes are visible, the farther one slightly foreshortened: close both and keep the perspective. The eagle also has spread wings: do not touch the wings, the beak, the feathers or the pole. Do not add any "Zz" symbol or other decoration (the game draws it). Same flat cartoon style as the reference. Output: PNG with alpha, 469×320 px.
```

**3. `art-src/eagle-60.webp` → `art-src/sleep/eagle-60.png`**

```
Edit the attached illustration of a carved totem-pole head (Eagle, strong three-quarter view, almost in profile). Keep EVERYTHING exactly identical: same canvas size (469×320 px), same pose and head position, same silhouette, same colors, same black outline weight, same fur/feather texture, same wooden pole, fully TRANSPARENT background (no shadow, no ground, no text). Change ONLY the eyes: redraw the eagle's eyes (blue-teal eyes with a dark pupil under thick dark-blue brow stripes, next to the golden hooked beak) as peacefully CLOSED, sleeping eyes. Draw each closed eye as a thick, dark, downward-curved eyelid arc (like a sleeping cartoon character), with the same heavy black outline as the rest of the artwork; fill the eyelid with the surrounding fur/feather color; no pupils, no iris, no eyelashes, no sparkles. Relax the brow: keep the same brow marks and colors but slightly lowered and softened, with no angry slant. The near eye is fully visible and the far eye may be partly hidden: close every eye that is visible in the reference (even the partly hidden one) and do not invent an eye that is hidden in the reference. The eagle also has spread wings: do not touch the wings, the beak, the feathers or the pole. Do not add any "Zz" symbol or other decoration (the game draws it). Same flat cartoon style as the reference. Output: PNG with alpha, 469×320 px.
```

**4. `art-src/eagle-300.webp` → `art-src/sleep/eagle-300.png`**

```
Edit the attached illustration of a carved totem-pole head (Eagle, strong three-quarter view, almost in profile, turned the opposite way from the 60° view). Keep EVERYTHING exactly identical: same canvas size (469×320 px), same pose and head position, same silhouette, same colors, same black outline weight, same fur/feather texture, same wooden pole, fully TRANSPARENT background (no shadow, no ground, no text). Change ONLY the eyes: redraw the eagle's eyes (blue-teal eyes with a dark pupil under thick dark-blue brow stripes, next to the golden hooked beak) as peacefully CLOSED, sleeping eyes. Draw each closed eye as a thick, dark, downward-curved eyelid arc (like a sleeping cartoon character), with the same heavy black outline as the rest of the artwork; fill the eyelid with the surrounding fur/feather color; no pupils, no iris, no eyelashes, no sparkles. Relax the brow: keep the same brow marks and colors but slightly lowered and softened, with no angry slant. The near eye is fully visible and the far eye may be partly hidden: close every eye that is visible in the reference (even the partly hidden one) and do not invent an eye that is hidden in the reference. The eagle also has spread wings: do not touch the wings, the beak, the feathers or the pole. Do not add any "Zz" symbol or other decoration (the game draws it). Same flat cartoon style as the reference. Output: PNG with alpha, 469×320 px.
```

**5. `art-src/eagle-330.webp` → `art-src/sleep/eagle-330.png`**

```
Edit the attached illustration of a carved totem-pole head (Eagle, three-quarter view turned slightly away from the front, the opposite way from the 30° view). Keep EVERYTHING exactly identical: same canvas size (469×320 px), same pose and head position, same silhouette, same colors, same black outline weight, same fur/feather texture, same wooden pole, fully TRANSPARENT background (no shadow, no ground, no text). Change ONLY the eyes: redraw the eagle's eyes (blue-teal eyes with a dark pupil under thick dark-blue brow stripes, next to the golden hooked beak) as peacefully CLOSED, sleeping eyes. Draw each closed eye as a thick, dark, downward-curved eyelid arc (like a sleeping cartoon character), with the same heavy black outline as the rest of the artwork; fill the eyelid with the surrounding fur/feather color; no pupils, no iris, no eyelashes, no sparkles. Relax the brow: keep the same brow marks and colors but slightly lowered and softened, with no angry slant. Both eyes are visible, the farther one slightly foreshortened: close both and keep the perspective. The eagle also has spread wings: do not touch the wings, the beak, the feathers or the pole. Do not add any "Zz" symbol or other decoration (the game draws it). Same flat cartoon style as the reference. Output: PNG with alpha, 469×320 px.
```


### Wolf (Lupo)

**6. `art-src/wolf-0.webp` → `art-src/sleep/wolf-0.png`**

```
Edit the attached illustration of a carved totem-pole head (Wolf, front view, looking straight at the viewer). Keep EVERYTHING exactly identical: same canvas size (469×320 px), same pose and head position, same silhouette, same colors, same black outline weight, same fur/feather texture, same wooden pole, fully TRANSPARENT background (no shadow, no ground, no text). Change ONLY the eyes: redraw the wolf's eyes (yellow almond-shaped eyes with black pupils under a heavy scowling brow) as peacefully CLOSED, sleeping eyes. Draw each closed eye as a thick, dark, downward-curved eyelid arc (like a sleeping cartoon character), with the same heavy black outline as the rest of the artwork; fill the eyelid with the surrounding fur/feather color; no pupils, no iris, no eyelashes, no sparkles. Relax the brow: keep the same brow marks and colors but slightly lowered and softened, with no angry slant. Both eyes are visible: close both, symmetrical. Do not touch the teal ears, the grey fur, the cream muzzle, the nose or the pole. Do not add any "Zz" symbol or other decoration (the game draws it). Same flat cartoon style as the reference. Output: PNG with alpha, 469×320 px.
```

**7. `art-src/wolf-30.webp` → `art-src/sleep/wolf-30.png`**

```
Edit the attached illustration of a carved totem-pole head (Wolf, three-quarter view turned slightly away from the front). Keep EVERYTHING exactly identical: same canvas size (469×320 px), same pose and head position, same silhouette, same colors, same black outline weight, same fur/feather texture, same wooden pole, fully TRANSPARENT background (no shadow, no ground, no text). Change ONLY the eyes: redraw the wolf's eyes (yellow almond-shaped eyes with black pupils under a heavy scowling brow) as peacefully CLOSED, sleeping eyes. Draw each closed eye as a thick, dark, downward-curved eyelid arc (like a sleeping cartoon character), with the same heavy black outline as the rest of the artwork; fill the eyelid with the surrounding fur/feather color; no pupils, no iris, no eyelashes, no sparkles. Relax the brow: keep the same brow marks and colors but slightly lowered and softened, with no angry slant. Both eyes are visible, the farther one slightly foreshortened: close both and keep the perspective. Do not touch the teal ears, the grey fur, the cream muzzle, the nose or the pole. Do not add any "Zz" symbol or other decoration (the game draws it). Same flat cartoon style as the reference. Output: PNG with alpha, 469×320 px.
```

**8. `art-src/wolf-60.webp` → `art-src/sleep/wolf-60.png`**

```
Edit the attached illustration of a carved totem-pole head (Wolf, strong three-quarter view, almost in profile). Keep EVERYTHING exactly identical: same canvas size (469×320 px), same pose and head position, same silhouette, same colors, same black outline weight, same fur/feather texture, same wooden pole, fully TRANSPARENT background (no shadow, no ground, no text). Change ONLY the eyes: redraw the wolf's eyes (yellow almond-shaped eyes with black pupils under a heavy scowling brow) as peacefully CLOSED, sleeping eyes. Draw each closed eye as a thick, dark, downward-curved eyelid arc (like a sleeping cartoon character), with the same heavy black outline as the rest of the artwork; fill the eyelid with the surrounding fur/feather color; no pupils, no iris, no eyelashes, no sparkles. Relax the brow: keep the same brow marks and colors but slightly lowered and softened, with no angry slant. The near eye is fully visible and the far eye may be partly hidden: close every eye that is visible in the reference (even the partly hidden one) and do not invent an eye that is hidden in the reference. Do not touch the teal ears, the grey fur, the cream muzzle, the nose or the pole. Do not add any "Zz" symbol or other decoration (the game draws it). Same flat cartoon style as the reference. Output: PNG with alpha, 469×320 px.
```

**9. `art-src/wolf-300.webp` → `art-src/sleep/wolf-300.png`**

```
Edit the attached illustration of a carved totem-pole head (Wolf, strong three-quarter view, almost in profile, turned the opposite way from the 60° view). Keep EVERYTHING exactly identical: same canvas size (469×320 px), same pose and head position, same silhouette, same colors, same black outline weight, same fur/feather texture, same wooden pole, fully TRANSPARENT background (no shadow, no ground, no text). Change ONLY the eyes: redraw the wolf's eyes (yellow almond-shaped eyes with black pupils under a heavy scowling brow) as peacefully CLOSED, sleeping eyes. Draw each closed eye as a thick, dark, downward-curved eyelid arc (like a sleeping cartoon character), with the same heavy black outline as the rest of the artwork; fill the eyelid with the surrounding fur/feather color; no pupils, no iris, no eyelashes, no sparkles. Relax the brow: keep the same brow marks and colors but slightly lowered and softened, with no angry slant. The near eye is fully visible and the far eye may be partly hidden: close every eye that is visible in the reference (even the partly hidden one) and do not invent an eye that is hidden in the reference. Do not touch the teal ears, the grey fur, the cream muzzle, the nose or the pole. Do not add any "Zz" symbol or other decoration (the game draws it). Same flat cartoon style as the reference. Output: PNG with alpha, 469×320 px.
```

**10. `art-src/wolf-330.webp` → `art-src/sleep/wolf-330.png`**

```
Edit the attached illustration of a carved totem-pole head (Wolf, three-quarter view turned slightly away from the front, the opposite way from the 30° view). Keep EVERYTHING exactly identical: same canvas size (469×320 px), same pose and head position, same silhouette, same colors, same black outline weight, same fur/feather texture, same wooden pole, fully TRANSPARENT background (no shadow, no ground, no text). Change ONLY the eyes: redraw the wolf's eyes (yellow almond-shaped eyes with black pupils under a heavy scowling brow) as peacefully CLOSED, sleeping eyes. Draw each closed eye as a thick, dark, downward-curved eyelid arc (like a sleeping cartoon character), with the same heavy black outline as the rest of the artwork; fill the eyelid with the surrounding fur/feather color; no pupils, no iris, no eyelashes, no sparkles. Relax the brow: keep the same brow marks and colors but slightly lowered and softened, with no angry slant. Both eyes are visible, the farther one slightly foreshortened: close both and keep the perspective. Do not touch the teal ears, the grey fur, the cream muzzle, the nose or the pole. Do not add any "Zz" symbol or other decoration (the game draws it). Same flat cartoon style as the reference. Output: PNG with alpha, 469×320 px.
```


### Bear (Orso)

**11. `art-src/bear-0.webp` → `art-src/sleep/bear-0.png`**

```
Edit the attached illustration of a carved totem-pole head (Bear, front view, looking straight at the viewer). Keep EVERYTHING exactly identical: same canvas size (469×320 px), same pose and head position, same silhouette, same colors, same black outline weight, same fur/feather texture, same wooden pole, fully TRANSPARENT background (no shadow, no ground, no text). Change ONLY the eyes: redraw the bear's eyes (small dark-brown eyes under a heavy frowning brow) as peacefully CLOSED, sleeping eyes. Draw each closed eye as a thick, dark, downward-curved eyelid arc (like a sleeping cartoon character), with the same heavy black outline as the rest of the artwork; fill the eyelid with the surrounding fur/feather color; no pupils, no iris, no eyelashes, no sparkles. Relax the brow: keep the same brow marks and colors but slightly lowered and softened, with no angry slant. Both eyes are visible: close both, symmetrical. Do not touch the round ears, the brown fur, the snout, the nose or the pole. Do not add any "Zz" symbol or other decoration (the game draws it). Same flat cartoon style as the reference. Output: PNG with alpha, 469×320 px.
```

**12. `art-src/bear-30.webp` → `art-src/sleep/bear-30.png`**

```
Edit the attached illustration of a carved totem-pole head (Bear, three-quarter view turned slightly away from the front). Keep EVERYTHING exactly identical: same canvas size (469×320 px), same pose and head position, same silhouette, same colors, same black outline weight, same fur/feather texture, same wooden pole, fully TRANSPARENT background (no shadow, no ground, no text). Change ONLY the eyes: redraw the bear's eyes (small dark-brown eyes under a heavy frowning brow) as peacefully CLOSED, sleeping eyes. Draw each closed eye as a thick, dark, downward-curved eyelid arc (like a sleeping cartoon character), with the same heavy black outline as the rest of the artwork; fill the eyelid with the surrounding fur/feather color; no pupils, no iris, no eyelashes, no sparkles. Relax the brow: keep the same brow marks and colors but slightly lowered and softened, with no angry slant. Both eyes are visible, the farther one slightly foreshortened: close both and keep the perspective. Do not touch the round ears, the brown fur, the snout, the nose or the pole. Do not add any "Zz" symbol or other decoration (the game draws it). Same flat cartoon style as the reference. Output: PNG with alpha, 469×320 px.
```

**13. `art-src/bear-60.webp` → `art-src/sleep/bear-60.png`**

```
Edit the attached illustration of a carved totem-pole head (Bear, strong three-quarter view, almost in profile). Keep EVERYTHING exactly identical: same canvas size (469×320 px), same pose and head position, same silhouette, same colors, same black outline weight, same fur/feather texture, same wooden pole, fully TRANSPARENT background (no shadow, no ground, no text). Change ONLY the eyes: redraw the bear's eyes (small dark-brown eyes under a heavy frowning brow) as peacefully CLOSED, sleeping eyes. Draw each closed eye as a thick, dark, downward-curved eyelid arc (like a sleeping cartoon character), with the same heavy black outline as the rest of the artwork; fill the eyelid with the surrounding fur/feather color; no pupils, no iris, no eyelashes, no sparkles. Relax the brow: keep the same brow marks and colors but slightly lowered and softened, with no angry slant. The near eye is fully visible and the far eye may be partly hidden: close every eye that is visible in the reference (even the partly hidden one) and do not invent an eye that is hidden in the reference. Do not touch the round ears, the brown fur, the snout, the nose or the pole. Do not add any "Zz" symbol or other decoration (the game draws it). Same flat cartoon style as the reference. Output: PNG with alpha, 469×320 px.
```

**14. `art-src/bear-300.webp` → `art-src/sleep/bear-300.png`**

```
Edit the attached illustration of a carved totem-pole head (Bear, strong three-quarter view, almost in profile, turned the opposite way from the 60° view). Keep EVERYTHING exactly identical: same canvas size (469×320 px), same pose and head position, same silhouette, same colors, same black outline weight, same fur/feather texture, same wooden pole, fully TRANSPARENT background (no shadow, no ground, no text). Change ONLY the eyes: redraw the bear's eyes (small dark-brown eyes under a heavy frowning brow) as peacefully CLOSED, sleeping eyes. Draw each closed eye as a thick, dark, downward-curved eyelid arc (like a sleeping cartoon character), with the same heavy black outline as the rest of the artwork; fill the eyelid with the surrounding fur/feather color; no pupils, no iris, no eyelashes, no sparkles. Relax the brow: keep the same brow marks and colors but slightly lowered and softened, with no angry slant. The near eye is fully visible and the far eye may be partly hidden: close every eye that is visible in the reference (even the partly hidden one) and do not invent an eye that is hidden in the reference. Do not touch the round ears, the brown fur, the snout, the nose or the pole. Do not add any "Zz" symbol or other decoration (the game draws it). Same flat cartoon style as the reference. Output: PNG with alpha, 469×320 px.
```

**15. `art-src/bear-330.webp` → `art-src/sleep/bear-330.png`**

```
Edit the attached illustration of a carved totem-pole head (Bear, three-quarter view turned slightly away from the front, the opposite way from the 30° view). Keep EVERYTHING exactly identical: same canvas size (469×320 px), same pose and head position, same silhouette, same colors, same black outline weight, same fur/feather texture, same wooden pole, fully TRANSPARENT background (no shadow, no ground, no text). Change ONLY the eyes: redraw the bear's eyes (small dark-brown eyes under a heavy frowning brow) as peacefully CLOSED, sleeping eyes. Draw each closed eye as a thick, dark, downward-curved eyelid arc (like a sleeping cartoon character), with the same heavy black outline as the rest of the artwork; fill the eyelid with the surrounding fur/feather color; no pupils, no iris, no eyelashes, no sparkles. Relax the brow: keep the same brow marks and colors but slightly lowered and softened, with no angry slant. Both eyes are visible, the farther one slightly foreshortened: close both and keep the perspective. Do not touch the round ears, the brown fur, the snout, the nose or the pole. Do not add any "Zz" symbol or other decoration (the game draws it). Same flat cartoon style as the reference. Output: PNG with alpha, 469×320 px.
```


### Owl (Gufo)

**16. `art-src/owl-0.webp` → `art-src/sleep/owl-0.png`**

```
Edit the attached illustration of a carved totem-pole head (Owl, front view, looking straight at the viewer). Keep EVERYTHING exactly identical: same canvas size (469×320 px), same pose and head position, same silhouette, same colors, same black outline weight, same fur/feather texture, same wooden pole, fully TRANSPARENT background (no shadow, no ground, no text). Change ONLY the eyes: redraw the owl's eyes (two big round yellow-orange eyes with black pupils inside the cream facial discs, under dark blue brow marks and red ear tufts) as peacefully CLOSED, sleeping eyes. Draw each closed eye as a thick, dark, downward-curved eyelid arc (like a sleeping cartoon character), with the same heavy black outline as the rest of the artwork; fill the eyelid with the surrounding fur/feather color; no pupils, no iris, no eyelashes, no sparkles. Relax the brow: keep the same brow marks and colors but slightly lowered and softened, with no angry slant. Both eyes are visible: close both, symmetrical. Do not touch the ear tufts, the beak, the feathers or the pole. Do not add any "Zz" symbol or other decoration (the game draws it). Same flat cartoon style as the reference. Output: PNG with alpha, 469×320 px.
```

**17. `art-src/owl-30.webp` → `art-src/sleep/owl-30.png`**

```
Edit the attached illustration of a carved totem-pole head (Owl, three-quarter view turned slightly away from the front). Keep EVERYTHING exactly identical: same canvas size (469×320 px), same pose and head position, same silhouette, same colors, same black outline weight, same fur/feather texture, same wooden pole, fully TRANSPARENT background (no shadow, no ground, no text). Change ONLY the eyes: redraw the owl's eyes (two big round yellow-orange eyes with black pupils inside the cream facial discs, under dark blue brow marks and red ear tufts) as peacefully CLOSED, sleeping eyes. Draw each closed eye as a thick, dark, downward-curved eyelid arc (like a sleeping cartoon character), with the same heavy black outline as the rest of the artwork; fill the eyelid with the surrounding fur/feather color; no pupils, no iris, no eyelashes, no sparkles. Relax the brow: keep the same brow marks and colors but slightly lowered and softened, with no angry slant. Both eyes are visible, the farther one slightly foreshortened: close both and keep the perspective. Do not touch the ear tufts, the beak, the feathers or the pole. Do not add any "Zz" symbol or other decoration (the game draws it). Same flat cartoon style as the reference. Output: PNG with alpha, 469×320 px.
```

**18. `art-src/owl-60.webp` → `art-src/sleep/owl-60.png`**

```
Edit the attached illustration of a carved totem-pole head (Owl, strong three-quarter view, almost in profile). Keep EVERYTHING exactly identical: same canvas size (469×320 px), same pose and head position, same silhouette, same colors, same black outline weight, same fur/feather texture, same wooden pole, fully TRANSPARENT background (no shadow, no ground, no text). Change ONLY the eyes: redraw the owl's eyes (two big round yellow-orange eyes with black pupils inside the cream facial discs, under dark blue brow marks and red ear tufts) as peacefully CLOSED, sleeping eyes. Draw each closed eye as a thick, dark, downward-curved eyelid arc (like a sleeping cartoon character), with the same heavy black outline as the rest of the artwork; fill the eyelid with the surrounding fur/feather color; no pupils, no iris, no eyelashes, no sparkles. Relax the brow: keep the same brow marks and colors but slightly lowered and softened, with no angry slant. The near eye is fully visible and the far eye may be partly hidden: close every eye that is visible in the reference (even the partly hidden one) and do not invent an eye that is hidden in the reference. Do not touch the ear tufts, the beak, the feathers or the pole. Do not add any "Zz" symbol or other decoration (the game draws it). Same flat cartoon style as the reference. Output: PNG with alpha, 469×320 px.
```

**19. `art-src/owl-300.webp` → `art-src/sleep/owl-300.png`**

```
Edit the attached illustration of a carved totem-pole head (Owl, strong three-quarter view, almost in profile, turned the opposite way from the 60° view). Keep EVERYTHING exactly identical: same canvas size (469×320 px), same pose and head position, same silhouette, same colors, same black outline weight, same fur/feather texture, same wooden pole, fully TRANSPARENT background (no shadow, no ground, no text). Change ONLY the eyes: redraw the owl's eyes (two big round yellow-orange eyes with black pupils inside the cream facial discs, under dark blue brow marks and red ear tufts) as peacefully CLOSED, sleeping eyes. Draw each closed eye as a thick, dark, downward-curved eyelid arc (like a sleeping cartoon character), with the same heavy black outline as the rest of the artwork; fill the eyelid with the surrounding fur/feather color; no pupils, no iris, no eyelashes, no sparkles. Relax the brow: keep the same brow marks and colors but slightly lowered and softened, with no angry slant. The near eye is fully visible and the far eye may be partly hidden: close every eye that is visible in the reference (even the partly hidden one) and do not invent an eye that is hidden in the reference. Do not touch the ear tufts, the beak, the feathers or the pole. Do not add any "Zz" symbol or other decoration (the game draws it). Same flat cartoon style as the reference. Output: PNG with alpha, 469×320 px.
```

**20. `art-src/owl-330.webp` → `art-src/sleep/owl-330.png`**

```
Edit the attached illustration of a carved totem-pole head (Owl, three-quarter view turned slightly away from the front, the opposite way from the 30° view). Keep EVERYTHING exactly identical: same canvas size (469×320 px), same pose and head position, same silhouette, same colors, same black outline weight, same fur/feather texture, same wooden pole, fully TRANSPARENT background (no shadow, no ground, no text). Change ONLY the eyes: redraw the owl's eyes (two big round yellow-orange eyes with black pupils inside the cream facial discs, under dark blue brow marks and red ear tufts) as peacefully CLOSED, sleeping eyes. Draw each closed eye as a thick, dark, downward-curved eyelid arc (like a sleeping cartoon character), with the same heavy black outline as the rest of the artwork; fill the eyelid with the surrounding fur/feather color; no pupils, no iris, no eyelashes, no sparkles. Relax the brow: keep the same brow marks and colors but slightly lowered and softened, with no angry slant. Both eyes are visible, the farther one slightly foreshortened: close both and keep the perspective. Do not touch the ear tufts, the beak, the feathers or the pole. Do not add any "Zz" symbol or other decoration (the game draws it). Same flat cartoon style as the reference. Output: PNG with alpha, 469×320 px.
```


### Bison (Bisonte)

**21. `art-src/bison-0.webp` → `art-src/sleep/bison-0.png`**

```
Edit the attached illustration of a carved totem-pole head (Bison, front view, looking straight at the viewer). Keep EVERYTHING exactly identical: same canvas size (469×320 px), same pose and head position, same silhouette, same colors, same black outline weight, same fur/feather texture, same wooden pole, fully TRANSPARENT background (no shadow, no ground, no text). Change ONLY the eyes: redraw the bison's eyes (small dark eyes with a stern look under the big shaggy brow, between the horns) as peacefully CLOSED, sleeping eyes. Draw each closed eye as a thick, dark, downward-curved eyelid arc (like a sleeping cartoon character), with the same heavy black outline as the rest of the artwork; fill the eyelid with the surrounding fur/feather color; no pupils, no iris, no eyelashes, no sparkles. Relax the brow: keep the same brow marks and colors but slightly lowered and softened, with no angry slant. Both eyes are visible: close both, symmetrical. Do not touch the horns, the teal fur, the muzzle or the pole. Do not add any "Zz" symbol or other decoration (the game draws it). Same flat cartoon style as the reference. Output: PNG with alpha, 469×320 px.
```

**22. `art-src/bison-30.webp` → `art-src/sleep/bison-30.png`**

```
Edit the attached illustration of a carved totem-pole head (Bison, three-quarter view turned slightly away from the front). Keep EVERYTHING exactly identical: same canvas size (469×320 px), same pose and head position, same silhouette, same colors, same black outline weight, same fur/feather texture, same wooden pole, fully TRANSPARENT background (no shadow, no ground, no text). Change ONLY the eyes: redraw the bison's eyes (small dark eyes with a stern look under the big shaggy brow, between the horns) as peacefully CLOSED, sleeping eyes. Draw each closed eye as a thick, dark, downward-curved eyelid arc (like a sleeping cartoon character), with the same heavy black outline as the rest of the artwork; fill the eyelid with the surrounding fur/feather color; no pupils, no iris, no eyelashes, no sparkles. Relax the brow: keep the same brow marks and colors but slightly lowered and softened, with no angry slant. Both eyes are visible, the farther one slightly foreshortened: close both and keep the perspective. Do not touch the horns, the teal fur, the muzzle or the pole. Do not add any "Zz" symbol or other decoration (the game draws it). Same flat cartoon style as the reference. Output: PNG with alpha, 469×320 px.
```

**23. `art-src/bison-60.webp` → `art-src/sleep/bison-60.png`**

```
Edit the attached illustration of a carved totem-pole head (Bison, strong three-quarter view, almost in profile). Keep EVERYTHING exactly identical: same canvas size (469×320 px), same pose and head position, same silhouette, same colors, same black outline weight, same fur/feather texture, same wooden pole, fully TRANSPARENT background (no shadow, no ground, no text). Change ONLY the eyes: redraw the bison's eyes (small dark eyes with a stern look under the big shaggy brow, between the horns) as peacefully CLOSED, sleeping eyes. Draw each closed eye as a thick, dark, downward-curved eyelid arc (like a sleeping cartoon character), with the same heavy black outline as the rest of the artwork; fill the eyelid with the surrounding fur/feather color; no pupils, no iris, no eyelashes, no sparkles. Relax the brow: keep the same brow marks and colors but slightly lowered and softened, with no angry slant. The near eye is fully visible and the far eye may be partly hidden: close every eye that is visible in the reference (even the partly hidden one) and do not invent an eye that is hidden in the reference. Do not touch the horns, the teal fur, the muzzle or the pole. Do not add any "Zz" symbol or other decoration (the game draws it). Same flat cartoon style as the reference. Output: PNG with alpha, 469×320 px.
```

**24. `art-src/bison-300.webp` → `art-src/sleep/bison-300.png`**

```
Edit the attached illustration of a carved totem-pole head (Bison, strong three-quarter view, almost in profile, turned the opposite way from the 60° view). Keep EVERYTHING exactly identical: same canvas size (469×320 px), same pose and head position, same silhouette, same colors, same black outline weight, same fur/feather texture, same wooden pole, fully TRANSPARENT background (no shadow, no ground, no text). Change ONLY the eyes: redraw the bison's eyes (small dark eyes with a stern look under the big shaggy brow, between the horns) as peacefully CLOSED, sleeping eyes. Draw each closed eye as a thick, dark, downward-curved eyelid arc (like a sleeping cartoon character), with the same heavy black outline as the rest of the artwork; fill the eyelid with the surrounding fur/feather color; no pupils, no iris, no eyelashes, no sparkles. Relax the brow: keep the same brow marks and colors but slightly lowered and softened, with no angry slant. The near eye is fully visible and the far eye may be partly hidden: close every eye that is visible in the reference (even the partly hidden one) and do not invent an eye that is hidden in the reference. Do not touch the horns, the teal fur, the muzzle or the pole. Do not add any "Zz" symbol or other decoration (the game draws it). Same flat cartoon style as the reference. Output: PNG with alpha, 469×320 px.
```

**25. `art-src/bison-330.webp` → `art-src/sleep/bison-330.png`**

```
Edit the attached illustration of a carved totem-pole head (Bison, three-quarter view turned slightly away from the front, the opposite way from the 30° view). Keep EVERYTHING exactly identical: same canvas size (469×320 px), same pose and head position, same silhouette, same colors, same black outline weight, same fur/feather texture, same wooden pole, fully TRANSPARENT background (no shadow, no ground, no text). Change ONLY the eyes: redraw the bison's eyes (small dark eyes with a stern look under the big shaggy brow, between the horns) as peacefully CLOSED, sleeping eyes. Draw each closed eye as a thick, dark, downward-curved eyelid arc (like a sleeping cartoon character), with the same heavy black outline as the rest of the artwork; fill the eyelid with the surrounding fur/feather color; no pupils, no iris, no eyelashes, no sparkles. Relax the brow: keep the same brow marks and colors but slightly lowered and softened, with no angry slant. Both eyes are visible, the farther one slightly foreshortened: close both and keep the perspective. Do not touch the horns, the teal fur, the muzzle or the pole. Do not add any "Zz" symbol or other decoration (the game draws it). Same flat cartoon style as the reference. Output: PNG with alpha, 469×320 px.
```


### Puma

**26. `art-src/puma-0.webp` → `art-src/sleep/puma-0.png`**

```
Edit the attached illustration of a carved totem-pole head (Puma, front view, looking straight at the viewer). Keep EVERYTHING exactly identical: same canvas size (469×320 px), same pose and head position, same silhouette, same colors, same black outline weight, same fur/feather texture, same wooden pole, fully TRANSPARENT background (no shadow, no ground, no text). Change ONLY the eyes: redraw the puma's eyes (green-yellow eyes with black pupils and a scowling brow, with dark tear lines) as peacefully CLOSED, sleeping eyes. Draw each closed eye as a thick, dark, downward-curved eyelid arc (like a sleeping cartoon character), with the same heavy black outline as the rest of the artwork; fill the eyelid with the surrounding fur/feather color; no pupils, no iris, no eyelashes, no sparkles. Relax the brow: keep the same brow marks and colors but slightly lowered and softened, with no angry slant. Both eyes are visible: close both, symmetrical. Do not touch the ears, the orange fur, the whiskers, the nose or the pole. Do not add any "Zz" symbol or other decoration (the game draws it). Same flat cartoon style as the reference. Output: PNG with alpha, 469×320 px.
```

**27. `art-src/puma-30.webp` → `art-src/sleep/puma-30.png`**

```
Edit the attached illustration of a carved totem-pole head (Puma, three-quarter view turned slightly away from the front). Keep EVERYTHING exactly identical: same canvas size (469×320 px), same pose and head position, same silhouette, same colors, same black outline weight, same fur/feather texture, same wooden pole, fully TRANSPARENT background (no shadow, no ground, no text). Change ONLY the eyes: redraw the puma's eyes (green-yellow eyes with black pupils and a scowling brow, with dark tear lines) as peacefully CLOSED, sleeping eyes. Draw each closed eye as a thick, dark, downward-curved eyelid arc (like a sleeping cartoon character), with the same heavy black outline as the rest of the artwork; fill the eyelid with the surrounding fur/feather color; no pupils, no iris, no eyelashes, no sparkles. Relax the brow: keep the same brow marks and colors but slightly lowered and softened, with no angry slant. Both eyes are visible, the farther one slightly foreshortened: close both and keep the perspective. Do not touch the ears, the orange fur, the whiskers, the nose or the pole. Do not add any "Zz" symbol or other decoration (the game draws it). Same flat cartoon style as the reference. Output: PNG with alpha, 469×320 px.
```

**28. `art-src/puma-60.webp` → `art-src/sleep/puma-60.png`**

```
Edit the attached illustration of a carved totem-pole head (Puma, strong three-quarter view, almost in profile). Keep EVERYTHING exactly identical: same canvas size (469×320 px), same pose and head position, same silhouette, same colors, same black outline weight, same fur/feather texture, same wooden pole, fully TRANSPARENT background (no shadow, no ground, no text). Change ONLY the eyes: redraw the puma's eyes (green-yellow eyes with black pupils and a scowling brow, with dark tear lines) as peacefully CLOSED, sleeping eyes. Draw each closed eye as a thick, dark, downward-curved eyelid arc (like a sleeping cartoon character), with the same heavy black outline as the rest of the artwork; fill the eyelid with the surrounding fur/feather color; no pupils, no iris, no eyelashes, no sparkles. Relax the brow: keep the same brow marks and colors but slightly lowered and softened, with no angry slant. The near eye is fully visible and the far eye may be partly hidden: close every eye that is visible in the reference (even the partly hidden one) and do not invent an eye that is hidden in the reference. Do not touch the ears, the orange fur, the whiskers, the nose or the pole. Do not add any "Zz" symbol or other decoration (the game draws it). Same flat cartoon style as the reference. Output: PNG with alpha, 469×320 px.
```

**29. `art-src/puma-300.webp` → `art-src/sleep/puma-300.png`**

```
Edit the attached illustration of a carved totem-pole head (Puma, strong three-quarter view, almost in profile, turned the opposite way from the 60° view). Keep EVERYTHING exactly identical: same canvas size (469×320 px), same pose and head position, same silhouette, same colors, same black outline weight, same fur/feather texture, same wooden pole, fully TRANSPARENT background (no shadow, no ground, no text). Change ONLY the eyes: redraw the puma's eyes (green-yellow eyes with black pupils and a scowling brow, with dark tear lines) as peacefully CLOSED, sleeping eyes. Draw each closed eye as a thick, dark, downward-curved eyelid arc (like a sleeping cartoon character), with the same heavy black outline as the rest of the artwork; fill the eyelid with the surrounding fur/feather color; no pupils, no iris, no eyelashes, no sparkles. Relax the brow: keep the same brow marks and colors but slightly lowered and softened, with no angry slant. The near eye is fully visible and the far eye may be partly hidden: close every eye that is visible in the reference (even the partly hidden one) and do not invent an eye that is hidden in the reference. Do not touch the ears, the orange fur, the whiskers, the nose or the pole. Do not add any "Zz" symbol or other decoration (the game draws it). Same flat cartoon style as the reference. Output: PNG with alpha, 469×320 px.
```

**30. `art-src/puma-330.webp` → `art-src/sleep/puma-330.png`**

```
Edit the attached illustration of a carved totem-pole head (Puma, three-quarter view turned slightly away from the front, the opposite way from the 30° view). Keep EVERYTHING exactly identical: same canvas size (469×320 px), same pose and head position, same silhouette, same colors, same black outline weight, same fur/feather texture, same wooden pole, fully TRANSPARENT background (no shadow, no ground, no text). Change ONLY the eyes: redraw the puma's eyes (green-yellow eyes with black pupils and a scowling brow, with dark tear lines) as peacefully CLOSED, sleeping eyes. Draw each closed eye as a thick, dark, downward-curved eyelid arc (like a sleeping cartoon character), with the same heavy black outline as the rest of the artwork; fill the eyelid with the surrounding fur/feather color; no pupils, no iris, no eyelashes, no sparkles. Relax the brow: keep the same brow marks and colors but slightly lowered and softened, with no angry slant. Both eyes are visible, the farther one slightly foreshortened: close both and keep the perspective. Do not touch the ears, the orange fur, the whiskers, the nose or the pole. Do not add any "Zz" symbol or other decoration (the game draws it). Same flat cartoon style as the reference. Output: PNG with alpha, 469×320 px.
```
