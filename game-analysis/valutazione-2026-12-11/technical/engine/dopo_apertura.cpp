// Il gioco resta aperto dopo l'apertura? (variante senza Magie, una Luna)
// Modo "chiusure": tutti i totem possibili alla chiusura dell'apertura, valore per chi muove, diviso per allineamento degli uccelli.
// Modo "archivio": per ogni partita, chi è in vantaggio alla chiusura, quante volte il vantaggio cambia di mano dopo, chi vince;
//   inoltre, nelle posizioni vinte dopo l'apertura, mosse legali, mosse vincenti e quota con una sola mossa vincente.
// Uso: dopo_apertura <n> <variante> chiusure | archivio <file>...
#include "solver.hpp"
#include <fstream>
#include <sstream>
#include <map>
#include <array>
using namespace mk;
static bool parseMove(const St& s, const Rules& R, const std::string& w, Mv& out) {
  Mv b[160]; int n = moves(s, R, b); char k = w[0]; int p = 0, a = 0;
  if (k == 'R') sscanf(w.c_str(), "R%d+%d", &p, &a);
  else if (k == 'S' || k == 'A') sscanf(w.c_str() + 1, "%d", &p);
  else sscanf(w.c_str() + 1, "%d>%d", &p, &a);
  if (k == 'R' && !s.opening) { Group g[6]; int ng = groups(s, g);
    for (int q = 0; q < ng; q++) if (p >= g[q].lo && p <= g[q].hi && p != s.sleeper) p = g[q].lo; }
  for (int i = 0; i < n; i++) { const Mv& m = b[i];
    bool ok = (k == 'R' && m.k == ROT && m.pos == p && m.a == a) || (k == 'S' && m.k == SLEEP && m.pos == p) || (k == 'A' && m.k == RAGE && m.pos == p) ||
              (k == 'V' && m.k == VOLO && m.pos == p && m.a == a) || (k == 'B' && m.k == BALZO && m.pos == p && m.a == a);
    if (ok) { out = m; return true; } }
  return false;
}
int main(int argc, char** argv) {
  int n = atoi(argv[1]); std::string v = argv[2], mode = argv[3];
  Rules R; R.target = 1; R.tokens = 0;
  if (v.size() > 6 && v.compare(v.size() - 6, 6, "_noall") == 0) { R.deny[0] |= D_OPEN_NOALIGN; R.deny[1] |= D_OPEN_NOALIGN; v.resize(v.size() - 6); }
  if (v.size() > 6 && v.compare(v.size() - 6, 6, "_fuoco") == 0) { R.deny[0] |= D_OPEN_REPEAT; R.deny[1] |= D_OPEN_REPEAT; v.resize(v.size() - 6); }
  if (v.size() > 7 && v.compare(v.size() - 7, 7, "_chiude") == 0) { R.closerStarts = true; v.resize(v.size() - 7); }
  if (v == "base") { R.volo = false; R.balzo = false; } else if (v == "solovolo") R.balzo = false; else if (v == "solobalzo") R.volo = false;
  Solver S(R, getenv("BITS") ? atoi(getenv("BITS")) : 26);
  if (mode == "elenco") {  // ogni totem possibile a fine apertura con il suo valore per chi muove
    int N = 1; for (int i = 0; i < n; i++) N *= 5;
    printf("totem,vince_chi_muove\n");
    for (int c = 0; c < N; c++) {
      St s = start(n, 0, R); s.opening = false; int x = c;
      for (int i = 0; i < n; i++) { s.o[i] = (int8_t)(1 + x % 5); x /= 5; }
      printf("%d", s.o[0]); for (int i = 1; i < n; i++) printf("-%d", s.o[i]); printf(",%d\n", (int)S.win(s));
    }
    return 0;
  }
  if (mode == "chiusure") {
    long tot[2] = {0, 0}, win[2] = {0, 0};
    std::map<int, std::array<long, 2>> byOpen;
    int N = 1; for (int i = 0; i < n; i++) N *= 5;
    for (int c = 0; c < N; c++) {
      St s = start(n, 0, R); s.opening = false; int x = c;
      for (int i = 0; i < n; i++) { s.o[i] = (int8_t)(1 + x % 5); x /= 5; }
      int birds = s.o[n - 1] == s.o[n - 2];
      int open = 0; for (int l = 0; l < n; l++) open += !linkClosed(s.o, l);
      bool w = S.win(s);
      tot[birds]++; win[birds] += w; byOpen[open][0]++; byOpen[open][1] += w;
    }
    printf("chiusure,%d,%s,uccelli_non_allineati,%ld,vince_chi_muove,%.4f,uccelli_allineati,%ld,vince_chi_muove,%.4f\n", n, v.c_str(),
           tot[0], (double)win[0] / tot[0], tot[1], (double)win[1] / tot[1]);
    for (auto& [k, a] : byOpen) printf("legami_aperti,%d,totem,%ld,vince_chi_muove,%.4f\n", k, a[0], (double)a[1] / a[0]);
    return 0;
  }
  if (mode == "forma") {  // 12/12: com'è il totem a fine apertura? legami aperti, teste a 5 scatti, mezze mosse dopo l'apertura
    printf("archivio,partite,legami_aperti_medi,quota_con_al_piu_3_legami,teste_a_5_medie,mezze_mosse_dopo_apertura\n");
    for (int f = 4; f < argc; f++) {
      std::ifstream in(argv[f]); std::string line; long g = 0, links = 0, le3 = 0, at5 = 0, after = 0;
      while (std::getline(in, line)) {
        if (line.empty() || line[0] != '#') continue;
        std::string body = line.substr(line.find(" : ") + 3);
        St s = start(n, 0, R); std::istringstream is(body); std::string w; int cnt = -1;
        while (is >> w) {
          if (w[0] == '|' || w[0] == '~') continue;
          Mv m; if (!parseMove(s, R, w, m)) break;
          bool wasOpen = s.opening; s = apply(s, m, R);
          if (cnt >= 0) cnt++;
          if (wasOpen && !s.opening) { int ol = 0, f5 = 0; for (int l = 0; l < n; l++) ol += !linkClosed(s.o, l); for (int i = 0; i < n; i++) f5 += s.o[i] == 5;
            g++; links += ol; le3 += ol <= 3; at5 += f5; cnt = 0; }
          if (s.over) break;
        }
        if (cnt >= 0) after += cnt;
      }
      printf("%s,%ld,%.2f,%.3f,%.2f,%.1f\n", argv[f], g, (double)links / g, (double)le3 / g, (double)at5 / g, (double)after / g);
    }
    return 0;
  }
  if (mode == "aperture") {  // 12/12: lunghezza dell'apertura, chi la chiude, chi vince
    printf("archivio,partite,mezze_mosse_apertura,chiude_chi_inizia,vince_chi_chiude,vince_chi_inizia,chiusura_vinta_per_chi_muove\n");
    for (int f = 4; f < argc; f++) {
      std::ifstream in(argv[f]); std::string line;
      long games = 0, plies = 0, starterCloses = 0, closerWins = 0, starterWins = 0, closWon = 0;
      while (std::getline(in, line)) {
        if (line.empty() || line[0] != '#') continue;
        std::string body = line.substr(line.find(" : ") + 3);
        St s = start(n, 0, R); std::istringstream is(body); std::string w;
        int closer = -1, op = 0;
        while (is >> w) {
          if (w[0] == '|' || w[0] == '~') continue;
          Mv m; if (!parseMove(s, R, w, m)) { fprintf(stderr, "illegale %s\n", w.c_str()); break; }
          bool wasOpen = s.opening; int who = s.cur;
          s = apply(s, m, R);
          if (wasOpen) { op++; if (!s.opening) { closer = who; closWon += S.win(s); } }
          if (s.over) {
            if (closer >= 0) { games++; plies += op; starterCloses += closer == 0; closerWins += s.winner == closer; starterWins += s.winner == 0; }
            break;
          }
        }
      }
      printf("%s,%ld,%.2f,%.4f,%.4f,%.4f,%.4f\n", argv[f], games, (double)plies / games, (double)starterCloses / games, (double)closerWins / games, (double)starterWins / games, (double)closWon / games);
    }
    return 0;
  }
  printf("archivio,partite,vince_chi_era_avanti_alla_chiusura,partite_senza_cambi,cambi_medi,posizioni_vinte,mosse_legali_medie,mosse_vincenti_medie,quota_una_sola_vincente\n");
  for (int f = 4; f < argc; f++) {
    std::ifstream in(argv[f]); std::string line;
    long games = 0, keep = 0, flipsTot = 0, noFlip = 0, wonPos = 0, legal = 0, winning = 0, single = 0;
    while (std::getline(in, line)) {
      if (line.empty() || line[0] != '#') continue;
      std::string body = line.substr(line.find(" : ") + 3);
      St s = start(n, 0, R); std::istringstream is(body); std::string w;
      int closLeader = -1, leader = -1, flips = 0;
      while (is >> w) {
        if (w[0] == '|' || w[0] == '~') continue;
        Mv m; if (!parseMove(s, R, w, m)) { fprintf(stderr, "illegale %s\n", w.c_str()); break; }
        if (!s.opening) {
          bool wv = S.win(s);
          int ld = wv ? s.cur : 1 - s.cur;
          if (leader < 0) closLeader = leader = ld; else if (ld != leader) { flips++; leader = ld; }
          if (wv) { Mv b[160]; int nm = moves(s, R, b), nw = 0; for (int i = 0; i < nm; i++) nw += S.moveWins(s, b[i]);
            wonPos++; legal += nm; winning += nw; single += nw == 1; }
        }
        s = apply(s, m, R);
        if (s.over) {
          if (closLeader >= 0) { games++; keep += s.winner == closLeader; flipsTot += flips; noFlip += flips == 0; }
          break;
        }
      }
    }
    printf("%s,%ld,%.4f,%.4f,%.2f,%ld,%.2f,%.2f,%.4f\n", argv[f], games, (double)keep / games, (double)noFlip / games, (double)flipsTot / games,
           wonPos, (double)legal / wonPos, (double)winning / wonPos, (double)single / wonPos);
  }
}
