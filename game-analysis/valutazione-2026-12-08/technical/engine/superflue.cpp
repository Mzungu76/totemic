// Esperimento «regole superflue»: per ogni clausola del regolamento del 07/12/2026, toglierla cambia qualcosa?
// Su tutte le posizioni raggiungibili di una Luna, partendo da ogni combinazione di Magie (0–3 a testa, come nella Tre Lune), misura:
//  - attiva: in quante posizioni la clausola cambia le mosse legali o l'effetto di una mossa (se 0, la clausola è ridondante);
//  - decisiva: in quante posizioni cambia chi vince con gioco perfetto;
//  - e l'esito della Luna dalla posizione iniziale, con il numero di prime mosse vincenti.
// Uso: superflue <teste> [codici delle clausole, es. 1,2; predefinito tutte tranne la ricarica, che si misura con solve match] [solo33]
#include "solver.hpp"
#include <cstdio>
#include <unordered_set>
#include <cstring>
using namespace mk;
static bool sameMoves(const St& s) {  // stesse mosse legali e stessi effetti con e senza la clausola?
  int m = senzaMask();
  senzaMask() = 0; std::vector<Mv> a; gen(s, a);
  std::vector<Next> ea; for (auto& x : a) ea.push_back(apply(s, x));
  senzaMask() = m; std::vector<Mv> b; gen(s, b);
  if (a.size() != b.size()) return false;
  for (size_t i = 0; i < a.size(); i++) {
    if (a[i].k != b[i].k || a[i].a != b[i].a || a[i].b != b[i].b) return false;
    Next e = apply(s, b[i]);
    if (e.res != ea[i].res || e.again != ea[i].again || (!e.res && key(e.s) != key(ea[i].s))) return false;
  }
  return true;
}
int main(int argc, char** argv) {
  int n = argc > 1 ? atoi(argv[1]) : 4;
  std::vector<int> scelte; if (argc > 2) { for (char* t = strtok(argv[2], ","); t; t = strtok(nullptr, ",")) scelte.push_back(atoi(t)); }
  St s0 = lunaStart(n, 3, 3);
  // posizioni raggiungibili con le regole complete, da ogni inizio di Luna possibile nella Tre Lune
  senzaMask() = 0;
  std::vector<St> pos; std::unordered_set<uint64_t> seen;
  const bool solo33 = argc > 3 && !strcmp(argv[3], "solo33");  // solo la Luna con 3 Magie a testa (Scintilla), per le altezze maggiori
  for (int a = 0; a <= 3; a++) for (int b = 0; b <= 3; b++) {
    if (solo33 && (a != 3 || b != 3)) continue;
    St st = lunaStart(n, a, b); if (seen.insert(key(st)).second) pos.push_back(st);
  }
  std::vector<Mv> mv;
  for (size_t i = 0; i < pos.size(); i++) {
    St s = pos[i]; gen(s, mv);
    for (auto& m : mv) { Next nx = apply(s, m); if (nx.res) continue; if (seen.insert(key(nx.s)).second) pos.push_back(nx.s); }
  }
  printf("== Regole superflue: %d teste, %s, %zu posizioni raggiungibili ==\n", n, solo33 ? "Luna con 3 Magie a testa" : "Lune con 0–3 Magie a testa", pos.size());
  Solver S0; S0.collect = false;
  for (auto& p : pos) S0.solve(p, true);
  auto first = [&](Solver& S) { std::vector<Mv> v; gen(s0, v); int w = 0; for (auto& m : v) if (S.evalMove(s0, m, true).win) w++; return w; };
  { std::vector<Mv> v; gen(s0, v); int fw = first(S0);
    printf("regole complete (Luna con 3 Magie a testa): vince %s, prime mosse vincenti %d su %zu\n", S0.solve(s0, true).win ? "chi inizia" : "il secondo", fw, v.size()); }
  struct C { int c; const char* nome; } cl[] = {
    {SENZA_RISVEGLIO, "vittoria al risveglio"}, {SENZA_BLOCCO, "chi resta bloccato dalla Rabbia perde"},
    {SENZA_STACCO, "la Rabbia stacca la testa allineata"}, {SENZA_VIETO_RABBIA, "Rabbia vietata se la testa si allineerebbe"},
    {SENZA_UCCELLO_FERMO, "l'uccello allineato non vola"}, {SENZA_UCCELLO_DORME, "l'uccello che dorme non vola"}, {SENZA_LIMITE_LUNA, "una Magia per animale per Luna"}};
  for (auto& c : cl) {
    if (!scelte.empty() && std::find(scelte.begin(), scelte.end(), c.c) == scelte.end()) continue;
    senzaMask() = c.c;
    Solver S1; S1.collect = false;
    long attiva = 0, decisiva = 0, gioco = 0;
    for (auto& p : pos) {
      if (!p.open) gioco++;
      if (!sameMoves(p)) attiva++;
      senzaMask() = 0; bool v0 = S0.solve(p, true).win; senzaMask() = c.c;
      if (S1.solve(p, true).win != v0) decisiva++;
    }
    bool w = S1.solve(s0, true).win; int fw = first(S1);
    printf("senza «%s» (codice %d): attiva in %ld posizioni (%.2f%%), cambia il vincitore in %ld (%.2f%%); dalla partenza vince %s, prime mosse vincenti %d\n",
           c.nome, c.c, attiva, 100.0 * attiva / pos.size(), decisiva, 100.0 * decisiva / pos.size(), w ? "chi inizia" : "il secondo", fw);
    fflush(stdout);
    senzaMask() = 0;
  }
  return 0;
}
