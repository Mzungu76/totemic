/**
 * Generato da `scripts/solver/makeFireTables.py`: non modificare a mano. Totem che chiudono l'apertura nelle partite senza Magie (con Volo e
 * Balzo), calcolati col motore esatto della valutazione del 11-12/12/2026
 * (`game-analysis/valutazione-2026-12-11/technical/engine/chiusure_dump.cpp`). Per ogni altezza 5^n bit, codice c = somma (o[i]-1)*5^i
 * (i = 0 la testa più bassa): 1 = chi muove dopo la chiusura vince la Luna con gioco perfetto. Il valore non dipende dalla regola
 * d'apertura (dopo la chiusura il gioco è lo stesso).
 */
export const FIRE_CLOSING_TABLES: Record<number, string> = {
  4: 'vf99f/f7+/37/+97/3+/937/+927/2/3f+7/fn9/+7+3+96/f//+vf1/f/f+//f/7//v/3vv/3///9/71/fnb/u/v//+///f3fv+/v/vAQ==',
  5: 'vfv9b7/P++/6+3bv//7t9/39/+v+/7999/e/3fu/+/73///69+//X73/7f//7/////X+///2//7///+1///+/3e9v/3v2////9/92/+z/+3+7f//////f9/v/mf//v//+b93v//t93+vfv//bu/f///v/f+7/e9v/W//v/9+v////7vf//vm//v///z3/n+38//97/+/+/r/bn//77+f/+/33//f9//7/////r37/9///39v/7+///X////u90/////79+79/e3f7///7///f///z7/+fr/75e/3//f/2/1+///v/e/u9/t3/////r7/b/9/v//+3+v///2////v1/v///7vf7//99/+/3t///5f///v//5/9n9vP/9/t/vd9//+/v/e/3+/7ve/+77///////73///3Z9/9+/+9//v/7/3f/f3v/+//d9////v3//+////33/f28/3f/X7/t//9/+//+///3//+///3//3f/3v/7fv9/r/////379r///v/69//Hg==',
};
