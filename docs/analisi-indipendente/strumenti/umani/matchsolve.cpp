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
  k = k * 2 + s.op; k = k * 2 + s.first; k = ((((k * 5 + s.uM) * 5 + s.uO) * 2 + s.rM) * 2 + s.rO);
  return k;
}
void unkey(u64 k, St& s) {
  s.rO = k % 2; k /= 2; s.rM = k % 2; k /= 2; s.uO = k % 5; k /= 5; s.uM = k % 5; k /= 5;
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

// ================= solutore esatto della partita a Tre giri con gettoni che passano da un giro all'altro =================
// Nodo = posizione del giro + punti (miei, suoi) dal punto di vista di chi muove + "nodo ponte" (chi ha perso il giro per il Sonno o
// per la Rabbia ricomincia lui: l'avversario "passa" una volta). Animali liberi a ogni giro; gettoni K a testa per tutta la partita.
// CARRY=0: gettoni ricaricati a ogni giro (per confronto).
int CARRY = 1;
vector<u64> keys; unordered_map<u64, int> id;
vector<int> off, succ; vector<signed char> etype; // etype: 0 normale, 1 chi muove vince il giro, 2 chi muove perde il giro
vector<signed char> mval, gval; vector<int> mdist, gdist;
u64 nkey(const St& g, int mp, int op, int dm) { return ((key(g) * 2 + mp) * 2 + op) * 2 + dm; }
void nunkey(u64 k, St& g, int& mp, int& op, int& dm) { dm = k & 1; k >>= 1; op = k & 1; k >>= 1; mp = k & 1; k >>= 1; unkey(k, g); }
int getId(u64 k) { auto it = id.find(k); if (it != id.end()) return it->second; int i = keys.size(); id[k] = i; keys.push_back(k); return i; }
St mkRoot(int tm, int to) { St r; memset(&r, 0, sizeof r); r.sl = r.an = -1; r.uM = tm; r.uO = to; return r; }
int REF = 0, CAP = 99, TB = 0; const u64 DKEY = ~0ULL; int DID = -1;
int tokFresh(int t) { return CARRY ? t : K; }
int tokNx(int t, int a, int b) { return !CARRY ? K : (a == 1 && b == 1) ? min(t + REF, CAP) : t; }
void build(u64 root) {
  getId(root); off.push_back(0);
  for (size_t i = 0; i < keys.size(); i++) {
    St g; int mp, op, dm; nunkey(keys[i], g, mp, op, dm);
    if (keys[i] == DKEY) { succ.push_back(i); etype.push_back(0); off.push_back(succ.size()); continue; }
    if (dm) { St r = mkRoot(g.uO, g.uM); succ.push_back(getId(nkey(r, op, mp, 0))); etype.push_back(0); off.push_back(succ.size()); continue; }
    int cnt = 0;
    auto loseGiro = [&](int myTok, int oppTok) { // chi muove perde il giro
      if (op + 1 == 2) { succ.push_back(-3); etype.push_back(2); return; }
      if (TB && op == 0 && mp == 1) { // 1-1 dopo il 2o giro: vince chi ha usato meno effetti (= ha piu' gettoni)
        if (myTok != oppTok) { succ.push_back(myTok > oppTok ? -2 : -3); etype.push_back(2); return; }
        if (TB == 2) { succ.push_back(getId(DKEY)); etype.push_back(2); return; } }
      St r = mkRoot(tokNx(oppTok, op + 1, mp), tokNx(myTok, op + 1, mp)); succ.push_back(getId(nkey(r, op + 1, mp, 1))); etype.push_back(2);
    };
    gen(g, [&](St n, int kind, int win) {
      cnt++;
      if (win > 0) { // n ha gia' i gettoni scambiati: n.uM = avversario
        if (mp + 1 == 2) { succ.push_back(-2); etype.push_back(1); return; }
        if (TB && op == 1 && mp == 0) { if (n.uO != n.uM) { succ.push_back(n.uO > n.uM ? -2 : -3); etype.push_back(1); return; }
          if (TB == 2) { succ.push_back(getId(DKEY)); etype.push_back(1); return; } }
        St r = mkRoot(tokNx(n.uM, op, mp + 1), tokNx(n.uO, op, mp + 1)); succ.push_back(getId(nkey(r, op, mp + 1, 0))); etype.push_back(1); return;
      }
      if (win < 0) { loseGiro(n.uO, n.uM); return; }
      succ.push_back(getId(nkey(n, op, mp, 0))); etype.push_back(0);
    });
    if (!cnt) loseGiro(g.uM, g.uO); // bloccato dalla Rabbia
    off.push_back(succ.size());
  }
}
// retro generico: giro=1 tratta la fine del giro come fine della partita
void retro(bool giro, vector<signed char>& val, vector<int>& dist) {
  int S = keys.size(); val.assign(S, 0); dist.assign(S, 0);
  auto term = [&](int e) -> int { if (giro && etype[e]) return etype[e] == 1 ? 1 : -1; if (succ[e] == -2) return 1; if (succ[e] == -3) return -1; if (giro && etype[e]) return etype[e] == 1 ? 1 : -1; return 0; };
  vector<int> cnt(S), poff(S + 1, 0);
  for (int i = 0; i < S; i++) for (int e = off[i]; e < off[i + 1]; e++) if (!term(e)) poff[succ[e] + 1]++;
  for (int i = 0; i < S; i++) poff[i + 1] += poff[i];
  vector<int> pred(poff[S]); { vector<int> fill(poff.begin(), poff.end() - 1); for (int i = 0; i < S; i++) for (int e = off[i]; e < off[i + 1]; e++) if (!term(e)) pred[fill[succ[e]]++] = i; }
  vector<int> q; q.reserve(S);
  for (int i = 0; i < S; i++) {
    bool w = false; cnt[i] = 0; bool allLose = true;
    for (int e = off[i]; e < off[i + 1]; e++) { int t = term(e); if (t == 1) w = true; if (!t) { cnt[i]++; allLose = false; } }
    if (w) { val[i] = 1; dist[i] = 1; q.push_back(i); } else if (allLose) { val[i] = -1; dist[i] = 1; q.push_back(i); }
  }
  for (size_t h = 0; h < q.size(); h++) {
    int s = q[h];
    for (int k = poff[s]; k < poff[s + 1]; k++) { int p = pred[k]; if (val[p]) continue;
      if (val[s] == -1) { val[p] = 1; dist[p] = dist[s] + 1; q.push_back(p); } else if (--cnt[p] == 0) { val[p] = -1; dist[p] = dist[s] + 1; q.push_back(p); } }
  }
}
mt19937_64 rng(1);
// valore di una mossa per chi muove: +1 vince, -1 perde
int mv(int e, const vector<signed char>& val, bool giro) { int t = succ[e]; if (giro && etype[e]) return etype[e] == 1 ? 1 : -1; if (t == -2) return 1; if (t == -3) return -1; if (giro && etype[e]) return etype[e] == 1 ? 1 : -1; return -val[t]; }
int dd(int e, const vector<int>& dist, bool giro) { int t = succ[e]; if (t < 0 || (giro && etype[e])) return 0; return dist[t]; }
int pickP(int s, bool giro) {
  const auto& val = giro ? gval : mval; const auto& dist = giro ? gdist : mdist;
  vector<int> w, l, dr; int bw = 1 << 30, bl = -1;
  for (int e = off[s]; e < off[s + 1]; e++) { int v = mv(e, val, giro), d = dd(e, dist, giro);
    if (v > 0) { if (d < bw) { bw = d; w.clear(); } if (d == bw) w.push_back(e); } else if (v == 0) dr.push_back(e); else { if (d > bl) { bl = d; l.clear(); } if (d == bl) l.push_back(e); } }
  auto& c = !w.empty() ? w : !dr.empty() ? dr : l; return c[rng() % c.size()];
}
int main(int argc, char** argv) {
  N = atoi(argv[1]); MODE = 3; NOOPEN = 1; RESET = 1; K = getenv("K") ? atoi(getenv("K")) : 3; if (getenv("CARRY")) CARRY = atoi(getenv("CARRY")); if (getenv("REFILL")) REF = atoi(getenv("REFILL")); CAP = getenv("CAP") ? atoi(getenv("CAP")) : K; if (getenv("TB")) TB = atoi(getenv("TB"));
  St r0 = mkRoot(K, K); r0.first = 1; build(nkey(r0, 0, 0, 0));
  retro(false, mval, mdist); retro(true, gval, gdist);
  int S = keys.size(); long nd = 0; for (int i = 0; i < S; i++) if (!mval[i]) nd++; { auto it = id.find(DKEY); if (it != id.end()) DID = it->second; }
  printf("n=%d K=%d CARRY=%d REFILL=%d CAP=%d TB=%d: stati della partita %d (indecisi %ld) | partita: %s (%d mezzi turni) | primo giro da solo: %s\n", N, K, CARRY, REF, CAP, TB, S, nd,
    mval[0] == 1 ? "VINCE chi inizia il 1o giro" : mval[0] == -1 ? "vince chi risponde" : "PATTA", mdist[0], gval[0] == 1 ? "vince chi inizia" : "vince chi risponde");
  // dove la partita chiede altro rispetto al giro
  long n[4] = {0}, diff[4] = {0}, trap[4] = {0}, both[4] = {0}, sacr[4] = {0}, gw[4] = {0};
  for (int i = 0; i < S; i++) {
    if (keys[i] == DKEY) continue; St g; int mp, op, dm; nunkey(keys[i], g, mp, op, dm); if (dm || !g.op) continue; int pc = mp * 2 + op; n[pc]++;
    if (mval[i] != gval[i]) diff[pc]++;
    if (gval[i] == 1) { gw[pc]++; bool mw = false, tr = false; for (int e = off[i]; e < off[i + 1]; e++) { bool gok = mv(e, gval, true) > 0, mok = mv(e, mval, false) > 0; if (mok) mw = true; if (gok && !mok) tr = true; }
      if (mw) { both[pc]++; if (tr) trap[pc]++; } }
    if (gval[i] == -1 && mval[i] == 1) sacr[pc]++;
  }
  const char* PN[4] = {"0-0", "0-1", "1-0", "1-1"};
  for (int pc = 0; pc < 4; pc++) printf("  punti %s (chi muove-altro), dopo l'apertura: posizioni %ld | esito del giro diverso dall'esito della partita %.1f%% | giro vinto e partita vinta: c'e' una mossa che vince il giro ma perde la partita %.1f%% | giro perso ma partita vinta %.1f%%\n",
    PN[pc], n[pc], 100.0 * diff[pc] / max(1L, n[pc]), 100.0 * trap[pc] / max(1L, both[pc]), 100.0 * sacr[pc] / max(1L, n[pc]));
  // simulazioni: P = perfetto nella partita, G = perfetto solo nel giro (spende quando serve al giro)
  auto sim = [&](bool aMatch, bool bMatch, const char* lab) {
    long aw = 0, games = 400, giri = 0, tokAt[4][2] = {{0}}, cntAt[4] = {0}, draws = 0, byTok = 0, g2upset = 0, tokEndDiff = 0;
    for (int gm = 0; gm < games; gm++) {
      rng.seed(100 + gm); int s = 0, who = gm % 2, res = -1, gi = 0; // who 0 = A
      for (int ply = 0; ply < 20000; ply++) {
        if (s == DID) { res = 2; break; }
        St g; int mp, op, dm; nunkey(keys[s], g, mp, op, dm);
        if (!dm && !g.op && !g.sm && g.sl < 0 && g.an < 0) { bool z = true; for (int i = 0; i < N; i++) if (g.o[i]) z = false;
          if (z) { gi++; int k = min(gi, 3); cntAt[k]++; tokAt[k][who] += g.uM; tokAt[k][1 - who] += g.uO; } }
        int e = pickP(s, who == 0 ? !aMatch : !bMatch);
        int t = succ[e];
        if (TB && ((etype[e] == 1 && op == 1 && mp == 0) || (etype[e] == 2 && op == 0 && mp == 1)) && (t < 0 || t == DID)) {
          if (t != DID) { byTok++; if ((etype[e] == 1) != (t == -2)) g2upset++; } }
        if (t == -2) { res = who; break; } if (t == -3) { res = 1 - who; break; }
        s = t; who ^= 1;
      }
      if (res == 0) aw++; if (res == 2) draws++; giri += gi;
    }
    printf("  %s: patte %.1f%%, decisa dalla regola dei gettoni %.1f%% (di cui vinta da chi ha perso il 2o giro %.1f%%) | ", lab, 100.0 * draws / games, 100.0 * byTok / games, 100.0 * g2upset / games);
    printf("%s: vince A %.1f%%, giri %.2f | gettoni a inizio giro (A/B): g1 %.2f/%.2f g2 %.2f/%.2f g3 %.2f/%.2f\n", lab, 100.0 * aw / games, (double)giri / games,
      (double)tokAt[1][0] / max(1L, cntAt[1]), (double)tokAt[1][1] / max(1L, cntAt[1]), (double)tokAt[2][0] / max(1L, cntAt[2]), (double)tokAt[2][1] / max(1L, cntAt[2]), (double)tokAt[3][0] / max(1L, cntAt[3]), (double)tokAt[3][1] / max(1L, cntAt[3]));
  };
  sim(true, false, "A perfetto nella partita, B perfetto solo nel giro");
  sim(true, true, "entrambi perfetti nella partita");
  sim(false, false, "entrambi perfetti solo nel giro");
}
