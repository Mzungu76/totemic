// 12/12: variante «sciolta» (Volo e Balzo anche da animale allineato) a confronto con le regole attuali, dopo l'apertura dal Fuoco
// senza collegamenti. Scintilla (una Luna), nessuna Magia. Uso: sciolto <n> <bits> <sciolto 0|1>
// Misure: posizioni raggiungibili dopo l'apertura, scelte per turno, quota di spostamenti; nelle posizioni vinte, per collegamenti
// aperti: mosse vincenti e quanto spesso vincono solo Volo/Balzo; partite con errori (eps): durata e quanto vince chi è in vantaggio
// alla chiusura.
#include "solver.hpp"
#include <array>
#include <map>
#include <random>
#include <unordered_set>
using namespace mk;
int N;
int openLinks(const St& s) { int c = s.o[0] != 0; for (int j = 0; j + 1 < N; j++) c += s.o[j] != s.o[j + 1]; return c; }
int main(int argc, char** argv) {
  N = atoi(argv[1]); Rules R; R.target = 1; R.tokens = 0; R.maxLink = 0;
  R.deny[0] = R.deny[1] = D_OPEN_REPEAT | D_OPEN_MAXLINK; R.shiftAligned = atoi(argv[3]);
  Solver S(R, atoi(argv[2]));
  std::vector<St> closes;
  int lim = 1; for (int i = 0; i < N; i++) lim *= 5;
  for (int c = 0; c < lim; c++) {
    St s = start(N, 0, R); s.opening = false; int x = c;
    for (int i = 0; i < N; i++) { s.o[i] = (int8_t)(1 + x % 5); x /= 5; }
    int cl = 0; for (int j = 0; j + 1 < N; j++) cl += s.o[j] == s.o[j + 1];
    if (cl) continue;
    closes.push_back(s);
  }
  // visita di tutte le posizioni raggiungibili dopo la chiusura
  std::unordered_set<uint64_t> seen; std::vector<St> st(closes.begin(), closes.end());
  long states = 0, movesTot = 0, shiftTot = 0;
  std::map<int, std::array<long, 4>> byK;  // posizioni vinte, mosse vincenti, solo spostamenti vincono, almeno uno spostamento vince
  while (!st.empty()) {
    St s = st.back(); st.pop_back();
    uint64_t k = key(s); if (!seen.insert(k).second) continue;
    states++;
    Mv b[160]; int nm = moves(s, R, b); movesTot += nm;
    int wins = 0, winShift = 0;
    for (int i = 0; i < nm; i++) {
      shiftTot += b[i].k != ROT;
      St t = apply(s, b[i], R);
      if (!t.over) st.push_back(t);
      if (S.moveWins(s, b[i])) { wins++; winShift += b[i].k != ROT; }
    }
    if (wins) { auto& a = byK[openLinks(s)]; a[0]++; a[1] += wins; a[2] += winShift == wins; a[3] += winShift > 0; }
  }
  printf("n%d sciolto=%d posizioni %ld, scelte medie %.2f, spostamenti %.1f%%\n", N, R.shiftAligned, states, (double)movesTot / states, 100.0 * shiftTot / movesTot);
  printf("aperti,posizioni_vinte,mosse_vincenti_medie,vincono_solo_spostamenti,vince_anche_uno_spostamento\n");
  for (auto& [kk, a] : byK) printf("%d,%ld,%.2f,%.3f,%.3f\n", kk, a[0], (double)a[1] / a[0], (double)a[2] / a[0], (double)a[3] / a[0]);
  // partite con errori dalla chiusura (a caso tra tutti i totem), 4000 per livello
  std::mt19937 rng(7);
  printf("errore,durata_media_mezze_mosse,vince_chi_era_in_vantaggio,spostamenti_per_partita\n");
  for (double eps : {0.0, 0.05, 0.1, 0.2, 1.0}) {
    long len = 0, adv = 0, sh = 0; int G = 4000;
    for (int g = 0; g < G; g++) {
      St s = closes[rng() % closes.size()];
      int favored = S.win(s) ? s.cur : 1 - s.cur;
      while (!s.over) {
        Mv b[160]; int nm = moves(s, R, b); int pickI = -1;
        if (std::uniform_real_distribution<>(0, 1)(rng) >= eps) {
          std::vector<int> w; for (int i = 0; i < nm; i++) if (S.moveWins(s, b[i])) w.push_back(i);
          if (!w.empty()) pickI = w[rng() % w.size()];
        }
        if (pickI < 0) pickI = rng() % nm;
        sh += b[pickI].k != ROT; s = apply(s, b[pickI], R); len++;
      }
      adv += s.winner == favored;
    }
    printf("%.2f,%.1f,%.3f,%.2f\n", eps, (double)len / G, (double)adv / G, (double)sh / G);
  }
}
