// Solutore esatto (ricerca completa con memoria) di una Luna di MAKOKA, con esito finale configurabile:
//  - LUNA: vince chi vince la Luna (Scintilla, oppure la terza Luna della Tre Lune);
//  - L2 / L1: seconda e prima Luna della Tre Lune, dove l'esito dipende dalle Magie rimaste (tabelle V3 e V2).
// Il valore di una posizione è: chi muove vince? e tra quanti mezzi turni finisce la Luna (chi vince accorcia, chi perde allunga).
// Tutti i figli di ogni posizione sono valutati (niente tagli), quindi la memoria contiene ESATTAMENTE le posizioni raggiungibili.
#pragma once
#include "makoka.hpp"
#include <memory>
#include <functional>
#include <cstdio>

namespace mk {

struct HashMap {
  std::vector<uint64_t> keys; std::vector<uint16_t> vals; size_t mask = 0, used = 0;
  explicit HashMap(int bits = 20) { keys.assign(size_t(1) << bits, 0); vals.assign(size_t(1) << bits, 0); mask = (size_t(1) << bits) - 1; }
  static inline size_t h(uint64_t k) { k ^= k >> 33; k *= 0xff51afd7ed558ccdULL; k ^= k >> 33; k *= 0xc4ceb9fe1a85ec53ULL; k ^= k >> 33; return (size_t)k; }
  bool get(uint64_t k, uint16_t& v) const {
    k |= 1ULL << 63;
    for (size_t i = h(k) & mask;; i = (i + 1) & mask) { if (keys[i] == k) { v = vals[i]; return true; } if (!keys[i]) return false; }
  }
  void put(uint64_t k, uint16_t v) {
    if ((used + 1) * 10 > keys.size() * 7) grow();
    k |= 1ULL << 63;
    for (size_t i = h(k) & mask;; i = (i + 1) & mask) { if (!keys[i]) { keys[i] = k; vals[i] = v; used++; return; } if (keys[i] == k) { vals[i] = v; return; } }
  }
  void grow() {
    std::vector<uint64_t> ok; std::vector<uint16_t> ov; ok.swap(keys); ov.swap(vals);
    keys.assign(ok.size() * 2, 0); vals.assign(ok.size() * 2, 0); mask = keys.size() - 1; used = 0;
    for (size_t i = 0; i < ok.size(); i++) if (ok[i]) { uint64_t k = ok[i] & ~(1ULL << 63); put(k, ov[i]); }
  }
  size_t size() const { return used; }
};

enum Ctx { LUNA = 0, L2 = 1, L1 = 2 };

struct Stats {
  // statistiche sulle posizioni raggiungibili (una volta per posizione)
  long states = 0, openStates = 0, mainStates = 0, winStates = 0;
  long movesOpen = 0, movesMain = 0;
  long hist[128] = {0};          // numero di mosse legali per posizione (fase di gioco)
  long histWin[128] = {0};       // numero di mosse vincenti nelle posizioni vinte (fase di gioco)
  // nelle posizioni vinte della fase di gioco: tipi delle mosse vincenti
  long winHasRot = 0, winHasFly = 0, winHasMagic = 0, winOnlyFly = 0, winOnlyMagic = 0, winOnlyRot = 0, winNeedsSpecial = 0;
  long mainWithFly = 0, mainWithMagic = 0;
  // variante Orma: posizioni con un'Orma giocabile; posizioni vinte in cui un'Orma vince / solo un'Orma vince
  long mainWithOrma = 0, winHasOrma = 0, winOnlyOrma = 0;
  // «dove nasce il finale»: per numero di collegamenti aperti k (0..6), posizioni di gioco, vinte da chi muove, vinte in 1 mezzo turno,
  // vinte in al più 3 mezzi turni, somma dei mezzi turni delle vittorie, vinte in cui un'Orma vince
  long fk[7] = {0}, fkWin[7] = {0}, fkWin1[7] = {0}, fkWin3[7] = {0}, fkPl[7] = {0}, fkOrma[7] = {0};
  // stesso conteggio solo dove chi muove ha ancora l'Orma (variante Orma)
  long gk[7] = {0}, gkWin[7] = {0}, gkWin1[7] = {0}, gkWin3[7] = {0}, gkPl[7] = {0}, gkOrma[7] = {0};
  // ribaltoni, per k collegamenti aperti: posizioni con una Magia giocabile (rbM); fra queste, quelle in cui nessuna mossa senza Magia
  // vince (rbSv, «svantaggiose senza le Magie»); fra queste, quelle in cui una Magia vince (rbWin), un Sonno vince (rbS), una Rabbia vince (rbR)
  long rbM[7] = {0}, rbSv[7] = {0}, rbWin[7] = {0}, rbS[7] = {0}, rbR[7] = {0};
  // le stesse posizioni contate per Magie di chi muove (0..3) e dell'avversario (0..3), solo per k = 2
  long rb2Sv[4][4] = {}, rb2Win[4][4] = {};
};

struct Solver {
  Ctx ctx = LUNA;
  Restrict RA, RB; bool restrictA = false, restrictB = false;
  // tabelle per i contesti L2 / L1: V3[a][b] = chi inizia la terza Luna (con a Magie, l'altro b) vince; V2[a][b] = chi inizia la seconda
  // Luna (ha perso la prima, a Magie) vince la partita contro chi è in vantaggio (b Magie).
  bool V3[16][16] = {}, V2[16][16] = {};
  // In alternativa alle tabelle: calcolo su richiesta (modo matchlazy, per la Tre Lune a 6 teste quando le tabelle intere non entrano in memoria).
  std::function<bool(int, int)> v3f, v2f;
  bool getV3(int a, int b) const { return v3f ? v3f(a, b) : V3[a][b]; }
  bool getV2(int a, int b) const { return v2f ? v2f(a, b) : V2[a][b]; }  // 4×4 con le regole attuali; fino a 16×16 maschere nella variante terrapartita
  HashMap memo{22};
  Stats st;
  bool collect = true;
  bool fast = false;  // solo vinto/perso: ci si ferma alla prima mossa vincente (la durata non è esatta)

  // L2: A = chi è in vantaggio 1-0. Esito per chi muove, dato chi vince la Luna e le Magie dopo la mossa.
  bool payoff(bool moverWinsLuna, int kM, int kO, bool A) const {
    if (ctx == LUNA) return moverWinsLuna;
    if (ctx == L2) {
      bool leaderWins = (moverWinsLuna == A);
      if (leaderWins) return A;
      int kL = A ? kM : kO, kT = A ? kO : kM;
      bool starterLeaderWins = getV3(tokRecharge(kL), tokRecharge(kT));
      return A ? starterLeaderWins : !starterLeaderWins;
    }
    // L1: chi vince la Luna va in vantaggio; la seconda Luna la inizia chi ha perso
    if (moverWinsLuna) return !getV2(kO, kM);
    return getV2(kM, kO);
  }

  std::vector<Mv> moves(const St& s, bool A) const {
    std::vector<Mv> v;
    const Restrict* R = (A && restrictA) ? &RA : (!A && restrictB) ? &RB : nullptr;
    gen(s, v, R);
    if (v.empty() && R) gen(s, v, nullptr);  // la restrizione non può lasciare senza mosse
    return v;
  }

  struct Val { bool win; int plies; };
  Val evalMove(const St& s, const Mv& m, bool A) {
    Next nx = apply(s, m);
    if (nx.res) return {payoff(nx.res > 0, nx.kMover, nx.kOther, A), 1};
    if (nx.again) { Val v = solve(nx.s, A); return {v.win, v.plies + 2}; }
    Val v = solve(nx.s, !A); return {!v.win, v.plies + 1};
  }

  bool frozen = false;  // oracolo condiviso tra thread: sola lettura (ogni posizione raggiungibile è già in memoria)
  Val solve(const St& s, bool A) {
    // A conta solo dove cambia l'esito (seconda Luna) o le mosse (restricted play)
    bool useA = ctx == L2 || restrictA || restrictB;
    uint64_t k = key(s, (uint64_t)(useA && A) | ((uint64_t)restrictA << 1) | ((uint64_t)restrictB << 2));
    uint16_t hv;
    if (memo.get(k, hv)) return {(bool)(hv & 1), hv >> 1};
    if (frozen) { fprintf(stderr, "oracolo: posizione non in memoria\n"); exit(3); }
    std::vector<Mv> mv = moves(s, A);
    int bestWin = 1 << 30, worstLoss = 0, nWin = 0;
    bool wRot = false, wFly = false, wMag = false, wOrm = false, wSlp = false, wRag = false;
    if (fast) {
      // ordine: prima le mosse che chiudono la Luna, poi le rotazioni, poi voli e Magie
      std::stable_sort(mv.begin(), mv.end(), [](const Mv& x, const Mv& y) { return (x.k == ROT || x.k == OPN ? 0 : x.k == FLY ? 1 : 2) < (y.k == ROT || y.k == OPN ? 0 : y.k == FLY ? 1 : 2); });
    }
    for (const Mv& m : mv) {
      Val v = evalMove(s, m, A);
      if (fast && v.win) { bestWin = 1; nWin = 1; break; }
      if (v.win) { bestWin = std::min(bestWin, v.plies); nWin++; if (m.k == FLY) wFly = true; else if (isMagic(m)) { wMag = true; wSlp |= m.k == SLP; wRag |= m.k == RAG; } else if (m.k == ORM || m.k == BLZ) wOrm = true; else wRot = true; }  // (con il Balzo: «Orma» = Balzo)
      else worstLoss = std::max(worstLoss, v.plies);
    }
    Val r = bestWin < (1 << 30) ? Val{true, bestWin} : Val{false, worstLoss};
    memo.put(k, (uint16_t)((std::min(r.plies, 32000) << 1) | (r.win ? 1 : 0)));
    if (collect) {
      st.states++;
      if (s.open) { st.openStates++; st.movesOpen += mv.size(); }
      else {
        st.mainStates++; st.movesMain += mv.size(); st.hist[std::min<size_t>(mv.size(), 127)]++;
        bool hasF = false, hasM = false, hasO = false; for (auto& m : mv) { if (m.k == FLY) hasF = true; if (isMagic(m)) hasM = true; if (m.k == ORM || m.k == BLZ) hasO = true; }
        st.mainWithFly += hasF; st.mainWithMagic += hasM; st.mainWithOrma += hasO;
        int kOpen = 0; for (int l = 0; l < s.n; l++) kOpen += !linkClosed(s.o, l);
        st.fk[kOpen]++;
        if (hasM) {
          st.rbM[kOpen]++;
          if (!wRot && !wFly && !wOrm) {
            st.rbSv[kOpen]++; st.rbWin[kOpen] += wMag; st.rbS[kOpen] += wSlp; st.rbR[kOpen] += wRag;
            if (kOpen == 2) { int a = std::min<int>(s.tM & 3, 3), b = std::min<int>(s.tO & 3, 3); st.rb2Sv[a][b]++; st.rb2Win[a][b] += wMag; }
          }
        }
        if (ormaTok() && (s.tM & 4)) { st.gk[kOpen]++; if (r.win) { st.gkWin[kOpen]++; st.gkWin1[kOpen] += r.plies <= 1; st.gkWin3[kOpen] += r.plies <= 3; st.gkPl[kOpen] += r.plies; st.gkOrma[kOpen] += wOrm; } }
        if (r.win) { st.fkWin[kOpen]++; st.fkWin1[kOpen] += r.plies <= 1; st.fkWin3[kOpen] += r.plies <= 3; st.fkPl[kOpen] += r.plies; st.fkOrma[kOpen] += wOrm; }
        if (r.win) {
          st.winStates++; st.histWin[std::min(nWin, 127)]++;
          st.winHasRot += wRot; st.winHasFly += wFly; st.winHasMagic += wMag;
          st.winOnlyFly += (wFly && !wRot && !wMag && !wOrm); st.winOnlyMagic += (wMag && !wRot && !wFly && !wOrm); st.winOnlyRot += (wRot && !wFly && !wMag && !wOrm);
          st.winHasOrma += wOrm; st.winOnlyOrma += (wOrm && !wRot && !wFly && !wMag);
          st.winNeedsSpecial += !wRot;
        }
      }
    }
    return r;
  }
};

}  // namespace mk
