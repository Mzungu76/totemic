// Controllo delle varianti Orma (MAKOKA_VAR=ormaA, ormaB, ormaC) con regole riscritte qui da capo: partite Tre Lune casuali a 4, 5 e 6
// teste. Per ogni posizione: l'Orma è offerta solo dopo l'apertura, senza effetti attivi e a chi non l'ha ancora usata nella partita.
// Per ogni Orma giocata: prima e seconda rotazione legali (calcolate qui), secondo gruppo diverso dal primo, vincolo della versione
// (A, B stessi scatti; C facce opposte), B mai a totem completo, Orma tolta e Magie intatte, l'avversario può usare una Magia dopo.
// Su un campione di posizioni: l'insieme dei risultati offerti dal motore coincide con quello calcolato qui (nei due sensi).
// ormaCm (Orma C come terza Magia): l'Orma costa una Magia, non è offerta subito dopo un'Orma, i due animali scelti non devono avere
// già ricevuto una Magia in questa Luna e dopo lo diventano; dopo un'Orma l'avversario non ha Magie né Orme tra le mosse.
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
  const int V = orma(); if (!V) { printf("serve MAKOKA_VAR=ormaA|ormaB|ormaC|ormaCm\n"); return 2; }
  const bool M = V >= 4, E = V == 5;  // M: l'Orma è una Magia (ormaCm, orme); E: variante Orme
  int games = argc > 1 ? atoi(argv[1]) : 3000; long bad = 0, played = 0, offers = 0, checked = 0, afterMagic = 0;
  auto err = [&](const char* w) { bad++; if (bad < 10) printf("ERRORE: %s\n", w); };
  for (N = 4; N <= 6; N++) {
    std::mt19937_64 rng(91 + N);
    for (int g = 0; g < games; g++) {
      int mag[2] = {3, 3}, hasO[2] = {M ? 0 : 1, M ? 0 : 1}, pts[2] = {0, 0}, starter = g % 2;
      while (true) {
        int cur = starter; St s = lunaStart(N, mag[cur] | (hasO[cur] << 2), mag[1 - cur] | (hasO[1 - cur] << 2)); std::vector<Mv> mv; int w = -1;
        bool prevOrma = false; int since = 0;  // since: mosse giocate dopo la fine dell'apertura (per MAKOKA_ATTESA)
        for (int ply = 0; ply < 5000 && w < 0; ply++) {
          gen(s, mv);
          bool offered = false, magicOffered = false; for (auto& m : mv) { if (m.k == ORM) offered = true; if (isMagic(m)) magicOffered = true; }
          bool may = !s.open && s.sl < 0 && s.an < 0 && since >= attesa() && (M ? mag[cur] > 0 && !prevOrma : hasO[cur] != 0);
          if (offered && !may) err("Orma offerta quando non è permessa");
          if ((s.tM >> 2) != hasO[cur] || (s.tM & 3) != mag[cur]) err("risorse del giocatore sbagliate");
          if (M && prevOrma && magicOffered) err("Magia offerta subito dopo un'Orma");
          if (!M && prevOrma && mag[cur] > 0 && !s.open && s.sl < 0 && s.an < 0 && (s.fx & ((1 << N) - 1)) != (1 << N) - 1) { /* resta un animale senza Magie in questa Luna */ afterMagic++; if (!magicOffered) err("dopo l'Orma l'avversario non può usare Magie"); }
          if (may && rng() % 10 == 0) {  // completezza e correttezza su un campione
            checked++;
            std::set<uint64_t> eng, mine; const uint64_t WIN = 1ULL << 62; int curA = 0, curB = 0;
            for (auto& m : mv) if (m.k == ORM) { Next nx = apply(s, m); eng.insert(nx.res ? WIN : key(nx.again ? St() : nx.s) ^ (nx.again ? 7 : 0)); }
            auto add = [&](const uint8_t* o, bool win) {
              offers++;
              if (win) { mine.insert(WIN); return; }
              St e = s; memcpy(e.o, o, 6); e.sl = -1; e.an = -1; e.ca = M; e.tM = s.tO; e.tO = (uint8_t)(M ? s.tM - 1 : s.tM & 3);
              if (M) e.fx |= (uint8_t)(E ? (1 << curB) : (1 << curA) | (1 << curB));
              if (!hasMoves(e)) { mine.insert(key(St()) ^ 7); return; }  // turno saltato: confronto solo il fatto
              mine.insert(key(e));
            };
            for (int lo1 = 0; lo1 < N; lo1++) for (int b1 = 1; b1 <= 5; b1++) {
              if (!legalRot(s.o, lo1, b1)) continue;
              if (M && !E && ((s.fx >> lo1) & 1)) continue;
              curA = lo1; curB = lo1;
              if (E) {  // Orme: una testa che non guarda da quella parte, non ancora colpita, si gira da sola come il gruppo ruotato
                uint8_t o1[6]; memcpy(o1, s.o, 6); rot(o1, lo1, b1);
                if (done(o1)) { add(o1, true); continue; }
                for (int j = 0; j < N; j++) {
                  if (o1[j] == o1[lo1] || ((s.fx >> j) & 1)) continue;
                  uint8_t o2[6]; memcpy(o2, o1, 6); o2[j] = o1[lo1]; curB = j; add(o2, done(o2));
                }
                continue;
              }
              uint8_t o1[6]; memcpy(o1, s.o, 6); rot(o1, lo1, b1);
              if (done(o1)) { if (V != 2) add(o1, true); continue; }
              for (int lo2 = 0; lo2 < N; lo2++) for (int b2 = 1; b2 <= 5; b2++) {
                if (!legalRot(o1, lo2, b2)) continue;
                int hi2 = lo2; while (hi2 + 1 < N && o1[hi2 + 1] == o1[lo2]) hi2++;
                if (lo2 <= lo1 && lo1 <= hi2) continue;
                if (V <= 2 && b2 != b1) continue;
                if (V >= 3 && (s.o[lo1] + 3) % 6 != s.o[lo2]) continue;
                if (M && ((s.fx >> lo2) & 1)) continue;
                curB = lo2;
                uint8_t o2[6]; memcpy(o2, o1, 6); rot(o2, lo2, b2);
                if (done(o2) && V == 2) continue;
                add(o2, done(o2));
              }
            }
            // gli stati con turno saltato sono confrontati solo come «turno saltato»: tolgo il dettaglio da entrambi
            if (eng != mine) { err("insieme dei risultati dell'Orma diverso"); if (bad < 4) { printf("  eng %zu mine %zu o=", eng.size(), mine.size()); for (int i = 0; i < N; i++) printf("%d", s.o[i]); printf(" fx=%d tM=%d win_eng=%d win_mine=%d\n", s.fx, s.tM, (int)eng.count(WIN), (int)mine.count(WIN)); } }
          }
          Mv m = mv[rng() % mv.size()];
          if (m.k == ORM && E) {
            played++;
            if (!legalRot(s.o, m.a, m.b)) err("prima rotazione non legale");
            uint8_t o1[6]; memcpy(o1, s.o, 6); rot(o1, m.a, m.b);
            if (m.d) {
              if (o1[m.c] == o1[m.a]) err("chi insegue guardava già da quella parte");
              if (m.d - 1 != o1[m.a]) err("chi insegue non si gira come la prima testa");
              if ((s.fx >> m.c) & 1) err("chi insegue era già colpito in questa Luna");
              Next tx = apply(s, m);
              if (!tx.res && !((tx.s.fx >> m.c) & 1)) err("chi insegue non risulta colpito");
            } else if (!done(o1)) err("Orme senza la seconda testa");
          } else if (m.k == ORM) {
            played++;
            if (!legalRot(s.o, m.a, m.b)) err("prima rotazione non legale");
            uint8_t o1[6]; memcpy(o1, s.o, 6); rot(o1, m.a, m.b);
            if (m.d) {
              if (!legalRot(o1, m.c, m.d)) err("seconda rotazione non legale");
              int hi2 = m.c; while (hi2 + 1 < N && o1[hi2 + 1] == o1[m.c]) hi2++;
              if (m.c <= m.a && m.a <= hi2) err("secondo gruppo uguale al primo");
              if (V <= 2 && m.d != m.b) err("scatti diversi");
              if (V >= 3 && (s.o[m.a] + 3) % 6 != s.o[m.c]) err("facce non opposte");
              if (M && (((s.fx >> m.a) & 1) || ((s.fx >> m.c) & 1))) err("animale già colpito in questa Luna");
              uint8_t o2[6]; memcpy(o2, o1, 6); rot(o2, m.c, m.d);
              if (V == 2 && done(o2)) err("Orma B completa il totem");
            } else if (!done(o1)) err("Orma senza seconda rotazione");
            if (V == 2 && done(o1)) err("Orma B completa il totem");
          }
          Next nx = apply(s, m);
          if (m.k == ORM && !M) { hasO[cur] = 0; if ((nx.kMover >> 2) || (nx.kMover & 3) != mag[cur]) err("risorse dopo l'Orma sbagliate"); }
          if (m.k == ORM && M && nx.kMover != mag[cur] - 1) err("Magia non scalata dall'Orma");
          if (isMagic(m) || (M && m.k == ORM)) mag[cur]--;
          if (nx.res) { w = nx.res > 0 ? cur : 1 - cur; break; }
          prevOrma = m.k == ORM && !nx.again;
          if (!s.open) since++;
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
  printf("versione %s: partite %d per altezza (4, 5, 6 teste), Orme giocate %ld, posizioni controllate %ld, combinazioni legali %ld, "
         "posizioni dopo un'Orma con Magie disponibili %ld, errori %ld\n", (const char*[]){"?", "A", "B", "C", "C come Magia", "Orme"}[V], games, played, checked, offers, afterMagic, bad);
  return bad ? 1 : 0;
}
