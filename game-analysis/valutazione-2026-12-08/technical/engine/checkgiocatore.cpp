// Controllo indipendente della variante «una volta per giocatore» (MAKOKA_VAR=terragiocatore).
// Gioca partite Tre Lune con mosse casuali scelte tra quelle che il motore dichiara legali e segue l'identità di ogni animale attraverso
// i Voli, senza usare tM/tO. Verifica: (1) nessun giocatore usa due volte lo stesso animale nella stessa Luna; (2) mai Sonno o Rabbia su un
// uccello; (3) a ogni inizio di Luna entrambi hanno tutti gli animali di terra; (4) se un giocatore non ha ancora usato un animale di terra,
// il motore glielo offre quando Sonno e Rabbia sono possibili (nessun divieto in più). Conta anche gli animali usati da entrambi in una Luna.
#include "makoka.hpp"
#include <cstdio>
#include <random>
#include <set>
using namespace mk;
int main(int argc, char** argv) {
  int games = argc > 1 ? atoi(argv[1]) : 20000;
  long bad = 0, uses = 0, twice = 0, lunas = 0, offerChecks = 0;
  for (int n = 4; n <= 6; n++) {
    std::mt19937_64 rng(1234 + n);
    for (int g = 0; g < games; g++) {
      int tok[2] = {tokFull(n), tokFull(n)}, pts[2] = {0, 0}, starter = g % 2;
      while (true) {
        int cur = starter;
        if (tok[0] != tokFull(n) || tok[1] != tokFull(n)) { bad++; printf("ERRORE: Luna senza tutti gli animali\n"); }
        St s = lunaStart(n, tok[cur], tok[1 - cur]); lunas++;
        int id[6]; bool bird[6];
        for (int i = 0; i < n; i++) { id[i] = i; bird[i] = (s.birds >> i) & 1; }
        std::set<std::pair<int, int>> used;  // (giocatore, animale)
        std::set<int> usedAny;
        std::vector<Mv> mv; int w = -1;
        for (int ply = 0; ply < 5000 && w < 0; ply++) {
          gen(s, mv);
          // (4) offerte: senza effetti attivi e fuori dall'apertura, ogni animale di terra non ancora usato da chi muove dev'essere offerto per il Sonno
          if (!s.open && s.sl < 0 && s.an < 0) {
            for (int i = 0; i < n; i++) if (!bird[id[i]] && !used.count({cur, id[i]})) {
              bool off = false; for (auto& m : mv) if (m.k == SLP && m.a == i) off = true;
              offerChecks++; if (!off) { bad++; printf("ERRORE: animale non offerto\n"); }
            }
          }
          Mv m = mv[rng() % mv.size()];
          if (m.k == SLP || m.k == RAG) {
            int a = id[m.a]; uses++;
            if (bird[a]) { bad++; printf("ERRORE: uccello\n"); }
            if (used.count({cur, a})) { bad++; printf("ERRORE: animale riusato dallo stesso giocatore\n"); }
            used.insert({cur, a}); if (usedAny.count(a)) twice++; usedAny.insert(a);
          }
          if (m.k == FLY) { int ids[6], nid[6]; shiftIds(n, m.a, m.b, ids); for (int k = 0; k < n; k++) nid[k] = id[ids[k]]; memcpy(id, nid, sizeof id); }
          Next nx = apply(s, m);
          if (nx.res) { w = nx.res > 0 ? cur : 1 - cur; tok[cur] = nx.kMover; tok[1 - cur] = nx.kOther; break; }
          if (!nx.again) cur = 1 - cur;
          s = nx.s;
        }
        pts[w]++;
        if (pts[w] >= 2) break;
        starter = 1 - w;
      }
    }
  }
  printf("partite %d per altezza (4, 5, 6 teste), Lune %ld, usi di Sonno e Rabbia %ld, animali usati da entrambi nella stessa Luna %ld, "
         "controlli delle offerte %ld, errori %ld\n", games, lunas, uses, twice, offerChecks, bad);
  return bad ? 1 : 0;
}
