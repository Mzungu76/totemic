// Tabelle di chiusura per l'app (12/12/2026): partite senza Magie, con Volo e Balzo. Per ogni totem a fine apertura (ogni testa girata
// di 1..5 scatti, codice c = somma (o[i]-1)*5^i, i = 0 la testa più bassa) un bit: chi muove dopo la chiusura vince la Luna con gioco perfetto.
// Uso: chiusure_dump <n> <bits> <file.bin>
#include "solver.hpp"
#include <vector>
using namespace mk;
int main(int argc, char** argv) {
  int n = atoi(argv[1]), bits = atoi(argv[2]);
  Rules R; R.target = 1; R.tokens = 0;
  if (getenv("SCIOLTO") && atoi(getenv("SCIOLTO"))) R.shiftAligned = true;  // variante libera: Volo e Balzo anche da allineati
  Solver S(R, bits);
  int lim = 1; for (int i = 0; i < n; i++) lim *= 5;
  std::vector<uint8_t> out((lim + 7) / 8, 0);
  int wins = 0;
  for (int c = 0; c < lim; c++) {
    St s = start(n, 0, R);
    int x = c; for (int i = 0; i < n; i++) { s.o[i] = (int8_t)(1 + x % 5); x /= 5; }
    s.opening = false;
    if (S.win(s)) { out[c >> 3] |= (uint8_t)(1 << (c & 7)); wins++; }
  }
  FILE* f = fopen(argv[3], "wb"); fwrite(out.data(), 1, out.size(), f); fclose(f);
  fprintf(stderr, "n=%d totem %d vinti da chi muove %d (%.4f) nodi %ld\n", n, lim, wins, (double)wins / lim, S.nodes);
}
