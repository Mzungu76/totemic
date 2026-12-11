// Soluzione esatta di MAKOKA (regole del 07/12/2026: apertura, rotazioni, Volo, 3 Magie Sonno/Rabbia, Tre Lune con +1 allo spareggio).
// Uso: solve <teste> <modo> [volo 0|1]
//   modo luna   : tabella delle Lune (chi inizia vince la Luna, per ogni coppia di Magie a,b in 0..3) + Scintilla (3,3)
//   modo match  : Tre Lune esatta (V3, V2, prima Luna) e prime mosse vincenti
//   modo restrict: restricted play esatto sulla Scintilla e sulla Luna (3,3)
#include <cmath>
#include "solver.hpp"
#include <chrono>
#include <cstdio>
#include <cstring>
#include <map>
using namespace mk;
using clk = std::chrono::steady_clock;
static double secs(clk::time_point t) { return std::chrono::duration<double>(clk::now() - t).count(); }

static void printStats(const char* tag, const Stats& s) {
  printf("[%s] posizioni raggiungibili: %ld (apertura %ld, gioco %ld)\n", tag, s.states, s.openStates, s.mainStates);
  if (s.openStates) printf("[%s] mosse medie per posizione: apertura %.2f, gioco %.2f\n", tag, (double)s.movesOpen / s.openStates, (double)s.movesMain / std::max(1L, s.mainStates));
  printf("[%s] posizioni di gioco con almeno un volo possibile: %.1f%%, con una Magia possibile: %.1f%%\n", tag, 100.0 * s.mainWithFly / std::max(1L, s.mainStates), 100.0 * s.mainWithMagic / std::max(1L, s.mainStates));
  printf("[%s] posizioni di gioco vinte da chi muove: %ld (%.1f%%)\n", tag, s.winStates, 100.0 * s.winStates / std::max(1L, s.mainStates));
  if (s.winStates) {
    double W = s.winStates;
    printf("[%s] nelle posizioni vinte: una rotazione vince %.1f%%, un volo vince %.1f%%, una Magia vince %.1f%%\n", tag, 100 * s.winHasRot / W, 100 * s.winHasFly / W, 100 * s.winHasMagic / W);
    printf("[%s] vincono SOLO rotazioni %.1f%%, SOLO voli %.1f%%, SOLO Magie %.1f%%, serve un volo o una Magia (nessuna rotazione vince) %.1f%%\n", tag, 100 * s.winOnlyRot / W, 100 * s.winOnlyFly / W, 100 * s.winOnlyMagic / W, 100 * s.winNeedsSpecial / W);
    long one = s.histWin[1];
    printf("[%s] posizioni vinte con UNA sola mossa vincente: %.1f%%\n", tag, 100.0 * one / W);
    if (balzo()) printf("[%s] Balzo: giocabile nel %.1f%% delle posizioni di gioco; un Balzo vince nel %.1f%% delle posizioni vinte, SOLO un Balzo nel %.1f%%\n", tag,
                       100.0 * s.mainWithOrma / std::max(1L, s.mainStates), 100 * s.winHasOrma / W, 100 * s.winOnlyOrma / W);
    if (orma()) printf("[%s] Orma: giocabile nel %.1f%% delle posizioni di gioco; un'Orma vince nel %.1f%% delle posizioni vinte, SOLO un'Orma nel %.1f%%\n", tag,
                       100.0 * s.mainWithOrma / std::max(1L, s.mainStates), 100 * s.winHasOrma / W, 100 * s.winOnlyOrma / W);
  }
  for (int k = 1; k <= 6; k++) if (s.fk[k])
    printf("[%s] finale k=%d collegamenti aperti: posizioni %ld, vinte da chi muove %.1f%%, vinte in 1 mezzo turno %.1f%%, in al più 3 %.1f%%, durata media delle vittorie %.1f%s\n",
           tag, k, s.fk[k], 100.0 * s.fkWin[k] / s.fk[k], 100.0 * s.fkWin1[k] / s.fk[k], 100.0 * s.fkWin3[k] / s.fk[k], s.fkWin[k] ? (double)s.fkPl[k] / s.fkWin[k] : 0.0,
           balzo() ? (", vinte con un Balzo vincente " + std::to_string((int)std::lround(100.0 * s.fkOrma[k] / s.fk[k]))+ "%").c_str() : orma() ? (", vinte con un'Orma vincente " + std::to_string((int)std::lround(100.0 * s.fkOrma[k] / s.fk[k]))+ "%").c_str() : "");
  for (int k = 1; k <= 6; k++) if (s.rbSv[k])
    printf("[%s] ribaltoni k=%d: posizioni con una Magia giocabile %ld; senza le Magie chi muove perde in %ld (%.1f%%); una Magia ribalta %ld di queste (%.1f%%): un Sonno %.1f%%, una Rabbia %.1f%%\n",
           tag, k, s.rbM[k], s.rbSv[k], 100.0 * s.rbSv[k] / s.rbM[k], s.rbWin[k], 100.0 * s.rbWin[k] / s.rbSv[k], 100.0 * s.rbS[k] / s.rbSv[k], 100.0 * s.rbR[k] / s.rbSv[k]);
  for (int a = 1; a <= 3; a++) for (int b = 0; b <= 3; b++) if (s.rb2Sv[a][b])
    printf("[%s] ribaltoni k=2, Magie %d contro %d: svantaggiose senza le Magie %ld, ribaltate %.1f%%\n", tag, a, b, s.rb2Sv[a][b], 100.0 * s.rb2Win[a][b] / s.rb2Sv[a][b]);
  if (ormaTok()) for (int k = 1; k <= 6; k++) if (s.gk[k])
    printf("[%s] finale con l'Orma in mano a chi muove, k=%d: posizioni %ld, vinte da chi muove %.1f%%, vinte in 1 mezzo turno %.1f%%, in al più 3 %.1f%%, durata media delle vittorie %.1f, vinte con un'Orma vincente %.1f%%\n",
           tag, k, s.gk[k], 100.0 * s.gkWin[k] / s.gk[k], 100.0 * s.gkWin1[k] / s.gk[k], 100.0 * s.gkWin3[k] / s.gk[k], s.gkWin[k] ? (double)s.gkPl[k] / s.gkWin[k] : 0.0, 100.0 * s.gkOrma[k] / s.gk[k]);
}

static void rootReport(Solver& S, const St& s0, bool A, const char* tag) {
  std::vector<Mv> mv = S.moves(s0, A);
  int nw = 0; std::string wins;
  for (auto& m : mv) { auto v = S.evalMove(s0, m, A); if (v.win) { nw++; wins += mvStr(m) + "(" + std::to_string(v.plies) + ") "; } }
  printf("[%s] prime mosse: %zu, vincenti per chi inizia: %d  %s\n", tag, mv.size(), nw, wins.c_str());
}

// Nome di un valore della risorsa: numero di Magie, oppure (variante terrapartita) iniziali degli animali di terra ancora usabili.
static std::string tokName(int n, int t) {
  if (ormaTok()) return std::to_string(t & 3) + ((t & 4) ? "+O" : "");
  if (!maskTok()) return std::to_string(t);
  const char* nm = "OBLP"; std::string r;
  for (int k = 0; k < n - 2; k++) if ((t >> k) & 1) r += nm[6 - n + k];
  return r.empty() ? "-" : r;
}

int main(int argc, char** argv) {
  int n = atoi(argv[1]);
  const char* mode = argv[2];
  bool volo = argc > 3 ? atoi(argv[3]) != 0 : true;
  printf("== MAKOKA esatto: %d teste, modo %s, Volo %s ==\n", n, mode, volo ? "sì" : "no");
  auto t0 = clk::now();
  const int NT = tokRange(n);  // valori della risorsa: Magie 0..3, oppure maschere degli animali di terra (variante terrapartita)
  if (perGiocatore()) printf("(variante terragiocatore: a, b = animali di terra ancora usabili in questa Luna da ciascun giocatore: O Orso, B Bisonte, L Lupo, P Puma; - nessuno)\n");
  if (perPartita()) printf("(variante terrapartita: a, b = animali di terra ancora usabili da ciascun giocatore: O Orso, B Bisonte, L Lupo, P Puma; - nessuno)\n");
  if (!strcmp(mode, "scint") || !strcmp(mode, "scintfast")) {
    Solver S; S.ctx = LUNA; S.fast = !strcmp(mode, "scintfast"); S.collect = !S.fast;
    St s0 = lunaStart(n, tokFull(n), tokFull(n), volo);
    auto v = S.solve(s0, false);
    printf("SCINTILLA (3 Magie a testa): vince %s%s\n", v.win ? "CHI INIZIA" : "IL SECONDO", S.fast ? "" : (" in " + std::to_string(v.plies) + " mezzi turni").c_str());
    if (!S.fast) { rootReport(S, s0, false, "scintilla"); printStats("scintilla", S.st); }
    printf("memoria: %zu posizioni, %.1f s\n", S.memo.size(), secs(t0));
    return 0;
  }
  if (!strcmp(mode, "opening")) {
    // Chi chiude l'apertura: per ogni totem che chiude l'apertura (ogni testa a 1..5 scatti), muove l'avversario di chi l'ha chiusa.
    Solver S; S.ctx = LUNA; S.collect = false;
    for (int t : maskTok() ? std::vector<int>{tokFull(n), 0} : ormaTok() ? std::vector<int>{7, 6, 5, 4, 3, 0} : [] { std::vector<int> v; for (int t = mk::magieIniz(); t >= 0; t--) v.push_back(t); return v; }()) {
      long tot = 0, moverWins = 0; int o[6];
      int total = 1; for (int i = 0; i < n; i++) total *= 5;
      for (int c = 0; c < total; c++) {
        int x = c; for (int i = 0; i < n; i++) { o[i] = 1 + x % 5; x /= 5; }
        St s = lunaStart(n, t, t, volo); s.open = false; for (int i = 0; i < n; i++) s.o[i] = o[i];
        auto v = S.solve(s, false); tot++; moverWins += v.win;
      }
      printf("Magie %s a testa: totem che chiudono l'apertura %ld, vinti da chi muove dopo (l'avversario di chi chiude) %ld = %.1f%%\n", tokName(n, t).c_str(), tot, moverWins, 100.0 * moverWins / tot);
      fflush(stdout);
    }
    printf("%.1f s\n", secs(t0));
    return 0;
  }
  if (!strcmp(mode, "luna")) {
    Solver S; S.ctx = LUNA;
    printf("Tabella delle Lune (chi INIZIA la Luna la vince con gioco perfetto? a = sue Magie, b = dell'avversario):\n    ");
    for (int b = 0; b < NT; b++) printf(" b=%s", tokName(n, b).c_str()); printf("\n");
    for (int a = 0; a < NT; a++) {
      printf("a=%s ", tokName(n, a).c_str());
      for (int b = 0; b < NT; b++) { auto v = S.solve(lunaStart(n, a, b, volo), false); printf("  %s ", v.win ? "S" : "-"); fflush(stdout); }
      printf("\n");
    }
    printf("(S = vince chi inizia)\n");
    for (int a = 0; a < NT; a++) for (int b = 0; b < NT; b++) { auto v = S.solve(lunaStart(n, a, b, volo), false); printf("luna %s %s %d %d\n", tokName(n, a).c_str(), tokName(n, b).c_str(), v.win, v.plies); }
    St s0 = lunaStart(n, tokFull(n), tokFull(n), volo);
    auto v = S.solve(s0, false);
    printf("SCINTILLA (3 Magie a testa): vince %s in %d mezzi turni di gioco perfetto\n", v.win ? "CHI INIZIA" : "IL SECONDO", v.plies);
    rootReport(S, s0, false, "scintilla");
    printStats("luna", S.st);
    printf("memoria: %zu posizioni, %.1f s\n", S.memo.size(), secs(t0));
  } else if (!strcmp(mode, "match") || !strcmp(mode, "matchfast")) {
    bool F = !strcmp(mode, "matchfast");
    Solver S3; S3.ctx = LUNA; S3.fast = F; S3.collect = !F;
    for (int a = 0; a < NT; a++) for (int b = 0; b < NT; b++) S3.V3[a][b] = S3.solve(lunaStart(n, a, b, volo), false).win;
    printf("V3 calcolata (%.1f s, %zu posizioni)\n", secs(t0), S3.memo.size()); fflush(stdout);
    size_t m3 = S3.memo.size(); if (F) S3.memo = HashMap(10);
    Solver S2; S2.ctx = L2; S2.fast = F; S2.collect = !F; memcpy(S2.V3, S3.V3, sizeof S3.V3);
    for (int a = 0; a < NT; a++) for (int b = 0; b < NT; b++) S2.V2[a][b] = S2.solve(lunaStart(n, a, b, volo), false).win;  // chi muove = chi è indietro (A = in vantaggio)
    printf("V2 calcolata (%.1f s, %zu posizioni)\n", secs(t0), S2.memo.size()); fflush(stdout);
    printf("V2 (seconda Luna: chi l'inizia, cioè chi ha perso la prima, vince la partita? a = sue Magie, b = di chi è avanti):\n");
    if (maskTok()) { printf("   b:"); for (int b = 0; b < NT; b++) printf(" %s", tokName(n, b).c_str()); printf("\n"); }
    for (int a = 0; a < NT; a++) { for (int b = 0; b < NT; b++) printf(" %s", S2.V2[a][b] ? "S" : "-"); printf("   a=%s\n", tokName(n, a).c_str()); }
    printf("V3 (spareggio, dopo la ricarica: chi l'inizia vince? a,b = Magie dopo la ricarica):\n");
    if (maskTok()) { printf("   b:"); for (int b = 0; b < NT; b++) printf(" %s", tokName(n, b).c_str()); printf("\n"); }
    for (int a = 0; a < NT; a++) { for (int b = 0; b < NT; b++) printf(" %s", S3.V3[a][b] ? "S" : "-"); printf("   a=%s\n", tokName(n, a).c_str()); }
    size_t m2 = S2.memo.size(); if (F) S2.memo = HashMap(10);
    Solver S1; S1.ctx = L1; S1.fast = F; S1.collect = !F; memcpy(S1.V3, S3.V3, sizeof S3.V3); memcpy(S1.V2, S2.V2, sizeof S2.V2);
    St s0 = lunaStart(n, tokFull(n), tokFull(n), volo);
    auto v = S1.solve(s0, true);
    printf("TRE LUNE: con gioco perfetto vince %s (prima Luna: %d mezzi turni)\n", v.win ? "CHI INIZIA" : "IL SECONDO", v.plies);
    if (!F) rootReport(S1, s0, true, "tre lune");
    // scenari: quante Magie servono al secondo per ribaltare?
    for (int extra = 1; extra <= 3; extra++) {
      // il secondo con più Magie non è raggiungibile con TOKENS=3; si misura la prima Luna con (3,3) già fatto. Qui la Luna sola:
      (void)extra;
    }
    if (!F) printStats("prima luna", S1.st);
    printf("memoria totale: %zu posizioni, %.1f s\n", S1.memo.size() + m2 + m3, secs(t0));
  } else if (!strcmp(mode, "matchlazy")) {
    // Tre Lune, solo l'esito: le caselle di V3 e V2 si calcolano quando servono, ognuna con una memoria propria liberata alla fine.
    std::map<int, bool> c3, c2;
    std::function<bool(int, int)> V3f = [&](int a, int b) {
      auto it = c3.find(a * 16 + b); if (it != c3.end()) return it->second;
      Solver S; S.ctx = LUNA; S.fast = true; S.collect = false; S.memo = HashMap(24);
      bool r = S.solve(lunaStart(n, a, b, volo), false).win; c3[a * 16 + b] = r;
      printf("V3 %s %s %s (%zu posizioni, %.0f s)\n", tokName(n, a).c_str(), tokName(n, b).c_str(), r ? "S" : "-", S.memo.size(), secs(t0)); fflush(stdout);
      return r;
    };
    std::function<bool(int, int)> V2f = [&](int a, int b) {
      auto it = c2.find(a * 16 + b); if (it != c2.end()) return it->second;
      Solver S; S.ctx = L2; S.fast = true; S.collect = false; S.v3f = V3f; S.memo = HashMap(24);
      bool r = S.solve(lunaStart(n, a, b, volo), false).win; c2[a * 16 + b] = r;
      printf("V2 %s %s %s (%zu posizioni, %.0f s)\n", tokName(n, a).c_str(), tokName(n, b).c_str(), r ? "S" : "-", S.memo.size(), secs(t0)); fflush(stdout);
      return r;
    };
    Solver S1; S1.ctx = L1; S1.fast = true; S1.collect = false; S1.v3f = V3f; S1.v2f = V2f; S1.memo = HashMap(24);
    auto v = S1.solve(lunaStart(n, tokFull(n), tokFull(n), volo), true);
    printf("TRE LUNE: con gioco perfetto vince %s (caselle calcolate: V3 %zu, V2 %zu; prima Luna %zu posizioni)\n", v.win ? "CHI INIZIA" : "IL SECONDO", c3.size(), c2.size(), S1.memo.size());
    printf("%.1f s\n", secs(t0));
  } else if (!strcmp(mode, "restrict")) {
    // restricted play esatto (Jaffe et al. 2012): un giocatore rinuncia a una componente, l'altro no. Si misura chi vince la Luna (3,3).
    struct R { const char* name; Restrict r; };
    std::vector<R> rs;
    { Restrict r; r.noFly = true; rs.push_back({"senza Volo", r}); }
    { Restrict r; r.noMagic = true; rs.push_back({"senza Magie", r}); }
    { Restrict r; r.noSleep = true; rs.push_back({"senza Sonno", r}); }
    { Restrict r; r.noRage = true; rs.push_back({"senza Rabbia", r}); }
    if (caccia()) { Restrict r; r.noHunt = true; rs.push_back({"senza Caccia", r}); }
    if (orma()) { Restrict r; r.noHunt = true; rs.push_back({"senza Orma", r}); }
    if (balzo()) { Restrict r; r.noHunt = true; rs.push_back({"senza Balzo", r}); }
    { Restrict r; r.noFly = true; r.noMagic = true; r.noHunt = orma() != 0 || balzo(); rs.push_back({"solo rotazioni", r}); }
    { Restrict r; r.maxSteps = 1; rs.push_back({"rotazioni di 1 scatto", r}); }
    { Restrict r; r.maxSteps = 2; rs.push_back({"rotazioni fino a 2 scatti", r}); }
    std::vector<int> tks = maskTok() ? std::vector<int>{tokFull(n), 0} : ormaTok() ? std::vector<int>{7, 5, 4} : [] { std::vector<int> v; for (int t : {mk::magieIniz(), 1, 0}) if (v.empty() || t < v.back()) v.push_back(t); return v; }();
    if (getenv("MAKOKA_RTK")) { tks.clear(); for (const char* c = getenv("MAKOKA_RTK"); *c; c++) if (*c >= '0' && *c <= '9') tks.push_back(*c - '0'); }  // solo questi livelli di Magie
    for (int tk : tks) {
      printf("-- Luna con %s Magie a testa --\n", tokName(n, tk).c_str());
      Solver base; base.ctx = LUNA;
      auto b0 = base.solve(lunaStart(n, tk, tk, volo), false);
      printf("nessuna restrizione: vince %s\n", b0.win ? "chi inizia" : "il secondo");
      int rfrom = getenv("MAKOKA_RFROM") ? atoi(getenv("MAKOKA_RFROM")) : 0, ri = 0;  // per riprendere un calcolo interrotto
      for (auto& x : rs) {
        int rto = getenv("MAKOKA_RTO") ? atoi(getenv("MAKOKA_RTO")) : 99;  // si ferma prima di questa restrizione
        if (ri++ < rfrom || ri > rto) continue;
        if (ormaTok() ? (((tk & 3) == 0 && (x.r.noMagic || x.r.noSleep || x.r.noRage) && !x.r.noHunt) || (!(tk & 4) && x.r.noHunt && !x.r.noFly))
                   : (tk == 0 && (x.r.noMagic || x.r.noSleep || x.r.noRage || (x.r.noHunt && !balzo())))) continue;
        Solver a; a.ctx = LUNA; a.collect = false; a.restrictA = true; a.RA = x.r;  // A = chi inizia
        auto va = a.solve(lunaStart(n, tk, tk, volo), true);
        Solver b; b.ctx = LUNA; b.collect = false; b.restrictB = true; b.RB = x.r;  // B = il secondo
        auto vb = b.solve(lunaStart(n, tk, tk, volo), true);
        printf("%-28s | chi inizia ristretto: vince %-10s | il secondo ristretto: vince %s\n", x.name, va.win ? "chi inizia" : "il secondo", vb.win ? "chi inizia" : "il secondo");
        fflush(stdout);
      }
    }
    printf("%.1f s\n", secs(t0));
  }
  return 0;
}
