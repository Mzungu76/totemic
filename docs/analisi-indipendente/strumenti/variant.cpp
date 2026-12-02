// Laboratorio di regole nuove per il gioco SENZA effetti. Grafo con cicli: analisi retrograda (vittoria / sconfitta / infinito).
// Stato = (posizione, posizione vietata dal ko). Posizione = orientamenti relativi al Fuoco (0 = guarda il Fuoco), dal basso.
// Mosse (flag): ROT gruppo in senso orario fino al primo allineamento (sempre); SPLIT: da una testa qualsiasi in su (stacca);
// CCW: gruppo anche in senso antiorario; SWAP: scambia due teste vicine diverse; CUT: la cima va sotto la base;
// FIRE: gira il Fuoco di uno scatto; NIM: gruppo con tutte le teste sopra (trascinate).
// Vince chi porta tutto a 0 (Makoka). Chi non ha mosse perde. Ko: vietato ricreare la posizione di prima dell'ultima mossa avversaria.
// Uso: variant n FLAGS [start] [cmd...]   start: 0 = totem allineato (default), 1 = apertura classica (teste singole dal Fuoco)
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <vector>
#include <string>
#include <unordered_map>
#include <map>
#include <array>
#include <random>
#include <algorithm>
#include <cmath>
using namespace std;

enum { F_BUILD = 8192, F_SEAL = 1024, F_BASESPLIT = 2048, F_SPLITONE = 4096, F_SPLIT = 1, F_CCW = 2, F_SWAP = 4, F_CUT = 8, F_FIRE = 16, F_NIM = 32, F_NOKO = 64, F_OPEN = 128, F_MAX1 = 256, F_FIREG = 512 };
int N = 4, FL = 0;
int P6[12];
inline int m6(int x) { return ((x % 6) + 6) % 6; }
inline int enc(const int* o) { int c = 0; for (int i = N - 1; i >= 0; i--) c = c * 6 + o[i]; return c; }
inline void dec(int c, int* o) { for (int i = 0; i < N; i++) { o[i] = c % 6; c /= 6; } }
inline bool isZero(const int* o) { for (int i = 0; i < N; i++) if (o[i]) return false; return true; }
inline int openLinks(const int* o) { int k = 0; for (int l = 0; l < N; l++) if (l == 0 ? o[0] != 0 : o[l] != o[l - 1]) k++; return k; }

// posizione codificata in 32 bit: orientamenti (6^N) + bit d'apertura (F_OPEN: finché qualche testa non si è mossa)
// Per F_OPEN teniamo una maschera di teste mosse (stesso ordine fisico; con CUT/SWAP la maschera si permuta).
struct Pos { int o[10]; int moved; int seal; };
inline long long key(const Pos& p) { return ((long long)enc(p.o) * (1 << N) + p.moved) * (1 << N) + p.seal; }
inline void unkey(long long k, Pos& p) { p.seal = k % (1 << N); k /= (1 << N); p.moved = k % (1 << N); dec((int)(k / (1 << N)), p.o); }
bool inOpening(const Pos& p) { return (FL & F_OPEN) && p.moved != (1 << N) - 1; }
inline int height(const Pos& p) { return (FL & F_BUILD) ? p.moved : N; }
inline bool building(const Pos& p) { return (FL & F_BUILD) && p.moved < N; }
inline int openLinksH(const Pos& p) { int h = height(p), k = 0; for (int l = 0; l < h; l++) if (l == 0 ? p.o[0] != 0 : p.o[l] != p.o[l - 1]) k++; return k; }

template <class CB> void moves(const Pos& p, CB cb) {
  const int* o = p.o;
  auto emit = [&](Pos q, int kind) { cb(q, kind); };
  if (inOpening(p)) {
    // apertura classica: una testa sola, 1..5 scatti in tutto dal Fuoco (orientamento = giro fatto)
    for (int i = 0; i < N; i++) for (int s = 1; o[i] + s <= 5; s++) { Pos q = p; q.o[i] += s; q.moved |= 1 << i; emit(q, 0); }
    return;
  }
  const int NN = height(p);
  if ((FL & F_BUILD) && NN < N) // costruzione: si infila una testa nuova dove si vuole, rivolta come si vuole
    for (int k = 0; k <= NN; k++) for (int r = 0; r < 6; r++) {
      Pos q = p; for (int j = NN; j > k; j--) q.o[j] = p.o[j - 1]; q.o[k] = r; q.moved = NN + 1;
      q.seal = (p.seal & ((1 << k) - 1)) | ((p.seal >> k) << (k + 1)); q.seal &= ~(1 << k); emit(q, 8);
    }
  // gruppi
  int lo = 0;
  while (lo < NN) {
    int hi = lo; while (hi + 1 < NN && o[hi + 1] == o[lo]) hi++;
    bool anch = lo == 0 && o[0] == 0;
    int below = m6((lo ? o[lo - 1] : 0) - o[lo]); // scatti orari per allinearsi sotto
    int above = hi < NN - 1 ? m6(o[hi + 1] - o[hi]) : 99;
    int cap = (FL & F_MAX1) ? 1 : 5;
    if (!anch) {
      int mx = min(min(below, above), cap);
      for (int s = 1; s <= mx; s++) { Pos q = p; for (int j = lo; j <= hi; j++) q.o[j] = m6(q.o[j] + s); emit(q, 0); }
      if (FL & F_CCW) {
        int bd = m6(o[lo] - (lo ? o[lo - 1] : 0)), ad = hi < N - 1 ? m6(o[hi] - o[hi + 1]) : 99;
        int mc = min(min(bd, ad), cap);
        for (int s = 1; s <= mc; s++) { Pos q = p; for (int j = lo; j <= hi; j++) q.o[j] = m6(q.o[j] - s); emit(q, 2); }
      }
      if (FL & F_NIM) {
        int mx2 = min(below, cap);
        if (hi < N - 1) for (int s = 1; s <= mx2; s++) { Pos q = p; for (int j = lo; j < N; j++) q.o[j] = m6(q.o[j] + s); emit(q, 6); }
      }
    }
    if (FL & F_SPLIT) for (int i = (anch && (FL & F_BASESPLIT)) ? lo : lo + 1; i <= hi; i++) {
      if ((FL & F_SEAL) && (p.seal >> i & 1)) continue; // giunto già sigillato
      int mx = min(above, cap); // sotto: la testa da cui si stacca torna allineata solo dopo 6 scatti
      if (FL & F_SPLITONE) mx = min(mx, 1);
      for (int s = 1; s <= mx; s++) { Pos q = p; for (int j = i; j <= hi; j++) q.o[j] = m6(q.o[j] + s); if (FL & F_SEAL) q.seal |= 1 << i; emit(q, 1); }
    }
    lo = hi + 1;
  }
  if (FL & F_SWAP) for (int i = 0; i + 1 < N; i++) if (o[i] != o[i + 1]) { Pos q = p; swap(q.o[i], q.o[i + 1]); int b1 = p.moved >> i & 1, b2 = p.moved >> (i + 1) & 1; q.moved = (p.moved & ~(3 << i)) | (b2 << i) | (b1 << (i + 1)); emit(q, 3); }
  if (FL & F_CUT) {
    int l2 = N - 1; while (l2 > 0 && o[l2 - 1] == o[N - 1]) l2--;
    if (l2 > 0) { Pos q = p; int k = N - l2; for (int j = 0; j < N; j++) q.o[j] = j < k ? o[l2 + j] : o[j - k]; q.moved = p.moved; emit(q, 4); }
  }
  if (FL & F_FIRE) { Pos q = p; for (int j = 0; j < N; j++) q.o[j] = m6(q.o[j] - 1); emit(q, 5); }
  if (FL & F_FIREG) { // il Fuoco gira e trascina il gruppo incollato alla base (la base resta sul Fuoco): gira di uno scatto il resto all'indietro
    if (o[0] == 0) { int h = 0; while (h + 1 < N && o[h + 1] == 0) h++; if (h < N - 1) { Pos q = p; for (int j = h + 1; j < N; j++) q.o[j] = m6(q.o[j] - 1); emit(q, 7); } }
  }
}

// ---------------- grafo e analisi retrograda ----------------
struct Graph {
  vector<long long> pos, ko;           // stato i: posizione e posizione vietata (-1 nessuna)
  unordered_map<long long, int> id;    // chiave (pos, ko) -> indice
  vector<int> off, succ;               // successori (CSR); -2 = mossa che fa Makoka
  vector<signed char> val;             // 1 vince chi muove, -1 perde, 0 infinito
  vector<int> dist;                    // mezzi turni alla fine con gioco perfetto (vincitore accorcia, perdente allunga)
  long long MK = 0; long long kk(long long p, long long q) { return p * (MK + 2) + (q + 1); }
  int get(long long p, long long q, vector<int>& stack) {
    long long k = kk(p, q); auto it = id.find(k); if (it != id.end()) return it->second;
    int i = pos.size(); id[k] = i; pos.push_back(p); ko.push_back(q); stack.push_back(i); return i;
  }
};

Graph G;
long long startKey() { Pos p; memset(&p, 0, sizeof p); p.moved = (FL & F_OPEN) ? 0 : (FL & F_BUILD) ? 0 : (1 << N) - 1; p.seal = 0; return key(p); }

void build() {
  vector<int> st; G.get(startKey(), -1, st);
  vector<vector<int>> adj;
  size_t done = 0;
  vector<int> tmp;
  // BFS in ordine di indice
  G.off.push_back(0);
  for (size_t i = 0; i < G.pos.size(); i++) {
    Pos p; unkey(G.pos[i], p); long long q = G.ko[i];
    tmp.clear();
    moves(p, [&](Pos r, int) {
      long long rk = key(r);
      if (!(FL & F_NOKO) && rk == q) return; // ko
      if (isZero(r.o) && !inOpening(r) && !building(r)) { tmp.push_back(-2); return; }
      vector<int> dummy; int j = G.get(rk, (FL & F_NOKO) ? -1 : G.pos[i], dummy); tmp.push_back(j);
    });
    for (int x : tmp) G.succ.push_back(x);
    G.off.push_back(G.succ.size());
    if (G.pos.size() > 60000000) { fprintf(stderr, "troppi stati\n"); exit(1); }
  }
  (void)done; (void)adj;
}

void retro() {
  int S = G.pos.size();
  G.val.assign(S, 0); G.dist.assign(S, 0);
  vector<int> cnt(S), poff(S + 1, 0), pred;
  for (int i = 0; i < S; i++) for (int e = G.off[i]; e < G.off[i + 1]; e++) if (G.succ[e] >= 0) poff[G.succ[e] + 1]++;
  for (int i = 0; i < S; i++) poff[i + 1] += poff[i];
  pred.resize(poff[S]); vector<int> fill(poff.begin(), poff.end() - 1);
  for (int i = 0; i < S; i++) for (int e = G.off[i]; e < G.off[i + 1]; e++) if (G.succ[e] >= 0) pred[fill[G.succ[e]]++] = i;
  vector<int> q; q.reserve(S);
  for (int i = 0; i < S; i++) {
    cnt[i] = G.off[i + 1] - G.off[i];
    bool w = false; for (int e = G.off[i]; e < G.off[i + 1]; e++) if (G.succ[e] == -2) w = true;
    if (w) { G.val[i] = 1; G.dist[i] = 1; q.push_back(i); }
    else if (cnt[i] == 0) { G.val[i] = -1; G.dist[i] = 0; q.push_back(i); }
  }
  for (size_t h = 0; h < q.size(); h++) {
    int s = q[h];
    for (int k = poff[s]; k < poff[s + 1]; k++) {
      int p = pred[k]; if (G.val[p]) continue;
      if (G.val[s] == -1) { G.val[p] = 1; G.dist[p] = G.dist[s] + 1; q.push_back(p); }
      else if (--cnt[p] == 0) { G.val[p] = -1; G.dist[p] = G.dist[s] + 1; q.push_back(p); }
    }
  }
}

// ---------------- statistiche ----------------
void stats() {
  int S = G.pos.size(); long long edges = G.succ.size();
  long long w = 0, l = 0, d = 0; double br = 0; int mxb = 0; long long winMoves = 0, winSt = 0;
  map<string, array<long long, 3>> sh2, sh2b; long long n2 = 0;
  for (int i = 0; i < S; i++) {
    int b = G.off[i + 1] - G.off[i]; br += b; mxb = max(mxb, b);
    if (G.val[i] == 1) { w++; winSt++; for (int e = G.off[i]; e < G.off[i + 1]; e++) { int t = G.succ[e]; if (t == -2 || G.val[t] == -1) winMoves++; } }
    else if (G.val[i] == -1) l++; else d++;
    Pos p; unkey(G.pos[i], p);
    if (!inOpening(p) && !building(p) && openLinksH(p) == 2) {
      n2++;
      string s; for (int k = 0; k < N; k++) if (k == 0 ? p.o[0] != 0 : p.o[k] != p.o[k - 1]) s += char('0' + m6((k ? p.o[k - 1] : 0) - p.o[k]));
      auto& a = sh2[s]; a[G.val[i] + 1]++;
      string s2 = s + "|" + to_string(enc(p.o)); auto& c = sh2b[s2]; c[G.val[i] + 1]++;
    }
  }
  auto pur = [](map<string, array<long long, 3>>& m) { long long p = 0, t = 0; for (auto& [_, a] : m) { p += max(a[0], max(a[1], a[2])); t += a[0] + a[1] + a[2]; } return t ? 100.0 * p / t : 0; };
  int s0 = 0; // lo stato iniziale è il primo
  printf("n=%d flags=%d: stati %d (archi %lld), vince chi muove %.1f%%, perde %.1f%%, infinito %.1f%%, branching %.1f (max %d), mosse vincenti/vinte %.2f | partenza: %s (%d mezzi turni) | finale a 2 aperti: %lld stati, %zu forme, purezza forma %.1f%%, purezza posizione %.1f%%\n",
         N, FL, S, edges, 100.0 * w / S, 100.0 * l / S, 100.0 * d / S, br / S, mxb, winSt ? (double)winMoves / winSt : 0,
         G.val[s0] == 1 ? "VINCE chi inizia" : G.val[s0] == -1 ? "vince il SECONDO" : "INFINITO (nessuno forza la vittoria)", G.dist[s0], n2, sh2.size(), pur(sh2), pur(sh2b));
  // prime mosse vincenti
  int nw = 0, tot = 0; for (int e = G.off[s0]; e < G.off[s0 + 1]; e++) { tot++; int t = G.succ[e]; if (t == -2 || (t >= 0 && G.val[t] == -1)) nw++; }
  printf("  prime mosse %d, vincenti %d\n", tot, nw);
}

// ---------------- agenti e simulazione ----------------
mt19937_64 rng(1);
int rnd(int n) { return rng() % n; }
// alpha-beta a profondità d su (stato del grafo): valore dal punto di vista di chi muove; 0 = ignoto
int ab(int s, int d, int a, int b) {
  if (d == 0) return 0;
  int best = -1000;
  for (int e = G.off[s]; e < G.off[s + 1]; e++) {
    int t = G.succ[e]; int v;
    if (t == -2) v = 100 + d; else v = -ab(t, d - 1, -b, -a);
    best = max(best, v); a = max(a, v); if (a >= b) break;
  }
  if (G.off[s] == G.off[s + 1]) return -100 - d;
  return best;
}
int pick(int s, const string& ag) {
  int b0 = G.off[s], b1 = G.off[s + 1]; int nb = b1 - b0;
  if (nb == 0) return -1;
  auto succ = [&](int e) { return G.succ[e]; };
  if (ag == "rand") return b0 + rnd(nb);
  double eps = 0; int depth = 0;
  if (ag.rfind("eps", 0) == 0) eps = atof(ag.c_str() + 3);
  if (ag.rfind("ab", 0) == 0) depth = atoi(ag.c_str() + 2);
  if (depth) {
    vector<int> sc(nb); int bv = -10000;
    for (int k = 0; k < nb; k++) { int t = succ(b0 + k); sc[k] = t == -2 ? 1000 : -ab(t, depth - 1, -10000, 10000); bv = max(bv, sc[k]); }
    vector<int> c; for (int k = 0; k < nb; k++) if (sc[k] == bv) c.push_back(k);
    return b0 + c[rnd(c.size())];
  }
  if (eps > 0 && uniform_real_distribution<double>(0, 1)(rng) < eps) return b0 + rnd(nb);
  // perfetto: vince prima che può; se perde allunga; se infinito tiene l'infinito
  vector<int> win, draw, lose; int bw = 1 << 30, bl = -1;
  for (int k = 0; k < nb; k++) { int t = succ(b0 + k); if (t == -2) { win.push_back(k); bw = -1; continue; } if (G.val[t] == -1) { if (bw != -1) win.push_back(k); } else if (G.val[t] == 0) draw.push_back(k); else lose.push_back(k); }
  if (!win.empty()) return b0 + win[rnd(win.size())];
  if (!draw.empty()) return b0 + draw[rnd(draw.size())];
  for (int k : lose) bl = max(bl, G.dist[succ(b0 + k)]);
  vector<int> c; for (int k : lose) if (G.dist[succ(b0 + k)] == bl) c.push_back(k);
  return b0 + c[rnd(c.size())];
}
void play(const string& A, const string& B, int games, int cap) {
  int winsA = 0, startW = 0, draws = 0; long long plies = 0; long long errs[2] = {0, 0}, winPos[2] = {0, 0};
  long long errOpen[5] = {0}, plyB[5] = {0};
  for (int g = 0; g < games; g++) {
    rng.seed(1000 + g);
    bool aFirst = g % 2 == 0; int who = aFirst ? 0 : 1; int s = 0, res = -1;
    for (int ply = 0; ply < cap; ply++) {
      const string& ag = who == 0 ? A : B;
      int e = pick(s, ag);
      Pos p; unkey(G.pos[s], p); int bk = (inOpening(p) || building(p)) ? 0 : min(openLinksH(p), 4);
      plyB[bk]++;
      if (G.val[s] == 1) { winPos[who]++; int t = e < 0 ? 0 : G.succ[e]; if (!(t == -2 || (t >= 0 && G.val[t] == -1))) { errs[who]++; errOpen[bk]++; } }
      plies++;
      if (e < 0) { res = 1 - who; break; }
      int t = G.succ[e];
      if (t == -2) { res = who; break; }
      s = t; who = 1 - who;
    }
    if (res < 0) draws++; else { if (res == 0) winsA++; if (res == (aFirst ? 0 : 1)) startW++; }
  }
  long long te = 0; for (int b = 0; b < 5; b++) te += errOpen[b];
  printf("  %s vs %s: A %.3f, chi inizia %.3f, patte (oltre %d mezzi turni) %.1f%%, mezzi turni medi %.1f, errori A %.1f%% B %.1f%% | errori per fase: apertura %.0f%%, 1-2 aperti %.0f%%, 3 aperti %.0f%%, 4+ %.0f%%\n",
         A.c_str(), B.c_str(), (double)winsA / games, (double)startW / max(1, games - draws), cap, 100.0 * draws / games, (double)plies / games,
         100.0 * errs[0] / max(1LL, winPos[0]), 100.0 * errs[1] / max(1LL, winPos[1]),
         100.0 * errOpen[0] / max(1LL, te), 100.0 * (errOpen[1] + errOpen[2]) / max(1LL, te), 100.0 * errOpen[3] / max(1LL, te), 100.0 * errOpen[4] / max(1LL, te));
}

int main(int argc, char** argv) {
  N = atoi(argv[1]); FL = atoi(argv[2]);
  G.MK = 1; for (int i = 0; i < N; i++) G.MK *= 24; // 6^N * 4^N
  build(); retro(); stats();
  for (int i = 3; i + 2 < argc; i += 3) play(argv[i], argv[i + 1], atoi(argv[i + 2]), 600);
}
