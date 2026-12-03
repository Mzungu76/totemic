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
St rootSt(int sm, int first) { St s; memset(&s, 0, sizeof s); s.sl = s.an = -1; s.sm = sm; s.first = first; if (MODE == 3) { s.uM = KA >= 0 ? KA : K; s.uO = KB >= 0 ? KB : K; } return s; }
int rootId(int sm, int first) { auto it = id.find(key(rootSt(sm, first))); if (it == id.end()) { fprintf(stderr, "radice mancante\n"); exit(1); } return it->second; }

// ===================== bot "umani" =====================
// Livelli: vista (profondita'), distrazioni (vista ridotta a 1: vede solo le proprie vittorie immediate), attenzione agli effetti
// (se manca, nel turno non considera gli effetti, ne' propri ne' avversari), schemi di finale imparati (forma dei collegamenti aperti +
// effetti rimasti -> esito piu' frequente), gusto per il "progresso" (a parita' chiude collegamenti), risparmio degli effetti (a parita' muove).
struct Lv { const char* name; int d; double lapse, attn; int know; double prog; int conserve; double noise; double br; };
Lv LV[] = {
  {"neofita", 2, 0.30, 0.50, 0, 0.7, 0, 0.05, 0.70},
  {"medio",   3, 0.10, 0.85, 1, 0.3, 1, 0.02, 0.90},
  {"esperto", 4, 0.03, 1.00, 2, 0.0, 1, 0.00, 0.97},
  {"oracolo", 0, 0, 1, 0, 0, 0, 0, 1.0},
};
const int NL = 4;
// schemi: chiave della forma -> conteggi esito per chi muove
unordered_map<u64, array<int, 2>> pat;
u64 shapeKey(const St& s) {
  u64 k = 0; int ol = 0;
  for (int x = 0; x < N; x++) if (!linkClosed(s.o, x)) { ol++; k = k * 8 + m6((x ? s.o[x - 1] : 0) - s.o[x]); }
  k = k * 8 + ol; k = (((k * 4 + s.uM) * 4 + s.uO) * 2 + s.rM) * 2 + s.rO;
  if (MODE) k = k * 2 + (__builtin_popcount(s.sm) == N); // nessun animale libero
  return k;
}
inline bool patEligible(const St& s, int maxOl) { return s.op && s.sl < 0 && s.an < 0 && openLinks(s) <= maxOl; }
void buildPat() {
  int S = keys.size();
  for (int i = 0; i < S; i++) { St s; unkey(keys[i], s); if (!patEligible(s, 2)) continue; pat[shapeKey(s)][val[i] == 1 ? 0 : 1]++; }
  long pu[3] = {0}, t[3] = {0};
  for (int i = 0; i < S; i++) { St s; unkey(keys[i], s); if (!patEligible(s, 2)) continue; int ol = openLinks(s); auto& a = pat[shapeKey(s)];
    bool guessWin = a[0] >= a[1]; t[ol]++; if (guessWin == (val[i] == 1)) pu[ol]++; }
  printf("  SCHEMI: forme %zu | affidabilita' dello schema imparato: 1 aperto %.1f%%, 2 aperti %.1f%%\n", pat.size(), 100.0 * pu[1] / max(1L, t[1]), 100.0 * pu[2] / max(1L, t[2]));
}
inline int patVal(const St& s) { auto it = pat.find(shapeKey(s)); if (it == pat.end()) return 0; return it->second[0] >= it->second[1] ? 50 : -50; }

struct Ctx { int know; bool attn; double br; };
inline bool isFx(int e) { return skind[e] == 2 || skind[e] == 3; }
int abH(int s, int d, int a, int b, const Ctx& c) {
  if (off[s] == off[s + 1]) return -100 - d;
  if (d == 0) { if (c.know) { St x; unkey(keys[s], x); if (patEligible(x, c.know)) return patVal(x); } return 0; }
  bool anyNon = false; if (!c.attn) for (int e = off[s]; e < off[s + 1]; e++) if (!isFx(e)) { anyNon = true; break; }
  int best = -1000;
  for (int e = off[s]; e < off[s + 1]; e++) {
    if (!c.attn && anyNon && isFx(e)) continue;
    if (c.br < 1 && best > -1000 && uniform_real_distribution<double>(0, 1)(rng) > c.br) continue;
    int t = succ[e]; int v = t == -2 ? 100 + d : t == -3 ? -100 - d : -abH(t, d - 1, -b, -a, c);
    best = max(best, v); a = max(a, v); if (a >= b) break;
  }
  return best;
}
int closedAfter(int t) { if (t < 0) return N; St x; unkey(keys[t], x); return N - openLinks(x); }
struct Dec { int e; int bestScore, worstScore; bool perceived; };
Dec pickH(int s, int lv) {
  Dec D{-1, 0, 0, false};
  int b0 = off[s], nb = off[s + 1] - b0; if (!nb) return D;
  const Lv& L = LV[lv];
  if (lv == 3) { // oracolo: perfetto
    vector<int> win, lose; int bw = 1 << 30, bl = -2;
    for (int k = 0; k < nb; k++) { int t = succ[b0 + k]; int w = t == -2 ? 1 : t == -3 ? -1 : -val[t]; int dd = t < 0 ? 0 : dist[t];
      if (w > 0) { if (dd < bw) { bw = dd; win.clear(); } if (dd == bw) win.push_back(k); } else { if (dd > bl) { bl = dd; lose.clear(); } if (dd == bl) lose.push_back(k); } }
    D.e = b0 + (!win.empty() ? win[rnd(win.size())] : lose[rnd(lose.size())]); D.bestScore = win.empty() ? -100 : 100; D.perceived = !win.empty() && !lose.empty(); return D;
  }
  uniform_real_distribution<double> U(0, 1);
  if (U(rng) < L.noise) { D.e = b0 + rnd(nb); return D; }
  int depth = U(rng) < L.lapse ? 1 : L.d;
  Ctx c{L.know, U(rng) < L.attn, L.br};
  bool anyNon = false; for (int k = 0; k < nb; k++) if (!isFx(b0 + k)) anyNon = true;
  vector<int> cand, sc; int bv = -10000, wv = 10000;
  for (int k = 0; k < nb; k++) {
    int e = b0 + k; if (!c.attn && anyNon && isFx(e)) continue;
    if (L.br < 1 && !cand.empty() && U(rng) > L.br) continue;
    int t = succ[e]; int v = t == -2 ? 1000 : t == -3 ? -1000 : -abH(t, depth - 1, -10000, 10000, c);
    cand.push_back(e); sc.push_back(v); bv = max(bv, v); wv = min(wv, v);
  }
  D.bestScore = bv; D.worstScore = wv; D.perceived = bv != wv;
  vector<int> tie; for (size_t k = 0; k < cand.size(); k++) if (sc[k] == bv) tie.push_back(cand[k]);
  if (tie.size() > 1 && L.conserve) { vector<int> t2; for (int e : tie) if (!isFx(e)) t2.push_back(e); if (!t2.empty()) tie = t2; }
  if (tie.size() > 1 && U(rng) < L.prog) { int mx = -1; for (int e : tie) mx = max(mx, closedAfter(succ[e])); vector<int> t2; for (int e : tie) if (closedAfter(succ[e]) == mx) t2.push_back(e); tie = t2; }
  D.e = tie[rnd(tie.size())]; return D;
}

// ---------- statistiche ----------
inline int phaseOf(const St& s) { if (!s.op) return 0; return openLinks(s) >= 3 ? 1 : 2; }
const char* PH[3] = {"apertura", "medio", "finale"};
struct LvStat { long dec[3], stakes[3], perc[3], percStakes[3], inWin[3], err[3], errStakes[3], fxUsed[3], visErr[3], deepErr[3]; };
LvStat LS[NL];
inline bool winMove(int e) { int t = succ[e]; return t == -2 || (t >= 0 && val[t] == -1); }
struct GameRes { int winner; long plies; };
struct PairStat {
  long games = 0, aWins = 0, startWins = 0, plies = 0, flips[3] = {0}, decisive[3] = {0}, decisiveLv[NL] = {0}, comebackMid = 0, comebackEnd = 0, reachMid = 0, reachEnd = 0;
  long sawWin = 0, sawWinPl = 0, sawEarly = 0, loserSurprise = 0, fxTwist = 0, fxByLoser = 0, fxSave = 0, fxTot = 0, fxEnd = 0, endWithFx = 0;
  long visFlip = 0, deepFlip = 0, flipsTot = 0, afterDec = 0, decGames = 0, decLate = 0, decEarly = 0;
  unordered_map<u64, int> pre;
};
void giro(int startState, int lvA, int lvB, int starterIsA, PairStat& P, int& winnerIsA) {
  int s = startState; int who = starterIsA ? 0 : 1; // 0 = A
  int lv[2] = {lvA, lvB};
  int lastFlipPh = -1, lastFlipLv = -1; long lastFlipPly = -1; int firstSaw[2] = {-1, -1}, firstLostSaw[2] = {-1, -1};
  int winAtMid = -1, winAtEnd = -1; bool prevFx = false; int prevFxBy = -1; bool prevFxByLoser = false;
  u64 prefix = 1469598103934665603ULL; int res = -1; long ply = 0; long fxUsedBy[2] = {0, 0}; bool fxLosing[2] = {false, false};
  bool endSeen = false;
  for (ply = 0; ply < 3000; ply++) {
    St st; unkey(keys[s], st); int ph = phaseOf(st);
    int winnerNow = val[s] == 1 ? who : 1 - who;
    if (ph >= 1 && winAtMid < 0) { winAtMid = winnerNow; P.reachMid++; }
    if (ph == 2 && winAtEnd < 0) { winAtEnd = winnerNow; P.reachEnd++; if (effFor(st, true) || effFor(st, false)) P.endWithFx++; }
    Dec D = pickH(s, lv[who]);
    int e = D.e;
    if (e < 0) { res = 1 - who; break; }
    // percezione della decisione
    LvStat& L = LS[lv[who]];
    bool hasW = false, hasL = false; for (int x = off[s]; x < off[s + 1]; x++) { if (winMove(x)) hasW = true; else hasL = true; }
    bool stakes = hasW && hasL;
    L.dec[ph]++; if (stakes) L.stakes[ph]++; if (D.perceived) L.perc[ph]++; if (stakes && D.perceived) L.percStakes[ph]++;
    if (D.bestScore >= 100 && firstSaw[who] < 0) firstSaw[who] = ply;
    if (D.bestScore <= -100 && firstLostSaw[who] < 0) firstLostSaw[who] = ply;
    if (val[s] == 1) {
      L.inWin[ph]++;
      if (!winMove(e)) { // ribaltone
        L.err[ph]++; if (stakes) L.errStakes[ph]++;
        P.flips[ph]++; P.flipsTot++; lastFlipPh = ph; lastFlipLv = lv[who]; lastFlipPly = ply;
        int t = succ[e]; int dd = t >= 0 ? dist[t] : 0; if (dd <= 3) { P.visFlip++; L.visErr[ph]++; } else if (dd >= 8) { P.deepFlip++; L.deepErr[ph]++; }
        if (prevFx && prevFxByLoser) P.fxTwist++;
      }
    }
    if (isFx(e)) { L.fxUsed[ph]++; P.fxTot++; if (ph == 2) P.fxEnd++; fxUsedBy[who]++; if (val[s] == -1) { P.fxByLoser++; fxLosing[who] = true; } }
    prevFx = isFx(e); prevFxByLoser = isFx(e) && val[s] == -1;
    if (ply < 8) prefix = (prefix ^ (u64)(e - off[s] + 1)) * 1099511628211ULL;
    int t = succ[e]; if (t == -2) { res = who; break; } if (t == -3) { res = 1 - who; break; }
    s = t; who ^= 1;
  }
  if (res < 0) res = 0;
  P.plies += ply + 1;
  if (lastFlipPh >= 0) { P.decisive[lastFlipPh]++; P.decisiveLv[lastFlipLv]++; long a = ply - lastFlipPly; P.afterDec += a; P.decGames++; if (a <= 2) P.decLate++; if (a >= 8) P.decEarly++; }
  if (winAtMid >= 0 && winAtMid != res) P.comebackMid++;
  if (winAtEnd >= 0 && winAtEnd != res) P.comebackEnd++;
  if (firstSaw[res] >= 0) { P.sawWin++; long pl = ply - firstSaw[res]; P.sawWinPl += pl; if (pl >= 6) P.sawEarly++; }
  { int lo = 1 - res; if (firstLostSaw[lo] < 0 || ply - firstLostSaw[lo] <= 1) P.loserSurprise++; }
  if (fxLosing[res]) P.fxSave++;
  P.pre[prefix]++;
  winnerIsA = res == 0;
}
int ROOT1, ROOTN;
void pairing(int a, int b, int games) {
  PairStat P;
  for (int g = 0; g < games; g++) {
    rng.seed(777 + g * 31 + a * 7 + b); int wA; giro(ROOT1, a, b, g % 2 == 0, P, wA); P.games++; if (wA) P.aWins++; if (wA == (g % 2 == 0)) P.startWins++;
  }
  double G = P.games;
  printf("GIRO %s vs %s: vince %s %.1f%%, chi inizia %.1f%%, mezzi turni %.1f, varieta' (prime 8 mosse diverse) %.0f%% | ribaltoni/partita: apertura %.2f medio %.2f finale %.2f | fase decisiva: apertura %.0f%% medio %.0f%% finale %.0f%% | rimonte: dal medio %.0f%% dal finale %.0f%% | controllo: vincitore vede la vittoria %.0f%% (in anticipo di %.1f mezzi turni, >=6: %.0f%%), sconfitta a sorpresa %.0f%% | dopo l'ultimo ribaltone %.1f mezzi turni (in volata <=2: %.0f%%, decisa presto >=8: %.0f%%) | ribaltoni visibili (<=3) %.0f%% profondi (>=8) %.0f%% | effetti/giro %.2f di cui finale %.2f, finale con effetti %.0f%%, effetti di chi sta perdendo %.2f, ribaltone subito dopo un effetto di chi perdeva %.2f/giro, vince chi ha usato effetti da sotto %.0f%%\n",
    LV[a].name, LV[b].name, LV[a].name, 100 * P.aWins / G, 100 * P.startWins / G, P.plies / G, 100.0 * P.pre.size() / G,
    P.flips[0] / G, P.flips[1] / G, P.flips[2] / G,
    100.0 * P.decisive[0] / max(1L, P.decisive[0] + P.decisive[1] + P.decisive[2]), 100.0 * P.decisive[1] / max(1L, P.decisive[0] + P.decisive[1] + P.decisive[2]), 100.0 * P.decisive[2] / max(1L, P.decisive[0] + P.decisive[1] + P.decisive[2]),
    100.0 * P.comebackMid / max(1L, P.reachMid), 100.0 * P.comebackEnd / max(1L, P.reachEnd),
    100.0 * P.sawWin / G, (double)P.sawWinPl / max(1L, P.sawWin), 100.0 * P.sawEarly / G, 100.0 * P.loserSurprise / G, (double)P.afterDec / max(1L, P.decGames), 100.0 * P.decLate / max(1L, P.decGames), 100.0 * P.decEarly / max(1L, P.decGames),
    100.0 * P.visFlip / max(1L, P.flipsTot), 100.0 * P.deepFlip / max(1L, P.flipsTot),
    P.fxTot / G, P.fxEnd / G, 100.0 * P.endWithFx / max(1L, P.reachEnd), P.fxByLoser / G, P.fxTwist / G, 100.0 * P.fxSave / G);
  fflush(stdout);
}
void matchH(int a, int b, int games) {
  long aw = 0; PairStat P;
  for (int g = 0; g < games; g++) {
    rng.seed(99991 + g * 17 + a * 5 + b); int pts[2] = {0, 0}; int starterA = g % 2 == 0; int gi = 1;
    while (pts[0] < 2 && pts[1] < 2) { int wA; giro(gi == 1 ? ROOT1 : ROOTN, a, b, starterA, P, wA); pts[wA ? 0 : 1]++; starterA = !wA; gi++; }
    if (pts[0] == 2) aw++;
  }
  printf("TREGIRI %s vs %s: vince %s %.1f%%\n", LV[a].name, LV[b].name, LV[a].name, 100.0 * aw / games); fflush(stdout);
}
void levelReport() {
  for (int l = 0; l < NL; l++) {
    LvStat& L = LS[l]; printf("LIVELLO %s:", LV[l].name);
    for (int p = 0; p < 3; p++)
      printf(" | %s: decisioni %ld, con posta in gioco %.0f%%, percepite %.0f%%, posta percepita %.0f%%, errori da posizione vinta %.1f%% (sulle decisioni con posta %.1f%%), effetti %.2f%%, errori profondi (>=8) %.0f%% visibili (<=3) %.0f%%",
        PH[p], L.dec[p], 100.0 * L.stakes[p] / max(1L, L.dec[p]), 100.0 * L.perc[p] / max(1L, L.dec[p]), 100.0 * L.percStakes[p] / max(1L, L.stakes[p]),
        100.0 * L.err[p] / max(1L, L.inWin[p]), 100.0 * L.errStakes[p] / max(1L, L.stakes[p]), 100.0 * L.fxUsed[p] / max(1L, L.dec[p]), 100.0 * L.deepErr[p] / max(1L, L.err[p]), 100.0 * L.visErr[p] / max(1L, L.err[p]));
    printf("\n");
  }
}
int main(int argc, char** argv) {
  N = atoi(argv[1]); if (getenv("MODE")) MODE = atoi(getenv("MODE")); if (getenv("K")) K = atoi(getenv("K")); if (getenv("NOOPEN")) NOOPEN = atoi(getenv("NOOPEN"));
  RESET = 1;
  for (int l = 0; l < 3; l++) { char nm[8]; sprintf(nm, "LV%d", l); if (const char* v = getenv(nm)) { Lv& L = LV[l]; sscanf(v, "%d,%lf,%lf,%d,%lf,%d,%lf,%lf", &L.d, &L.lapse, &L.attn, &L.know, &L.prog, &L.conserve, &L.noise, &L.br); } }
  for (int l = 0; l < 3; l++) printf("  BOT %s: vista %d, distrazioni %.2f, attenzione effetti %.2f, schemi fino a %d aperti, progresso %.1f, risparmio %d, mossa a caso %.2f, mosse considerate %.2f\n", LV[l].name, LV[l].d, LV[l].lapse, LV[l].attn, LV[l].know, LV[l].prog, LV[l].conserve, LV[l].noise, LV[l].br); int games = argc > 2 ? atoi(argv[2]) : 200; int mgames = argc > 3 ? atoi(argv[3]) : 100;
  vector<St> roots; roots.push_back(rootSt(0, 1)); roots.push_back(rootSt(0, 0));
  build(roots); retro(); stats(); buildPat();
  ROOT1 = rootId(0, 1); ROOTN = rootId(0, 0);
  const char* only = getenv("ONLY");
  for (int a = 0; a < NL; a++) for (int b = 0; b < NL; b++) {
    if (a == 3 && b == 3) continue; if ((a == 3 || b == 3) && a != 2 && b != 2) continue;
    if (only && !strchr(only, '0' + a * 4 + b) ) continue;
    pairing(a, b, games);
  }
  levelReport();
  for (int a = 0; a < 3; a++) for (int b = a + 1; b < 3; b++) matchH(b, a, mgames);
  matchH(3, 2, mgames);
}
