// Controllo delle varianti Orma (MAKOKA_VAR=ormaA, ormaB, ormaC) con regole riscritte qui da capo: partite Tre Lune casuali a 4, 5 e 6
// teste. Per ogni posizione: l'Orma è offerta solo dopo l'apertura, senza effetti attivi e a chi non l'ha ancora usata nella partita.
// Per ogni Orma giocata: prima e seconda rotazione legali (calcolate qui), secondo gruppo diverso dal primo, vincolo della versione
// (A, B stessi scatti; C facce opposte), B mai a totem completo, Orma tolta e Magie intatte, l'avversario può usare una Magia dopo.
// Su un campione di posizioni: l'insieme dei risultati offerti dal motore coincide con quello calcolato qui (nei due sensi).
#include "makoka.hpp"
#include <cstdio>
#include <random>
#include <set>
using namespace mk;
static int N;
static bool legalRot(const uint8_t* o, int lo, int st) {  // rotazione normale del gruppo che parte da lo, di st scatti
  if (st < 1 || st > 5) return false;
  if (lo > 0 && o[lo - 1] == o[lo]) return false;        // lo deve essere la testa più bassa del gruppo
  if (lo == 0 && o[0] == 0) return false;                // gruppo fermo sul Fuoco
  int hi = lo; while (hi + 1 < N && o[hi + 1] == o[lo]) hi++;
  for (int j = 1; j < st; j++) {                         // si ferma al primo allineamento
    int v = (o[lo] + j) % 6;
    if (lo == 0 ? v == 0 : v == o[lo - 1]) return false;
    if (hi < N - 1 && v == o[hi + 1]) return false;
  }
  return true;
}
static void rot(uint8_t* o, int lo, int st) { int hi = lo; while (hi + 1 < N && o[hi + 1] == o[lo]) hi++; for (int j = lo; j <= hi; j++) o[j] = (uint8_t)((o[j] + st) % 6); }
static bool done(const uint8_t* o) { for (int i = 0; i < N; i++) if (o[i]) return false; return true; }
int main(int argc, char** argv) {
  const int V = orma(); if (!V) { printf("serve MAKOKA_VAR=ormaA|ormaB|ormaC\n"); return 2; }
  int games = argc > 1 ? atoi(argv[1]) : 3000; long bad = 0, played = 0, offers = 0, checked = 0, afterMagic = 0;
  auto err = [&](const char* w) { bad++; if (bad < 10) printf("ERRORE: %s\n", w); };
  for (N = 4; N <= 6; N++) {
    std::mt19937_64 rng(91 + N);
    for (int g = 0; g < games; g++) {
      int mag[2] = {3, 3}, hasO[2] = {1, 1}, pts[2] = {0, 0}, starter = g % 2;
      while (true) {
        int cur = starter; St s = lunaStart(N, mag[cur] | (hasO[cur] << 2), mag[1 - cur] | (hasO[1 - cur] << 2)); std::vector<Mv> mv; int w = -1;
        bool prevOrma = false;
        for (int ply = 0; ply < 5000 && w < 0; ply++) {
          gen(s, mv);
          bool offered = false, magicOffered = false; for (auto& m : mv) { if (m.k == ORM) offered = true; if (isMagic(m)) magicOffered = true; }
          bool may = !s.open && s.sl < 0 && s.an < 0 && hasO[cur];
          if (offered && !may) err("Orma offerta quando non è permessa");
          if ((s.tM >> 2) != hasO[cur] || (s.tM & 3) != mag[cur]) err("risorse del giocatore sbagliate");
          if (prevOrma && mag[cur] > 0 && !s.open && s.sl < 0 && s.an < 0 && (s.fx & ((1 << N) - 1)) != (1 << N) - 1) { /* resta un animale senza Magie in questa Luna */ afterMagic++; if (!magicOffered) err("dopo l'Orma l'avversario non può usare Magie"); }
          if (may && rng() % 10 == 0) {  // completezza e correttezza su un campione
            checked++;
            std::set<uint64_t> eng, mine; const uint64_t WIN = 1ULL << 62;
            for (auto& m : mv) if (m.k == ORM) { Next nx = apply(s, m); eng.insert(nx.res ? WIN : key(nx.again ? St() : nx.s) ^ (nx.again ? 7 : 0)); }
            auto add = [&](const uint8_t* o, bool win) {
              offers++;
              if (win) { mine.insert(WIN); return; }
              St e = s; memcpy(e.o, o, 6); e.sl = -1; e.an = -1; e.ca = false; e.tM = s.tO; e.tO = (uint8_t)(s.tM & 3);
              if (!hasMoves(e)) { mine.insert(key(St()) ^ 7); return; }  // turno saltato: confronto solo il fatto
              mine.insert(key(e));
            };
            for (int lo1 = 0; lo1 < N; lo1++) for (int b1 = 1; b1 <= 5; b1++) {
              if (!legalRot(s.o, lo1, b1)) continue;
              uint8_t o1[6]; memcpy(o1, s.o, 6); rot(o1, lo1, b1);
              if (done(o1)) { if (V != 2) add(o1, true); continue; }
              for (int lo2 = 0; lo2 < N; lo2++) for (int b2 = 1; b2 <= 5; b2++) {
                if (!legalRot(o1, lo2, b2)) continue;
                int hi2 = lo2; while (hi2 + 1 < N && o1[hi2 + 1] == o1[lo2]) hi2++;
                if (lo2 <= lo1 && lo1 <= hi2) continue;
                if (V != 3 && b2 != b1) continue;
                if (V == 3 && (s.o[lo1] + 3) % 6 != s.o[lo2]) continue;
                uint8_t o2[6]; memcpy(o2, o1, 6); rot(o2, lo2, b2);
                if (done(o2) && V == 2) continue;
                add(o2, done(o2));
              }
            }
            // gli stati con turno saltato sono confrontati solo come «turno saltato»: tolgo il dettaglio da entrambi
            if (eng != mine) err("insieme dei risultati dell'Orma diverso");
          }
          Mv m = mv[rng() % mv.size()];
          if (m.k == ORM) {
            played++;
            if (!legalRot(s.o, m.a, m.b)) err("prima rotazione non legale");
            uint8_t o1[6]; memcpy(o1, s.o, 6); rot(o1, m.a, m.b);
            if (m.d) {
              if (!legalRot(o1, m.c, m.d)) err("seconda rotazione non legale");
              int hi2 = m.c; while (hi2 + 1 < N && o1[hi2 + 1] == o1[m.c]) hi2++;
              if (m.c <= m.a && m.a <= hi2) err("secondo gruppo uguale al primo");
              if (V != 3 && m.d != m.b) err("scatti diversi");
              if (V == 3 && (s.o[m.a] + 3) % 6 != s.o[m.c]) err("facce non opposte");
              uint8_t o2[6]; memcpy(o2, o1, 6); rot(o2, m.c, m.d);
              if (V == 2 && done(o2)) err("Orma B completa il totem");
            } else if (!done(o1)) err("Orma senza seconda rotazione");
            if (V == 2 && done(o1)) err("Orma B completa il totem");
          }
          Next nx = apply(s, m);
          if (m.k == ORM) { hasO[cur] = 0; if ((nx.kMover >> 2) || (nx.kMover & 3) != mag[cur]) err("risorse dopo l'Orma sbagliate"); }
          if (isMagic(m)) mag[cur]--;
          if (nx.res) { w = nx.res > 0 ? cur : 1 - cur; break; }
          prevOrma = m.k == ORM && !nx.again;
          if (!nx.again) cur = 1 - cur;
          s = nx.s;
        }
        if (w < 0) { err("Luna senza fine"); break; }
        pts[w]++; if (pts[w] >= 2) break;
        if (pts[0] == 1 && pts[1] == 1) { mag[0] = std::min(3, mag[0] + 1); mag[1] = std::min(3, mag[1] + 1); }
        starter = 1 - w;
      }
    }
  }
  printf("versione %c: partite %d per altezza (4, 5, 6 teste), Orme giocate %ld, posizioni controllate %ld, combinazioni legali %ld, "
         "posizioni dopo un'Orma con Magie disponibili %ld, errori %ld\n", "?ABC"[V], games, played, checked, offers, afterMagic, bad);
  return bad ? 1 : 0;
}
