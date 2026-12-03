// Laboratorio: Sonno e Rabbia come proprieta' degli animali (un giro dei Tre giri, apertura classica a teste singole).
// Regole come in src/domain/interlock/sleep.ts (docs/effetti-archivio.md), senza Paura:
//  - un effetto si usa al posto di una mossa, non alla prima mossa della partita, uno alla volta (non mentre un altro e' attivo);
//  - ogni animale riceve al massimo un effetto (Sonno o Rabbia);
//  - Sonno: l'animale non gira e fa da muro per la sola mossa dell'avversario (sopra di lui nessun limite dal basso); se l'avversario
//    allinea tutto mentre dorme vince chi l'ha addormentato;
//  - Rabbia: se l'animale e' allineato (vicino uguale o, la base, a 0) si stacca di uno scatto; nella mossa dell'avversario nessun collegamento
//    che lo riguarda si chiude; non si usa se lo scatto lo allineerebbe ad altro; se l'avversario resta senza mosse perde;
//  - chi non ha mosse (senza Rabbia) salta il turno.
// MODE 0 = classico senza effetti; 1 = effetti degli animali (illimitati per i giocatori); 2 = un Sonno e una Rabbia per giocatore (versione 01/12).
// POOL = maschera degli animali che possono ancora ricevere un effetto (default tutti): per i giri successivi della partita.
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
using namespace std;
typedef unsigned long long u64;
int N = 4, MODE = 1, POOL = -1, K = 1, MID = 0, RESET = 0, NOOPEN = 0, KA = -1, KB = -1, WSTART = 0; // KA/KB gettoni di chi inizia il giro / dell'altro; WSTART: nei Tre giri inizia chi ha vinto il giro // MODE 3: K effetti a giocatore a giro (Sonno o Rabbia); MID: effetti solo dopo l'apertura e con piu' di 2 collegamenti aperti; RESET: animali liberi a ogni giro
inline int m6(int x) { return ((x % 6) + 6) % 6; }

struct St { int o[6]; int sm, sl, an, op, first, uM, uO, rM, rO; };
u64 key(const St& s) {
  u64 k = 0; for (int i = N - 1; i >= 0; i--) k = k * 6 + s.o[i];
  k = (k << N) | s.sm; k = k * 7 + (s.sl + 1); k = k * 7 + (s.an + 1);
  k = k * 2 + s.op; k = k * 2 + s.first; k = ((((k * 4 + s.uM) * 4 + s.uO) * 2 + s.rM) * 2 + s.rO);
  return k;
}
void unkey(u64 k, St& s) {
  s.rO = k % 2; k /= 2; s.rM = k % 2; k /= 2; s.uO = k % 4; k /= 4; s.uM = k % 4; k /= 4;
  s.first = k % 2; k /= 2; s.op = k % 2; k /= 2; s.an = (int)(k % 7) - 1; k /= 7; s.sl = (int)(k % 7) - 1; k /= 7;
  s.sm = k & ((1 << N) - 1); k >>= N; for (int i = 0; i < N; i++) { s.o[i] = k % 6; k /= 6; }
}
inline bool allZero(const int* o) { for (int i = 0; i < N; i++) if (o[i]) return false; return true; }
inline bool linkClosed(const int* o, int l) { return l == 0 ? o[0] == 0 : o[l] == o[l - 1]; }
inline bool closesAngry(const St& s, const int* o2) {
  if (s.an < 0) return false;
  for (int l = s.an; l <= s.an + 1 && l < N; l++) if (!linkClosed(s.o, l) && linkClosed(o2, l)) return true;
  return false;
}
inline bool alignedAt(const int* o, int i) { return (i > 0 && o[i - 1] == o[i]) || (i < N - 1 && o[i + 1] == o[i]) || (i == 0 && o[0] == 0); }
inline bool detachAligns(const int* o, int i) { int v = m6(o[i] + 1); return (i > 0 && o[i - 1] == v) || (i < N - 1 && o[i + 1] == v) || (i == 0 && v == 0); }

// dopo una mossa: tocca all'altro (bit dei giocatori scambiati)
St next(const St& s) { St n = s; n.first = 0; swap(n.uM, n.uO); swap(n.rM, n.rO); n.sl = -1; n.an = -1; return n; }
void fixOp(St& n) { if (!n.op) { bool all = true; for (int i = 0; i < N; i++) if (!n.o[i]) all = false; if (all) n.op = 1; } }

// kind: 0 rotazione, 1 apertura, 2 Sonno, 3 Rabbia, 4 passo. win: +1 chi muove vince subito, -1 perde subito.
template <class CB> void gen(const St& s, CB cb) {
  bool any = false;
  auto out = [&](St n, int kind, int win) { any = true; cb(n, kind, win); };
  if (!s.op) {
    for (int p = 0; p < N; p++) {
      if (p == s.sl) continue;
      for (int k = 1; s.o[p] + k <= 5; k++) {
        St n = next(s); n.o[p] = s.o[p] + k; if (closesAngry(s, n.o)) continue; fixOp(n); out(n, 1, 0);
      }
    }
  } else {
    auto scan = [&](int a, int b, bool fromBase) {
      for (int lo = a; lo < b;) {
        int v = s.o[lo], hi = lo; while (hi + 1 < b && s.o[hi + 1] == v) hi++;
        if (!(fromBase && lo == 0 && v == 0)) {
          int below = (lo == a && !fromBase) ? 99 : m6((lo == 0 ? 0 : s.o[lo - 1]) - v);
          int above = hi < b - 1 ? m6(s.o[hi + 1] - v) : 99;
          int mx = min(min(below, above), 5);
          for (int k = 1; k <= mx; k++) {
            St n = next(s); for (int j = lo; j <= hi; j++) n.o[j] = m6(s.o[j] + k);
            if (closesAngry(s, n.o)) continue;
            if (allZero(n.o)) { out(n, 0, s.sl >= 0 ? -1 : 1); continue; }
            out(n, 0, 0);
          }
        }
        lo = hi + 1;
      }
    };
    scan(0, s.sl >= 0 ? s.sl : N, true);
    if (s.sl >= 0 && s.sl < N - 1) scan(s.sl + 1, N, false);
  }
  int ol = 0; for (int l = 0; l < N; l++) if (!linkClosed(s.o, l)) ol++;
  if (MODE && !s.first && s.sl < 0 && s.an < 0 && (!MID || (s.op && ol > 2)) && (!NOOPEN || s.op)) {
    bool canS = MODE == 1 || (MODE == 2 && !s.uM) || (MODE == 3 && s.uM > 0), canR = MODE == 1 || (MODE == 2 && !s.rM) || (MODE == 3 && s.uM > 0);
    for (int i = 0; i < N; i++) {
      if (s.sm >> i & 1) continue;
      if (canS) { St n = next(s); n.sm |= 1 << i; n.sl = i; if (MODE == 2) n.uO = 1; if (MODE == 3) n.uO = s.uM - 1; out(n, 2, 0); }
      if (canR && !detachAligns(s.o, i) && !(!s.op && alignedAt(s.o, i) && s.o[i] >= 5)) {
        St n = next(s); n.sm |= 1 << i; n.an = i; if (MODE == 2) n.rO = 1; if (MODE == 3) n.uO = s.uM - 1;
        if (alignedAt(s.o, i)) n.o[i] = m6(s.o[i] + 1);
        fixOp(n); out(n, 3, 0);
      }
    }
  }
  if (!any && s.an < 0) { St n = next(s); cb(n, 4, 0); } // salta il turno: l'animale che dorme si sveglia, muove l'altro
  // con la Rabbia e nessuna mossa: nessun successore = chi deve muovere perde
}

// ---------------- grafo e analisi retrograda ----------------
vector<u64> keys; unordered_map<u64, int> id;
vector<int> off, succ; vector<signed char> skind; vector<signed char> val; vector<int> dist;
int getId(u64 k) { auto it = id.find(k); if (it != id.end()) return it->second; int i = keys.size(); id[k] = i; keys.push_back(k); return i; }
void build(const vector<St>& roots) {
  for (auto& r : roots) getId(key(r)); off.push_back(0);
  for (size_t i = 0; i < keys.size(); i++) {
    St s; unkey(keys[i], s);
    gen(s, [&](St n, int kind, int win) {
      if (win) { succ.push_back(win > 0 ? -2 : -3); skind.push_back(kind); return; }
      succ.push_back(getId(key(n))); skind.push_back(kind);
    });
    off.push_back(succ.size());
  }
}
void retro() {
  int S = keys.size(); val.assign(S, 0); dist.assign(S, 0);
  vector<int> cnt(S), poff(S + 1, 0);
  for (int i = 0; i < S; i++) for (int e = off[i]; e < off[i + 1]; e++) if (succ[e] >= 0) poff[succ[e] + 1]++;
  for (int i = 0; i < S; i++) poff[i + 1] += poff[i];
  vector<int> pred(poff[S]); vector<int> fill(poff.begin(), poff.end() - 1);
  for (int i = 0; i < S; i++) for (int e = off[i]; e < off[i + 1]; e++) if (succ[e] >= 0) pred[fill[succ[e]]++] = i;
  vector<int> q; q.reserve(S);
  for (int i = 0; i < S; i++) {
    cnt[i] = 0; bool w = false;
    for (int e = off[i]; e < off[i + 1]; e++) { if (succ[e] >= 0) cnt[i]++; if (succ[e] == -2) w = true; }
    if (w) { val[i] = 1; dist[i] = 1; q.push_back(i); } else if (!cnt[i]) { val[i] = -1; dist[i] = 1; q.push_back(i); }
  }
  for (size_t h = 0; h < q.size(); h++) {
    int s = q[h];
    for (int k = poff[s]; k < poff[s + 1]; k++) {
      int p = pred[k]; if (val[p]) continue;
      if (val[s] == -1) { val[p] = 1; dist[p] = dist[s] + 1; q.push_back(p); }
      else if (--cnt[p] == 0) { val[p] = -1; dist[p] = dist[s] + 1; q.push_back(p); }
    }
  }
}
int openLinks(const St& s) { int k = 0; for (int l = 0; l < N; l++) if (!linkClosed(s.o, l)) k++; return k; }
bool effFor(const St& s, bool me) {
  if (!MODE) return false; if (__builtin_popcount(s.sm) == N) return false;
  if (MODE == 1) return true;
  if (MODE == 2) return me ? (!s.uM || !s.rM) : (!s.uO || !s.rO);
  return me ? s.uM > 0 : s.uO > 0;
}
void stats() {
  int S = keys.size(); long w = 0, l = 0, d = 0; double br = 0;
  map<string, array<long, 3>> sh;
  for (int i = 0; i < S; i++) {
    br += off[i + 1] - off[i]; if (val[i] == 1) w++; else if (val[i] == -1) l++; else d++;
    St s; unkey(keys[i], s);
    if (s.op && s.sl < 0 && s.an < 0 && openLinks(s) == 2) {
      string k; for (int x = 0; x < N; x++) if (!linkClosed(s.o, x)) k += char('0' + m6((x ? s.o[x - 1] : 0) - s.o[x]));
      sh[k][val[i] + 1]++;
    }
  }
  long pu = 0, t = 0; for (auto& [_, a] : sh) { pu += max(a[0], max(a[1], a[2])); t += a[0] + a[1] + a[2]; }
  { double fr = 0; long nm = 0; long e2 = 0, n2 = 0;
    for (int i = 0; i < S; i++) { St x; unkey(keys[i], x); if (!x.op || x.sl >= 0 || x.an >= 0) continue; int ol = openLinks(x);
      if (ol >= 3 && val[i] == 1) { int wn = 0, tt = 0; for (int e = off[i]; e < off[i + 1]; e++) { tt++; int u = succ[e]; if (u == -2 || (u >= 0 && val[u] == -1)) wn++; } fr += (double)wn / tt; nm++; }
      if (ol == 2) { n2++; if (effFor(x, true) || effFor(x, false)) e2++; } }
    printf("  EVAL stati %d | profondita' perfetta %d | medio gioco: quota di mosse vincenti nelle posizioni vinte %.1f%% | finale a 2: purezza forma %.1f%%, stati con un effetto ancora giocabile %.1f%%\n", S, dist[0], 100.0 * fr / max(1L, nm), t ? 100.0 * pu / t : 0, 100.0 * e2 / max(1L, n2)); }
  long nomove = 0; for (int i = 0; i < S; i++) if (off[i + 1] == off[i] || (off[i + 1] - off[i] == 1 && skind[off[i]] == 4)) nomove++;
  printf("  stati senza mosse vere (salto o Rabbia che blocca): %ld\n", nomove);
  int nw = 0, tot = off[1] - off[0]; for (int e = off[0]; e < off[1]; e++) if (succ[e] == -2 || (succ[e] >= 0 && val[succ[e]] == -1)) nw++;
  printf("n=%d MODE=%d POOL=%d: stati %d, vince chi muove %.1f%%, perde %.1f%%, infinito %.1f%%, branching %.1f | partenza: %s (%d mezzi turni), prime mosse %d vincenti %d | finale a 2 aperti: purezza forma %.1f%%\n",
         N, MODE, POOL, S, 100.0 * w / S, 100.0 * l / S, 100.0 * d / S, br / S,
         val[0] == 1 ? "VINCE chi inizia" : val[0] == -1 ? "vince il SECONDO" : "INFINITO", dist[0], tot, nw, t ? 100.0 * pu / t : 0);
}

mt19937_64 rng(1);
int rnd(int n) { return rng() % n; }
int ab(int s, int d, int a, int b) {
  if (d == 0) return 0;
  if (off[s] == off[s + 1]) return -100 - d;
  int best = -1000;
  for (int e = off[s]; e < off[s + 1]; e++) { int t = succ[e]; int v = t == -2 ? 100 + d : t == -3 ? -100 - d : -ab(t, d - 1, -b, -a); best = max(best, v); a = max(a, v); if (a >= b) break; }
  return best;
}
int pick(int s, const string& ag) {
  int b0 = off[s], nb = off[s + 1] - b0; if (!nb) return -1;
  if (ag == "rand") return b0 + rnd(nb);
  if (ag.rfind("ab", 0) == 0) {
    int depth = atoi(ag.c_str() + 2); vector<int> sc(nb); int bv = -10000;
    for (int k = 0; k < nb; k++) { int t = succ[b0 + k]; sc[k] = t == -2 ? 1000 : t == -3 ? -1000 : -ab(t, depth - 1, -10000, 10000); bv = max(bv, sc[k]); }
    vector<int> c; for (int k = 0; k < nb; k++) if (sc[k] == bv) c.push_back(k); return b0 + c[rnd(c.size())];
  }
  double eps = ag.rfind("eps", 0) == 0 ? atof(ag.c_str() + 3) : 0;
  if (eps > 0 && uniform_real_distribution<double>(0, 1)(rng) < eps) return b0 + rnd(nb);
  vector<int> win, lose; int bw = 1 << 30, bl = -2;
  for (int k = 0; k < nb; k++) {
    int t = succ[b0 + k];
    int w = t == -2 ? 1 : t == -3 ? -1 : -val[t]; int dd = t < 0 ? 0 : dist[t];
    if (w > 0) { if (dd < bw) { bw = dd; win.clear(); } if (dd == bw) win.push_back(k); }
    else { if (dd > bl) { bl = dd; lose.clear(); } if (dd == bl) lose.push_back(k); }
  }
  if (!win.empty()) return b0 + win[rnd(win.size())];
  return b0 + lose[rnd(lose.size())];
}
void play(const string& A, const string& B, int games) {
  int startW = 0, aW = 0; long plies = 0, errs = 0, winPos = 0, errB[5] = {0}, wpB[5] = {0}, endAv = 0, endReach = 0, endUse = 0; long used[5] = {0}; long effLeftEnd = 0;
  for (int g = 0; g < games; g++) {
    rng.seed(1000 + g); int who = g % 2, s = 0, res = -1; bool reached = false;
    for (int ply = 0; ply < 1000; ply++) {
      int e = pick(s, who == 0 ? A : B);
      St st; unkey(keys[s], st); int bk = !st.op ? 0 : min(openLinks(st), 4);
      if (st.op && openLinks(st) <= 2 && !reached) { reached = true; endReach++; if (effFor(st, true) || effFor(st, false)) endAv++; }
      if (e >= 0 && st.op && openLinks(st) <= 2 && (skind[e] == 2 || skind[e] == 3)) endUse++;
      if (val[s] == 1) { wpB[bk]++; winPos++; int t = e < 0 ? -3 : succ[e]; if (!(t == -2 || (t >= 0 && val[t] == -1))) { errs++; errB[bk]++; } }
      plies++;
      if (e < 0) { res = 1 - who; break; }
      used[skind[e]]++;
      int t = succ[e]; if (t == -2) { res = who; break; } if (t == -3) { res = 1 - who; break; }
      if (skind[e] != 4 || true) { s = t; who ^= 1; }
    }
    St st; unkey(keys[s], st); effLeftEnd += __builtin_popcount(((1 << N) - 1) & ~st.sm);
    if (res == (g % 2)) startW++; if (res == 0) aW++;
  }
  printf("  EVALP %s vs %s: vince A %.3f | precisione nel medio gioco (3+ aperti) %.1f%% | finale raggiunto con un effetto disponibile %.1f%%, effetti giocati nel finale %.2f/giro\n", A.c_str(), B.c_str(), (double)aW / games,
    100.0 * (1 - (double)(errB[3] + errB[4]) / max(1L, wpB[3] + wpB[4])), 100.0 * endAv / max(1L, endReach), (double)endUse / games);
  long te = 0; for (int b = 0; b < 5; b++) te += errB[b];
  printf("  %s vs %s: chi inizia %.3f, mezzi turni %.1f, errori %.1f%% | errori decisivi: apertura %.0f%%, 1-2 aperti %.0f%%, 3 aperti %.0f%%, 4+ %.0f%% | per partita: Sonni %.2f, Rabbie %.2f, salti %.2f, animali ancora liberi alla fine %.2f\n",
         A.c_str(), B.c_str(), (double)startW / games, (double)plies / games, 100.0 * errs / max(1L, winPos),
         100.0 * errB[0] / max(1L, te), 100.0 * (errB[1] + errB[2]) / max(1L, te), 100.0 * errB[3] / max(1L, te), 100.0 * errB[4] / max(1L, te),
         (double)used[2] / games, (double)used[3] / games, (double)used[4] / games, (double)effLeftEnd / games);
}

St rootSt(int sm, int first) { St s; memset(&s, 0, sizeof s); s.sl = s.an = -1; s.sm = sm; s.first = first; if (MODE == 3) { s.uM = KA >= 0 ? KA : K; s.uO = KB >= 0 ? KB : K; } return s; }
int rootId(int sm, int first) { auto it = id.find(key(rootSt(sm, first))); if (it == id.end()) { fprintf(stderr, "radice mancante\n"); exit(1); } return it->second; }
void rootTable() {
  // giri successivi (senza il divieto della prima mossa): chi inizia vince? per numero di animali ancora liberi
  map<int, array<int, 3>> t;
  for (int m = 0; m < (1 << N); m++) { auto it = id.find(key(rootSt(m, 0))); if (it == id.end()) continue; t[N - __builtin_popcount(m)][val[it->second] + 1]++; }
  printf("  giro con k animali liberi, chi inizia:");
  for (auto& [k, a] : t) printf(" k=%d vince %d/perde %d;", k, a[2], a[0]);
  printf("\n");
}
void match(const string& A, const string& B, int games) {
  long aw = 0, s1w = 0, w1w = 0, giri = 0, fxUsed[4] = {0}, freeAt[4] = {0}, cnt[4] = {0}, plies = 0; long giroStarterW = 0, giroN = 0;
  for (int g = 0; g < games; g++) {
    rng.seed(5000 + g); int pts[2] = {0, 0}; int starter = g % 2, sm = 0, giro = 1, firstWinner = -1;
    while (pts[0] < 2 && pts[1] < 2) {
      int s = rootId(RESET ? 0 : sm, giro == 1 ? 1 : 0); int who = starter, res = -1, used = 0;
      freeAt[min(giro, 3)] += N - __builtin_popcount(RESET ? 0 : sm); cnt[min(giro, 3)]++;
      for (int ply = 0; ply < 2000; ply++) {
        int e = pick(s, who == 0 ? A : B); plies++;
        if (e < 0) { res = 1 - who; break; }
        if (skind[e] == 2 || skind[e] == 3) used++;
        int t = succ[e]; if (t == -2) { res = who; break; } if (t == -3) { res = 1 - who; break; }
        s = t; who ^= 1;
      }
      St st; unkey(keys[s], st); sm = st.sm;
      fxUsed[min(giro, 3)] += used; giroN++; if (res == starter) giroStarterW++;
      if (giro == 1) firstWinner = res;
      pts[res]++; starter = WSTART ? res : 1 - res; giro++;
    }
    int w = pts[0] == 2 ? 0 : 1; giri += giro - 1;
    if (w == 0) aw++; if (w == g % 2) s1w++; if (w == firstWinner) w1w++;
  }
  printf("  PARTITA %s vs %s: chi inizia il 1o giro vince la partita %.1f%%, chi vince il 1o giro vince la partita %.1f%%, chi inizia un giro lo vince %.1f%%, giri %.2f, mezzi turni %.0f | effetti usati giro1 %.2f giro2 %.2f giro3 %.2f | animali liberi a inizio giro1 %.2f giro2 %.2f giro3 %.2f\n",
    A.c_str(), B.c_str(), 100.0 * s1w / games, 100.0 * w1w / games, 100.0 * giroStarterW / giroN, (double)giri / games, (double)plies / games,
    (double)fxUsed[1] / max(1L, cnt[1]), (double)fxUsed[2] / max(1L, cnt[2]), (double)fxUsed[3] / max(1L, cnt[3]),
    (double)freeAt[1] / max(1L, cnt[1]), (double)freeAt[2] / max(1L, cnt[2]), (double)freeAt[3] / max(1L, cnt[3]));
}
int main(int argc, char** argv) {
  N = atoi(argv[1]); if (getenv("MODE")) MODE = atoi(getenv("MODE")); if (getenv("K")) K = atoi(getenv("K")); if (getenv("MID")) MID = atoi(getenv("MID")); if (getenv("RESET")) RESET = atoi(getenv("RESET")); if (getenv("NOOPEN")) NOOPEN = atoi(getenv("NOOPEN")); if (getenv("KA")) KA = atoi(getenv("KA")); if (getenv("KB")) KB = atoi(getenv("KB")); if (getenv("WSTART")) WSTART = atoi(getenv("WSTART"));
  vector<St> roots; roots.push_back(rootSt(0, 1));
  for (int m = 0; m < (1 << N); m++) if ((MODE && !RESET) || m == 0) roots.push_back(rootSt(m, 0));
  build(roots); retro(); stats(); if (MODE && !RESET) rootTable(); fflush(stdout);
  for (int i = 2; i + 2 < argc; i += 3) { if (argv[i][0] == 'M') { match(argv[i] + 1, argv[i + 1] + 1, atoi(argv[i + 2])); } else play(argv[i], argv[i + 1], atoi(argv[i + 2])); fflush(stdout); }
}
