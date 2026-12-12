// Restricted play esatto (Jaffe et al. 2012) a 4 teste, Scintilla. Si campionano posizioni realistiche (partite d'istinto) e per
// ciascuna si calcola il valore esatto: senza restrizioni, con chi muove privato di una meccanica, con l'avversario privato della stessa.
// Inoltre, nelle posizioni vinte, quali tipi di mossa vincono e quando un tipo è l'unico che vince (meccanica indispensabile).
// Uso: restricted <n> <target> <bits> <campioni> <seme>
#include "agents.hpp"
#include <map>
#include <set>
using namespace mk;

int main(int argc, char** argv) {
  int n = atoi(argv[1]), target = atoi(argv[2]), bits = atoi(argv[3]), K = atoi(argv[4]);
  uint64_t seed = strtoull(argv[5], 0, 10);
  Rules R; R.target = target;
  // campione: posizioni con il giocatore 0 al tratto, prese a caso lungo partite tra agenti tattici/casuali
  Rng r(seed);
  std::vector<St> pos; std::set<uint64_t> seen;
  TacticalAgent tact; RandomAgent rnda;
  while ((int)pos.size() < K) {
    St s = start(n, (int)(r() & 1), R);
    int stopAt = 2 + rnd(r, 30);
    for (int ply = 0; !s.over && s.lap == 1; ply++) {
      if (ply >= stopAt && s.cur == 0) {
        if (seen.insert(key(s)).second) pos.push_back(s);
        break;
      }
      Agent* a = unif(r) < 0.5 ? (Agent*)&tact : (Agent*)&rnda;
      s = apply(s, a->choose(s, R, r), R);
    }
  }
  int nOpen = 0; for (auto& s : pos) nOpen += s.opening;
  fprintf(stderr, "campione: %zu posizioni (%d in apertura)\n", pos.size(), nOpen);
  // valore senza restrizioni e mosse vincenti per tipo
  std::vector<int> base(pos.size());
  {
    Solver S(R, bits);
    long won = 0, crit = 0; std::map<std::string, long> wk, ess, onlyWin;
    long legalSum = 0, winSum = 0;
    for (size_t i = 0; i < pos.size(); i++) {
      const St& s = pos[i];
      base[i] = S.win(s);
      if (!base[i] || s.opening) continue;
      won++;
      Mv b[160]; int nm = moves(s, R, b);
      int kinds[5] = {0, 0, 0, 0, 0}, nw = 0;
      for (int j = 0; j < nm; j++) if (S.moveWins(s, b[j])) { kinds[b[j].k]++; nw++; }
      legalSum += nm; winSum += nw;
      if (nw < nm) crit++;
      const char* nm5[5] = {"rotazione", "sonno", "rabbia", "volo", "balzo"};
      int types = 0; int last = -1;
      for (int t = 0; t < 5; t++) if (kinds[t]) { wk[nm5[t]]++; types++; last = t; }
      if (types == 1) ess[nm5[last]]++;
      if (nw == 1) onlyWin["una sola mossa vincente"]++;
    }
    printf("SEZIONE,posizioni vinte dopo l'apertura,%ld\n", won);
    printf("SEZIONE,mosse legali medie / vincenti medie,%.2f,%.2f\n", (double)legalSum / won, (double)winSum / won);
    printf("SEZIONE,posizioni vinte in cui esistono mosse perdenti,%ld,%.4f\n", crit, (double)crit / won);
    for (auto& [k, v] : wk) printf("VINCE_CON,%s,%ld,%.4f\n", k.c_str(), v, (double)v / won);
    for (auto& [k, v] : ess) printf("SOLO_CON,%s,%ld,%.4f\n", k.c_str(), v, (double)v / won);
    for (auto& [k, v] : onlyWin) printf("UNICA,%s,%ld,%.4f\n", k.c_str(), v, (double)v / won);
    long w0 = 0; for (int v : base) w0 += v;
    printf("BASE,%zu,%ld,%.4f\n", pos.size(), w0, (double)w0 / pos.size());
    fprintf(stderr, "base: nodi %ld\n", S.nodes);
  }
  struct X { const char* name; uint32_t d; };
  X xs[] = {{"senza Sonno", D_SLEEP}, {"senza Rabbia", D_RAGE}, {"senza Magie", D_SLEEP | D_RAGE}, {"senza Volo", D_VOLO}, {"senza Balzo", D_BALZO},
            {"senza Volo e Balzo", D_VOLO | D_BALZO}, {"rotazioni solo fino all'allineamento", D_ROT_PARTIAL}, {"apertura: niente seconda rotazione della stessa testa", D_OPEN_REPEAT},
            {"apertura: un solo scatto", D_OPEN_ONESTEP}};
  printf("RESTR,restrizione,chi,posizioni,vinte_senza,vinte_con,perse_per_la_restrizione,vinte_grazie\n");
  for (auto& x : xs) {
    for (int who = 0; who < 2; who++) {  // 0 = la restrizione è di chi muove; 1 = dell'avversario
      Rules RR = R; RR.deny[who] = x.d;
      Solver S(RR, bits);
      long wv = 0, flipLoss = 0, flipWin = 0, w0 = 0;
      for (size_t i = 0; i < pos.size(); i++) {
        int v = S.win(pos[i]);
        wv += v; w0 += base[i];
        if (base[i] && !v) flipLoss++;
        if (!base[i] && v) flipWin++;
      }
      printf("RESTR,%s,%s,%zu,%ld,%ld,%ld,%ld\n", x.name, who == 0 ? "chi muove" : "avversario", pos.size(), w0, wv, flipLoss, flipWin);
      fflush(stdout);
      fprintf(stderr, "%s/%d nodi %ld\n", x.name, who, S.nodes);
    }
  }
}
