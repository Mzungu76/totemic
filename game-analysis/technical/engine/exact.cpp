// Analisi esatte con il solutore.
//   ./exact enum n target            enumerazione completa degli stati raggiungibili (gioco risolto in senso forte) e struttura delle decisioni
//   ./exact rules n target T refill sleep rage winnerStarts   valore della partita con regole alternative (ablazione)
//   ./exact restr n target mask       restricted play esatto: valore con il giocatore ristretto che inizia / che risponde,
//                                     e quota di posizioni dopo l'apertura ancora vinte dal giocatore ristretto
//   ./exact first n target            valore di ogni prima mossa della partita e della mossa che chiude l'apertura
//   ./exact lap n T [wakeWin rageStuckLoses]   tabella della Luna singola (Scintilla) con fino a T Magie a testa
//   (rules accetta anche: tokens2 wakeWin rageStuckLoses come argomenti 9-11)
#include <chrono>
#include <cstdio>
#include <cstdlib>
#include <map>
#include <vector>

#include "solver.hpp"
using namespace mk;

static double now() {
  static auto t0 = std::chrono::steady_clock::now();
  return std::chrono::duration<double>(std::chrono::steady_clock::now() - t0).count();
}

// ───────────── enumerazione ─────────────
struct Enum {
  Solver& S;
  std::vector<uint64_t> seen;
  uint64_t total = 0, opening = 0, normal = 0, fxActive = 0, won = 0;
  std::map<int, uint64_t> branch, branchOpen, branchNormal, winMoves;  // istogrammi
  uint64_t wonOnly1 = 0, wonCount = 0, lostCount = 0, rotOnlyWin = 0, fxNeededWin = 0, fxPossibleWon = 0;
  double sumFracWin = 0;
  uint64_t sumMoves = 0;
  explicit Enum(Solver& s) : S(s), seen((s.size + 63) / 64, 0) {}
  bool mark(uint64_t k) {
    if (seen[k >> 6] >> (k & 63) & 1) return false;
    seen[k >> 6] |= 1ULL << (k & 63);
    return true;
  }
  void visit(const State& s) {
    std::vector<State> stack{s};
    while (!stack.empty()) {
      State x = stack.back();
      stack.pop_back();
      if (x.over) continue;
      if (!mark(S.key(x))) continue;
      total++;
      Move ms[MAXMOVES];
      int k = legal(S.R, x, ms);
      sumMoves += k;
      branch[k]++;
      if (x.opening) opening++, branchOpen[k]++;
      else normal++, branchNormal[k]++;
      if (x.sleeper >= 0 || x.angry >= 0) fxActive++;
      int w = 0, wRot = 0, wFx = 0;
      bool hasFx = false;
      for (int i = 0; i < k; i++) {
        State t = apply(S.R, x, ms[i]);
        bool mw = S.moverWins(x, t);
        w += mw;
        if (ms[i].steps <= 0) hasFx = true, wFx += mw;
        else wRot += mw;
        stack.push_back(t);
      }
      if (w) {
        wonCount++;
        winMoves[w]++;
        if (w == 1) wonOnly1++;
        sumFracWin += (double)w / k;
        if (hasFx) fxPossibleWon++;
        if (wRot == 0 && wFx > 0) fxNeededWin++;
      } else lostCount++;
    }
  }
};

static void printHist(const char* name, const std::map<int, uint64_t>& h) {
  printf("%s", name);
  for (auto& [k, v] : h) printf(" %d:%llu", k, (unsigned long long)v);
  printf("\n");
}

int main(int argc, char** argv) {
  std::string mode = argv[1];
  int n = atoi(argv[2]);
  Rules R;
  if (mode == "enum") {
    R.target = atoi(argv[3]);
    Solver S(R, n);
    Enum E(S);
    E.visit(initial(R, n, 0));
    printf("ENUM n=%d target=%d stati_raggiungibili(canonici per scambio dei giocatori)=%llu apertura=%llu dopo_apertura=%llu con_magia_attiva=%llu tempo=%.1fs\n",
           n, R.target, (unsigned long long)E.total, (unsigned long long)E.opening, (unsigned long long)E.normal, (unsigned long long)E.fxActive, now());
    printf("vinte_da_chi_muove=%llu perse=%llu quota_vinte=%.4f mosse_medie=%.2f\n", (unsigned long long)E.wonCount, (unsigned long long)E.lostCount,
           (double)E.wonCount / E.total, (double)E.sumMoves / E.total);
    printf("posizioni_vinte_con_una_sola_mossa_vincente=%llu (%.4f) quota_media_mosse_vincenti_nelle_vinte=%.4f\n", (unsigned long long)E.wonOnly1,
           (double)E.wonOnly1 / E.wonCount, E.sumFracWin / E.wonCount);
    printf("vinte_dove_si_puo_usare_una_magia=%llu vinte_solo_con_una_magia=%llu (%.4f delle prime)\n", (unsigned long long)E.fxPossibleWon,
           (unsigned long long)E.fxNeededWin, (double)E.fxNeededWin / std::max<uint64_t>(1, E.fxPossibleWon));
    printHist("HIST_branch", E.branch);
    printHist("HIST_branch_opening", E.branchOpen);
    printHist("HIST_branch_after", E.branchNormal);
    printHist("HIST_winning_moves", E.winMoves);
    // spazio teorico
    uint64_t p6 = 1, p5 = 1;
    for (int i = 0; i < n; i++) p6 *= 6, p5 *= 5;
    printf("teorico: configurazioni del totem 6^n=%llu ; chiavi dello spazio (con Magie, punteggio, apertura)=%llu\n", (unsigned long long)p6,
           (unsigned long long)S.size);
    return 0;
  }
  if (mode == "rules") {
    R.target = atoi(argv[3]);
    R.tokens = atoi(argv[4]);
    R.refill = atoi(argv[5]);
    R.sleep = atoi(argv[6]);
    R.rage = atoi(argv[7]);
    R.winnerStarts = atoi(argv[8]);
    if (argc > 9) R.tokens2 = atoi(argv[9]);
    if (argc > 10) R.wakeWin = atoi(argv[10]);
    if (argc > 11) R.rageStuckLoses = atoi(argv[11]);
    Solver S(R, n);
    bool w = S.win(initial(R, n, 0));
    printf("RULES n=%d target=%d T=%d T2=%d refill=%d sleep=%d rage=%d winnerStarts=%d wakeWin=%d rageStuckLoses=%d -> vince %s (%.1fs)\n", n, R.target, R.tokens, R.tokens2, R.refill, R.sleep, R.rage,
           R.winnerStarts, R.wakeWin, R.rageStuckLoses, w ? "CHI INIZIA" : "IL SECONDO", now());
    return 0;
  }
  if (mode == "restr") {
    R.target = atoi(argv[3]);
    uint32_t m = strtoul(argv[4], 0, 0);
    Solver S(R, n, m, 0);  // il giocatore 0 è ristretto
    bool a = S.win(initial(R, n, 0));       // il ristretto inizia
    bool b = !S.win(initial(R, n, 1));      // il libero inizia: vince il ristretto?
    // posizioni subito dopo l'apertura (tutte le teste da 1 a 5), punteggio 0-0, Magie k-k, muove il ristretto
    Solver F(R, n);  // riferimento senza restrizioni
    int lim = R.target == 2 ? 3 : 3;
    printf("RESTR n=%d target=%d mask=%u : ristretto_inizia_e_vince=%d ristretto_secondo_e_vince=%d\n", n, R.target, m, a, b);
    for (int k = 0; k <= lim; k++) {
      uint64_t tot = 0, wonFree = 0, wonRestr = 0;
      int code[6];
      uint64_t p5 = 1;
      for (int i = 0; i < n; i++) p5 *= 5;
      for (uint64_t c = 0; c < p5; c++) {
        uint64_t x = c;
        State s = initial(R, n, 0);
        s.opening = false;
        for (int i = 0; i < n; i++) s.o[i] = 1 + x % 5, s.open[i] = s.o[i], x /= 5;
        s.tok[0] = s.tok[1] = k;
        if (!hasMoves(R, s)) continue;
        tot++;
        wonFree += F.win(s);
        wonRestr += S.win(s);
      }
      printf("  Magie %d-%d: posizioni %llu, vinte da chi muove libero %.4f, vinte da chi muove ristretto %.4f, conservate %.4f\n", k, k,
             (unsigned long long)tot, (double)wonFree / tot, (double)wonRestr / tot, wonFree ? (double)wonRestr / wonFree : 0);
    }
    printf("  tempo %.1fs\n", now());
    return 0;
  }
  if (mode == "first") {
    R.target = atoi(argv[3]);
    Solver S(R, n);
    State s = initial(R, n, 0);
    Move ms[MAXMOVES];
    bool val[MAXMOVES];
    int k = S.moveValues(s, ms, val);
    int w = 0;
    printf("PRIME MOSSE n=%d target=%d:", n, R.target);
    for (int i = 0; i < k; i++) printf(" %s%s", moveStr(ms[i]).c_str(), val[i] ? "*" : ""), w += val[i];
    printf("\n  vincenti %d su %d\n", w, k);
    // posizioni di fine apertura: per ogni totem con teste 1..5, chi muove dopo la chiusura (l'avversario di chi chiude) vince?
    for (int kk = 0; kk <= 3; kk++) {
      uint64_t p5 = 1, tot = 0, closerLoses = 0;
      for (int i = 0; i < n; i++) p5 *= 5;
      for (uint64_t c = 0; c < p5; c++) {
        uint64_t x = c;
        State t = initial(R, n, 0);
        t.opening = false;
        for (int i = 0; i < n; i++) t.o[i] = 1 + x % 5, t.open[i] = t.o[i], x /= 5;
        t.tok[0] = t.tok[1] = kk;
        tot++;
        closerLoses += S.win(t);
      }
      printf("  Magie %d-%d: totem di fine apertura %llu, vinti da chi muove dopo la chiusura %.4f\n", kk, kk, (unsigned long long)tot,
             (double)closerLoses / tot);
    }
    return 0;
  }
  if (mode == "lap") {
    R.target = 1;
    R.tokens = atoi(argv[3]);
    if (argc > 4) R.wakeWin = atoi(argv[4]);
    if (argc > 5) R.rageStuckLoses = atoi(argv[5]);
    Solver S(R, n);
    printf("wakeWin=%d rageStuckLoses=%d ", R.wakeWin, R.rageStuckLoses);
    printf("LUNA SINGOLA n=%d: righe Magie di chi inizia, colonne Magie dell'altro (W = vince chi inizia)\n", n);
    for (int a = 0; a <= R.tokens; a++) {
      printf("  %d: ", a);
      for (int b = 0; b <= R.tokens; b++) {
        State s = initial(R, n, 0);
        s.tok[0] = a, s.tok[1] = b;
        printf("%c ", S.win(s) ? 'W' : '.');
      }
      printf("\n");
    }
    return 0;
  }
}
