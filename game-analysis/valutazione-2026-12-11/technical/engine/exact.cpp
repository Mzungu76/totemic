// Analisi esatte con il solutore. Uso: exact <n> <variante> <bits>
// Varianti: ufficiale, senzabalzo, senzavolo (né Volo né Balzo), base (niente Magie, Volo, Balzo), solosonno, solorabbia,
// magie0..magie3 (Magie per la partita, con Volo e Balzo), norisveglio, nobloccorabbia, vincitoreinizia, rispostamagia.
// Stampa in CSV: valore delle partenze (Scintilla, Tre Lune), tabella dei contesti di Luna, prime mosse vincenti, chiusura dell'apertura.
#include "solver.hpp"
#include <chrono>
#include <map>
#include <string>
#include <cstring>
using namespace mk;

static bool cut(std::string& v, const char* suf) {
  size_t k = strlen(suf);
  if (v.size() > k && v.compare(v.size() - k, k, suf) == 0) { v.resize(v.size() - k); return true; }
  return false;
}
static int gN = 5;
static Rules variant(std::string v) {
  Rules R;
  // suffissi 12/12 (variante «una Magia»): _no2 niente Magia con <=2 collegamenti aperti; _fl apertura dal Fuoco con
  // limite dei collegamenti (1, 2 a 6 teste); _norefill nessun reintegro allo spareggio
  bool no2 = cut(v, "_no2"), fl = cut(v, "_fl"), nr = cut(v, "_norefill");
  if (no2) R.noMagic2 = true;
  if (fl) { R.deny[0] |= D_OPEN_REPEAT | D_OPEN_MAXLINK; R.deny[1] |= D_OPEN_REPEAT | D_OPEN_MAXLINK; R.maxLink = gN >= 6 ? 2 : 1; }
  if (nr) R.refill = 0;
  if (getenv("SCIOLTO") && atoi(getenv("SCIOLTO"))) R.shiftAligned = true;  // Volo e Balzo anche da allineati
  // suffisso _chiude (12/12): chi chiude l'apertura muove ancora
  // suffisso _distinte (12/12): solo teste al Fuoco, ognuna in una posizione diversa; a 6 teste una resta al Fuoco
  if (v.size() > 9 && v.compare(v.size() - 9, 9, "_distinte") == 0) { R.deny[0] |= D_OPEN_REPEAT | D_OPEN_DISTINCT; R.deny[1] |= D_OPEN_REPEAT | D_OPEN_DISTINCT; v.resize(v.size() - 9); }
  // suffisso _noall (12/12): in apertura vietato allineare una testa a una vicina già girata
  if (v.size() > 6 && v.compare(v.size() - 6, 6, "_noall") == 0) { R.deny[0] |= D_OPEN_NOALIGN; R.deny[1] |= D_OPEN_NOALIGN; v.resize(v.size() - 6); }
  // suffisso _fuoco (12/12): in apertura si deve girare una testa ancora davanti al Fuoco (per entrambi)
  if (v.size() > 6 && v.compare(v.size() - 6, 6, "_fuoco") == 0) { R.deny[0] |= D_OPEN_REPEAT; R.deny[1] |= D_OPEN_REPEAT; v.resize(v.size() - 6); }
  if (v.size() > 7 && v.compare(v.size() - 7, 7, "_chiude") == 0) { R.closerStarts = true; v.resize(v.size() - 7); }
  if (v == "senzabalzo") R.balzo = false;
  else if (v == "senzavolo") { R.balzo = false; R.volo = false; }
  else if (v == "solovolo") { R.balzo = false; R.tokens = 0; }
  else if (v == "solobalzo") { R.volo = false; R.tokens = 0; }
  else if (v == "base") { R.balzo = false; R.volo = false; R.tokens = 0; }
  else if (v == "solomagie") { R.balzo = false; R.volo = false; }
  else if (v == "solosonno") R.rage = false;
  else if (v == "solorabbia") R.sleep = false;
  else if (v.rfind("magie", 0) == 0) R.tokens = atoi(v.c_str() + 5);
  else if (v == "norisveglio") R.wakeWin = false;
  else if (v == "nobloccorabbia") R.stuckLoss = false;
  else if (v == "vincitoreinizia") R.winnerStarts = true;
  else if (v == "rispostamagia") R.magicReply = true;
  else if (v != "ufficiale") { fprintf(stderr, "variante sconosciuta %s\n", v.c_str()); exit(1); }
  return R;
}

int main(int argc, char** argv) {
  int n = atoi(argv[1]);
  gN = n;
  std::string v = argv[2];
  int bits = argc > 3 ? atoi(argv[3]) : 28;
  auto t0 = std::chrono::steady_clock::now();
  auto el = [&] { return std::chrono::duration<double>(std::chrono::steady_clock::now() - t0).count(); };
  for (int target = 1; target <= 2; target++) {
    Rules R = variant(v);
    R.target = target;
    Solver S(R, bits);
    St s0 = start(n, 0, R);
    bool w = S.win(s0);
    // prime mosse vincenti
    Mv buf[160];
    int nm = moves(s0, R, buf), nw = 0;
    std::string wl;
    for (int i = 0; i < nm; i++) if (S.moveWins(s0, buf[i])) { nw++; wl += mvStr(buf[i]) + " "; }
    printf("ROOT,%d,%s,%s,%d,%s,%d,%d,%s,%ld,%.1f\n", n, v.c_str(), target == 1 ? "Scintilla" : "TreLune", R.tokens, w ? "inizia" : "secondo", nw, nm, wl.c_str(), S.nodes, el());
    fflush(stdout);
    // contesti di Luna: punti, gettoni di ciascuno, chi inizia la Luna -> chi la vince (la partita)
    int maxT = R.tokens;
    for (int p0 = 0; p0 < target; p0++)
      for (int p1 = 0; p1 < target; p1++)
        for (int a = 0; a <= maxT; a++)
          for (int b = 0; b <= maxT; b++) {
            St s = start(n, 0, R);
            s.pts[0] = (int8_t)p0; s.pts[1] = (int8_t)p1; s.tok[0] = (int8_t)a; s.tok[1] = (int8_t)b;
            bool ww = S.win(s);
            printf("CTX,%d,%s,%s,%d,%d,%d,%d,%s\n", n, v.c_str(), target == 1 ? "Scintilla" : "TreLune", p0, p1, a, b, ww ? "inizia" : "secondo");
          }
    fflush(stdout);
    // chiusura dell'apertura (Scintilla, gettoni pieni): tutti i totem con ogni testa già girata; chi muove dopo la chiusura vince?
    if (target == 1) {
      int tot = 0, mv = 0;
      int lim = 1;
      for (int i = 0; i < n; i++) lim *= 5;
      for (int c = 0; c < lim; c++) {
        St s = start(n, 0, R);
        int x = c;
        for (int i = 0; i < n; i++) { s.o[i] = (int8_t)(1 + x % 5); x /= 5; }
        s.opening = false;
        Mv b2[160];
        if (moves(s, R, b2) == 0) continue;
        tot++;
        if (S.win(s)) mv++;
      }
      printf("CLOSE,%d,%s,%d,%d,%.4f\n", n, v.c_str(), mv, tot, (double)mv / tot);
    }
    fprintf(stderr, "[%s n=%d target=%d] nodi %ld tabella %zu %.1fs\n", v.c_str(), n, target, S.nodes, S.T.used, el());
  }
}
