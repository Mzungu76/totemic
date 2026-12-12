// 12/12: regola «solo teste davanti al Fuoco» + «al massimo L collegamenti in apertura» (L = 1 a 4-5 teste, 2 a 6 teste).
// Cerca strategie d'apertura semplici e facili da imparare (come il 5-5-5-5) che semplificano il gioco.
// Uso: trappole <n> <bits> <cartella_uscita>
//  1) totem_n<n>.csv: ogni totem possibile a fine apertura e se vince chi riparte (chi muove dopo la chiusura);
//  2) politiche_n<n>.csv: strategie d'apertura semplici giocate da un giocatore (chi inizia / il secondo) contro un avversario
//     perfetto o a caso in apertura; dopo la chiusura gioco perfetto per entrambi. Probabilità di vittoria della strategia.
//  3) ultima_n<n>.csv: nella mossa che chiude l'apertura, quanto spesso una scelta semplice trova la chiusura vincente.
#include "solver.hpp"
#include <functional>
#include <map>
#include <string>
#include <unordered_map>
using namespace mk;
Rules R; Solver* S; int N;
bool fire(const St& s, int p) { return s.o[p] == 0; }
// valore per «me» di una posizione di chiusura (opening false)
bool closeWin(const St& s, int me) { bool w = S->win(s); return (s.cur == me) == w; }
typedef std::function<int(const St&, const Mv*, int)> Pol;  // sceglie l'indice di una mossa legale
int pick(const Mv* b, int nm, std::function<bool(const Mv&)> ok) { for (int i = 0; i < nm; i++) if (ok(b[i])) return i; return -1; }
int valOf(const St& s, const Mv& m) { return s.o[m.pos] + m.a; }
// politiche semplici
int highest(const St& s, const Mv* b, int nm, bool top) {  // testa più in alto/in basso, valore più alto
  int best = -1;
  for (int i = 0; i < nm; i++) {
    if (best < 0) { best = i; continue; }
    const Mv &m = b[i], &x = b[best];
    bool better = top ? (m.pos > x.pos || (m.pos == x.pos && m.a > x.a)) : (m.pos < x.pos || (m.pos == x.pos && m.a > x.a));
    if (better) best = i;
  }
  return best;
}
int lowest(const St& s, const Mv* b, int nm) { int best = 0; for (int i = 1; i < nm; i++) if (b[i].pos < b[best].pos || (b[i].pos == b[best].pos && b[i].a < b[best].a)) best = i; return best; }
int copyN(const St& s, const Mv* b, int nm) {  // copia il valore di una vicina già girata (crea il collegamento permesso)
  int i = pick(b, nm, [&](const Mv& m) { int v = valOf(s, m), p = m.pos; return (p > 0 && s.o[p - 1] == v) || (p < N - 1 && s.o[p + 1] == v); });
  return i >= 0 ? i : highest(s, b, nm, false);
}
int stair(const St& s, const Mv* b, int nm) {  // scala: vicina già girata + 1 (o - 1)
  for (int d : {1, -1}) {
    int i = pick(b, nm, [&](const Mv& m) { int v = valOf(s, m), p = m.pos; return (p > 0 && s.o[p - 1] && s.o[p - 1] + d == v) || (p < N - 1 && s.o[p + 1] && s.o[p + 1] + d == v); });
    if (i >= 0) return i;
  }
  return highest(s, b, nm, false);
}
int distinct(const St& s, const Mv* b, int nm) {  // valore mai usato, il più alto
  int best = -1;
  for (int i = 0; i < nm; i++) { int v = valOf(s, b[i]); bool used = false; for (int j = 0; j < N; j++) used |= s.o[j] == v;
    if (!used && (best < 0 || v > valOf(s, b[best]))) best = i; }
  return best >= 0 ? best : highest(s, b, nm, false);
}
int far(const St& s, const Mv* b, int nm) {  // il più lontano possibile dalle vicine (rompe gli allineamenti)
  int best = 0, bd = -1;
  for (int i = 0; i < nm; i++) { int v = valOf(s, b[i]), p = b[i].pos, d = 9;
    if (p > 0 && s.o[p - 1]) d = std::min(d, std::abs(s.o[p - 1] - v));
    if (p < N - 1 && s.o[p + 1]) d = std::min(d, std::abs(s.o[p + 1] - v));
    if (d > bd) { bd = d; best = i; } }
  return best;
}
std::unordered_map<uint64_t, double> memo;
// probabilità che «me» vinca: me gioca la politica pol (pol == nullptr: perfetto), l'avversario perfetto (oppPerf) o a caso
double ev(const St& s, int me, const Pol* pol, bool oppPerf) {
  if (!s.opening) return closeWin(s, me) ? 1.0 : 0.0;
  uint64_t k = key(s); auto it = memo.find(k); if (it != memo.end()) return it->second;
  Mv b[160]; int nm = moves(s, R, b); double r;
  if (s.cur == me) {
    if (pol) r = ev(apply(s, b[(*pol)(s, b, nm)], R), me, pol, oppPerf);
    else { r = 0; for (int i = 0; i < nm; i++) r = std::max(r, ev(apply(s, b[i], R), me, pol, oppPerf)); }
  } else if (oppPerf) { r = 1; for (int i = 0; i < nm; i++) r = std::min(r, ev(apply(s, b[i], R), me, pol, oppPerf)); }
  else { r = 0; for (int i = 0; i < nm; i++) r += ev(apply(s, b[i], R), me, pol, oppPerf); r /= nm; }
  return memo[k] = r;
}
int main(int argc, char** argv) {
  N = atoi(argv[1]); std::string out = argv[3];
  R.target = 1; R.tokens = 0; R.maxLink = N == 6 ? 2 : 1;
  if (getenv("SCIOLTO") && atoi(getenv("SCIOLTO"))) R.shiftAligned = true;  // Volo e Balzo anche da allineati
  if (getenv("LINK")) R.maxLink = atoi(getenv("LINK"));  // LINK=9: nessun limite (regola attuale con RIGIRA=1)
  // RIGIRA=1: si può rigirare una testa già girata (niente regola del Fuoco), resta il limite dei collegamenti
  bool rig = getenv("RIGIRA") && atoi(getenv("RIGIRA"));
  R.deny[0] = R.deny[1] = rig ? (uint32_t)D_OPEN_MAXLINK : (uint32_t)(D_OPEN_REPEAT | D_OPEN_MAXLINK);
  if (getenv("BLOCCA") && atoi(getenv("BLOCCA"))) { R.deny[0] |= D_OPEN_LOCK; R.deny[1] |= D_OPEN_LOCK; }
  std::string suf = std::string(getenv("SCIOLTO") && atoi(getenv("SCIOLTO")) ? "_sciolto" : "") + std::string(getenv("BLOCCA") ? "_blocca" : "") + std::string(rig ? "_rigira" : "") + (getenv("LINK") ? std::string("_link") + getenv("LINK") : "");
  S = new Solver(R, atoi(argv[2]));
  // 1) totem di chiusura
  FILE* f = fopen((out + "/totem_n" + std::to_string(N) + suf + ".csv").c_str(), "w");
  fprintf(f, "totem,collegamenti_chiusi,vince_chi_riparte\n");
  int lim = 1; for (int i = 0; i < N; i++) lim *= 5;
  long tot = 0, mw = 0;
  for (int c = 0; c < lim; c++) {
    St s = start(N, 0, R); s.opening = false; int x = c;
    for (int i = 0; i < N; i++) { s.o[i] = (int8_t)(1 + x % 5); x /= 5; }
    int cl = 0; for (int j = 0; j + 1 < N; j++) cl += s.o[j] == s.o[j + 1];
    if (cl > R.maxLink) continue;
    bool w = S->win(s); tot++; mw += w;
    fprintf(f, "%d", s.o[0]); for (int i = 1; i < N; i++) fprintf(f, "-%d", s.o[i]); fprintf(f, ",%d,%d\n", cl, (int)w);
  }
  fclose(f);
  St s0 = start(N, 0, R);
  printf("n%d totem %ld, vince chi riparte %.4f, partita: vince %s\n", N, tot, (double)mw / tot, S->win(s0) ? "chi inizia" : "il secondo");
  fflush(stdout);
  // 2) politiche
  std::vector<std::pair<std::string, Pol>> P = {
    {"tutto_a_5_dal_basso", [](const St& s, const Mv* b, int nm) { return highest(s, b, nm, false); }},
    {"tutto_a_5_dall_alto", [](const St& s, const Mv* b, int nm) { return highest(s, b, nm, true); }},
    {"tutto_a_1", [](const St& s, const Mv* b, int nm) { return lowest(s, b, nm); }},
    {"copia_la_vicina", copyN}, {"scala", stair}, {"valori_diversi", distinct}, {"lontano_dalle_vicine", far}};
  f = fopen((out + "/politiche_n" + std::to_string(N) + suf + ".csv").c_str(), "w");
  fprintf(f, "strategia,ruolo,contro_perfetto,contro_caso\n");
  for (int me = 0; me < 2; me++) {
    memo.clear(); double pp = ev(s0, me, nullptr, true); memo.clear(); double pc = ev(s0, me, nullptr, false);
    fprintf(f, "perfetta,%s,%.4f,%.4f\n", me ? "secondo" : "inizia", pp, pc);
    // a caso contro a caso: media
    for (auto& [nm_, pol] : P) {
      memo.clear(); double a = ev(s0, me, &pol, true); memo.clear(); double c = ev(s0, me, &pol, false);
      fprintf(f, "%s,%s,%.4f,%.4f\n", nm_.c_str(), me ? "secondo" : "inizia", a, c);
    }
  }
  // a caso contro a caso
  { Pol rnd; (void)rnd; }
  fclose(f);
  // 3) ultima mossa: posizioni con una sola testa al Fuoco
  f = fopen((out + "/ultima_n" + std::to_string(N) + suf + ".csv").c_str(), "w");
  fprintf(f, "scelta,posizioni_con_chiusura_vincente,trova_la_vincente\n");
  std::map<std::string, std::array<long, 2>> acc;
  std::vector<St> st{s0}; std::unordered_map<uint64_t, bool> seen;
  while (!st.empty()) {
    St s = st.back(); st.pop_back(); if (!s.opening) continue;
    if (seen.count(key(s))) continue; seen[key(s)] = true;
    Mv b[160]; int nm = moves(s, R, b); int left = 0; for (int i = 0; i < N; i++) left += s.o[i] == 0;
    if (left > 1) { for (int i = 0; i < nm; i++) st.push_back(apply(s, b[i], R)); continue; }
    int me = s.cur; std::vector<int> win(nm); int any = 0;
    for (int i = 0; i < nm; i++) { win[i] = closeWin(apply(s, b[i], R), me); any += win[i]; }
    if (!any) continue;
    auto add = [&](const std::string& k, int i) { acc[k][0]++; acc[k][1] += win[i]; };
    acc["a_caso"][0]++; acc["a_caso"][1] += 0; // media sotto
    acc["a_caso_media_x1000"][0]++; acc["a_caso_media_x1000"][1] += (long)(1000.0 * any / nm);
    add("5_o_il_piu_alto", highest(s, b, nm, false)); add("1_o_il_piu_basso", lowest(s, b, nm));
    add("copia_la_vicina", copyN(s, b, nm)); add("scala", stair(s, b, nm)); add("valore_mai_usato", distinct(s, b, nm)); add("lontano_dalle_vicine", far(s, b, nm));
  }
  for (auto& [k, a] : acc) if (k != "a_caso") fprintf(f, "%s,%ld,%.4f\n", k.c_str(), a[0], k == "a_caso_media_x1000" ? a[1] / 1000.0 / a[0] : (double)a[1] / a[0]);
  fclose(f);
}
