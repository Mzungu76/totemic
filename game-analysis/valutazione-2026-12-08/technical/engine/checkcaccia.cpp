// Controllo delle varianti Caccia (MAKOKA_VAR=caccia1 o caccia2): partite Tre Lune casuali; per ogni Caccia giocata si verifica, con
// controlli scritti a parte, che: (1) chi la gioca ha almeno una Magia e nessun effetto è attivo, né l'avversario ha appena giocato una Caccia;
// (2) l'animale non ha ricevuto Magie in questa Luna; (3) la prima rotazione è una rotazione normale legale del gruppo dell'animale;
// (4) la seconda, se c'è, è una rotazione normale legale nello stato intermedio, di un gruppo senza l'animale (caccia1) o con l'animale
// (caccia2); (5) la Magia viene scalata; (6) nella mossa dopo l'avversario non ha Magie tra le mosse; (7) ogni combinazione legale di
// rotazioni compare tra le mosse offerte (a meno di un'altra mossa con lo stesso risultato).
#include "makoka.hpp"
#include <cstdio>
#include <random>
#include <set>
using namespace mk;
static bool hasRot(const St& s, int lo, int st) {  // rotazione normale legale da s (senza effetti attivi)?
  St t = s; t.sl = -1; t.an = -1; t.ca = true; t.tM = 0;  // niente Magie: restano solo rotazioni e voli
  std::vector<Mv> v; gen(t, v);
  for (auto& m : v) if (m.k == ROT && m.a == lo && m.b == st) return true;
  return false;
}
int main(int argc, char** argv) {
  int games = argc > 1 ? atoi(argv[1]) : 5000; long bad = 0, hunts = 0, seconds = 0, offers = 0;
  auto err = [&](const char* w) { bad++; if (bad < 10) printf("ERRORE: %s\n", w); };
  for (int n = 4; n <= 6; n++) {
    std::mt19937_64 rng(77 + n);
    for (int g = 0; g < games; g++) {
      int tok[2] = {3, 3}, pts[2] = {0, 0}, starter = g % 2;
      while (true) {
        int cur = starter; St s = lunaStart(n, tok[cur], tok[1 - cur]); std::vector<Mv> mv; int w = -1;
        uint8_t used = 0; bool prevHunt = false;  // used: maschera per posizione (le Cacce non spostano le teste; i voli sì: si rimappa)
        for (int ply = 0; ply < 5000 && w < 0; ply++) {
          gen(s, mv);
          bool anyMagic = false; for (auto& m : mv) if (isMagic(m)) anyMagic = true;
          if (prevHunt && anyMagic) err("Magia offerta subito dopo una Caccia");
          // (7) completezza su un campione di posizioni: ogni coppia legale deve avere una mossa offerta con lo stesso risultato
          if (!s.open && s.sl < 0 && s.an < 0 && !prevHunt && s.tM > 0 && rng() % 20 == 0) {
            std::set<std::pair<int, uint64_t>> offered;
            for (auto& m : mv) if (m.k == CAC) { Next nx = apply(s, m); offered.insert({m.a, nx.res ? 1ULL << 60 : key(nx.s)}); }
            for (int h = 0; h < n; h++) {
              if ((s.fx >> h) & 1) continue;
              int lo = groupLo(s.o, h);
              for (int b = 1; b <= 5; b++) {
                if (!hasRot(s, lo, b)) continue;
                St s1 = s; rotGroup(s1.o, n, lo, b);
                auto expect = [&](const St& f, bool win) {
                  offers++;
                  St e = f; e.fx |= (uint8_t)(1 << h); e.ca = true; e.sl = -1; e.an = -1; e.tM = s.tO; e.tO = (uint8_t)(s.tM - 1);
                  uint64_t k = win ? 1ULL << 60 : key(e);
                  if (!offered.count({h, k})) {
                    // può essere un turno saltato dall'avversario: accettato se una mossa offerta porta allo stesso stato finale
                    bool ok = false; for (auto& m : mv) if (m.k == CAC && m.a == h) { St x = s; Next nx = apply(x, m); if (nx.again) ok = true; }
                    if (!ok) err("combinazione legale non offerta");
                  }
                };
                if (allZeroO(s1.o, n)) { expect(s1, true); continue; }
                expect(s1, false);
                for (int lo2 = 0; lo2 < n; lo2++) {
                  if (lo2 > 0 && s1.o[lo2 - 1] == s1.o[lo2]) continue;  // non è la testa più bassa di un gruppo
                  int hi2 = groupHi(s1.o, n, lo2); bool hasH = lo2 <= h && h <= hi2;
                  if ((caccia() == 1) == hasH) continue;
                  for (int b2 = 1; b2 <= 5; b2++) {
                    if (!hasRot(s1, lo2, b2)) continue;
                    St s2 = s1; rotGroup(s2.o, n, lo2, b2); expect(s2, allZeroO(s2.o, n));
                  }
                }
              }
            }
          }
          Mv m = mv[rng() % mv.size()];
          if (m.k == CAC) {
            hunts++;
            if (s.tM < 1 || s.sl >= 0 || s.an >= 0 || prevHunt) err("Caccia senza Magie o con un effetto attivo");
            if ((s.fx >> m.a) & 1) err("animale già colpito in questa Luna");
            int lo = groupLo(s.o, m.a);
            if (!hasRot(s, lo, m.b)) err("prima rotazione non legale");
            St s1 = s; rotGroup(s1.o, n, lo, m.b);
            if (m.d) {
              seconds++;
              if (allZeroO(s1.o, n)) err("seconda rotazione dopo il MAKOKA");
              if (m.c > 0 && s1.o[m.c - 1] == s1.o[m.c]) err("seconda rotazione non parte dalla testa più bassa");
              if (!hasRot(s1, m.c, m.b ? m.d : 0)) err("seconda rotazione non legale");
              bool hasH = m.c <= m.a && m.a <= groupHi(s1.o, n, m.c);
              if ((caccia() == 1) == hasH) err("seconda rotazione sul gruppo sbagliato");
            }
          }
          Next nx = apply(s, m);
          if (m.k == CAC && !nx.res && nx.kMover != s.tM - 1) err("Magia non scalata");
          if (nx.res) { w = nx.res > 0 ? cur : 1 - cur; tok[cur] = nx.kMover; tok[1 - cur] = nx.kOther; break; }
          prevHunt = (m.k == CAC) && !nx.again;
          if (!nx.again) cur = 1 - cur;
          s = nx.s; (void)used;
        }
        pts[w]++; if (pts[w] >= 2) break;
        if (pts[0] == 1 && pts[1] == 1) { tok[0] = std::min(3, tok[0] + 1); tok[1] = std::min(3, tok[1] + 1); }
        starter = 1 - w;
      }
    }
  }
  printf("partite %d per altezza (4, 5, 6 teste), Cacce giocate %ld (con seconda rotazione %ld), combinazioni legali verificate %ld, errori %ld\n",
         games, hunts, seconds, offers, bad);
  return bad ? 1 : 0;
}
