// Variante «una Magia per partita» (12/12/2026): 1 Magia a testa (Sonno o Rabbia), nessun reintegro,
// apertura dal Fuoco con il limite dei collegamenti, Tre Lune.
// Agenti eps-perfetti: con probabilità eps una mossa a caso tra quelle permesse dalla ricetta, altrimenti una mossa
// vincente secondo il calcolo esatto (se nessuna è vincente, una a caso). La ricetta dice quando la Magia si può usare.
// Uso: una_magia <n> <eps> <partite> <seme> [no2]
// Uscita CSV: confronti ricetta contro «libera» (posti alternati, semi accoppiati) e statistiche d'uso della Magia.
#include "solver.hpp"
static inline bool isMagic(const mk::Mv& m) { return m.k == mk::SLEEP || m.k == mk::RAGE; }
#include <string>
#include <vector>
using namespace mk;

struct Rng2 {
  uint64_t x;
  explicit Rng2(uint64_t s) : x(s * 0x9E3779B97F4A7C15ULL + 1) {}
  uint64_t next() { x ^= x << 13; x ^= x >> 7; x ^= x << 17; return x; }
  double u() { return (next() >> 11) * (1.0 / 9007199254740992.0); }
  int below(int k) { return (int)(next() % (uint64_t)k); }
};

enum Ricetta { LIBERA, MAI, PRIMA, ULTIMA, SALVA };
static const char* nomi[] = {"libera", "mai", "solo_prima_luna", "solo_ultima_luna", "solo_per_non_perdere"};

static int openLinks(const St& s) {
  int op = 0;
  for (int i = 0; i < s.n; i++) op += s.o[i] != (i ? s.o[i - 1] : 0);
  return op;
}
static bool permessa(const St& s, const Mv& m, Ricetta r) {
  if (!isMagic(m)) return true;
  int me = s.cur, op = 1 - me;
  switch (r) {
    case LIBERA: return true;
    case MAI: return false;
    case PRIMA: return s.pts[0] == 0 && s.pts[1] == 0;
    case ULTIMA: return s.pts[0] == 1 && s.pts[1] == 1;
    case SALVA: return s.pts[op] == 1;
  }
  return true;
}

struct Uso { long lune = 0, conMagia = 0, vinteDaChiLaUsa = 0, perLuna[3] = {0, 0, 0}, perLegami[8] = {0}, sonno = 0, rabbia = 0, maiUsata = 0, giocatori = 0; };

static Mv scegli(Solver& S, const St& s, const Rules& R, Ricetta ric, double eps, Rng2& g) {
  Mv b[160];
  int nm = moves(s, R, b);
  std::vector<Mv> ok, win;
  for (int i = 0; i < nm; i++) if (permessa(s, b[i], ric)) ok.push_back(b[i]);
  if (ok.empty()) for (int i = 0; i < nm; i++) ok.push_back(b[i]);
  // le mosse a caso (errore o posizione persa) non sprecano la Magia: nessun giocatore la butta via a caso
  std::vector<Mv> plain;
  for (auto& m : ok) if (!isMagic(m)) plain.push_back(m);
  if (plain.empty()) plain = ok;
  if (g.u() < eps) return plain[g.below((int)plain.size())];
  for (auto& m : ok) if (S.moveWins(s, m)) win.push_back(m);
  if (win.empty()) return plain[g.below((int)plain.size())];
  // tra le mosse vincenti si tiene la Magia se non serve
  std::vector<Mv> keep;
  for (auto& m : win) if (!isMagic(m)) keep.push_back(m);
  if (!keep.empty()) return keep[g.below((int)keep.size())];
  return win[g.below((int)win.size())];
}

// gioca una partita; ric[p] = ricetta del giocatore al posto p (il posto 0 inizia). Ritorna il vincitore (posto).
static int partita(Solver& S, const Rules& R, int n, Ricetta r0, Ricetta r1, double eps, Rng2& g, Uso* u) {
  St s = start(n, 0, R);
  Ricetta ric[2] = {r0, r1};
  int lunaMagia[2] = {-1, -1};  // luna in cui ciascuno ha usato la Magia
  int usaLunaCorr = -1;         // chi ha usato una Magia nella Luna in corso
  while (!s.over) {
    Mv m = scegli(S, s, R, ric[s.cur], eps, g);
    if (isMagic(m)) {
      int luna = s.pts[0] + s.pts[1];
      lunaMagia[s.cur] = luna;
      if (u) { u->perLuna[std::min(luna, 2)]++; u->perLegami[std::min(openLinks(s), 7)]++; if (m.k == SLEEP) u->sonno++; else u->rabbia++; }
      usaLunaCorr = usaLunaCorr == -1 ? s.cur : 2;  // 2 = entrambi
    }
    s = apply(s, m, R);
    if (s.lapEnded) {
      if (u) {
        u->lune++;
        if (usaLunaCorr == 0 || usaLunaCorr == 1) { u->conMagia++; if (s.lapWinner == usaLunaCorr) u->vinteDaChiLaUsa++; }
      }
      usaLunaCorr = -1;
    }
  }
  if (u) { u->giocatori += 2; for (int p = 0; p < 2; p++) if (lunaMagia[p] < 0) u->maiUsata++; }
  return s.winner;
}

int main(int argc, char** argv) {
  int n = atoi(argv[1]);
  double eps = atof(argv[2]);
  int games = atoi(argv[3]);
  uint64_t seed = strtoull(argv[4], 0, 10);
  bool no2 = argc > 5 && std::string(argv[5]) == "no2";
  Rules R;
  R.target = 2; R.tokens = 1; R.refill = 0; R.noMagic2 = no2;
  R.deny[0] = R.deny[1] = D_OPEN_REPEAT | D_OPEN_MAXLINK; R.maxLink = n >= 6 ? 2 : 1;
  Rules R0 = R; R0.tokens = 0;
  int bits = n == 4 ? 26 : 30;
  Solver S(R, bits);
  const char* var = no2 ? "una_magia_no2" : "una_magia";
  // 1) vantaggio di chi inizia: senza Magie e con una Magia (entrambi «libera»)
  {
    Solver S0(R0, n == 4 ? 24 : 27);
    int w0 = 0, w1 = 0;
    Uso u;
    for (int gi = 0; gi < games; gi++) {
      Rng2 g(seed * 7919 + gi);
      if (partita(S0, R0, n, LIBERA, LIBERA, eps, g, nullptr) == 0) w0++;
      Rng2 h(seed * 7919 + gi);
      if (partita(S, R, n, LIBERA, LIBERA, eps, h, &u) == 0) w1++;
    }
    printf("INIZIA,%d,%s,%.2f,%d,senza_magie,%.4f,una_magia,%.4f\n", n, var, eps, games, (double)w0 / games, (double)w1 / games);
    printf("USO,%d,%s,%.2f,lune,%ld,lune_con_magia_di_uno,%ld,vinte_da_chi_la_usa,%.4f,uso_luna1,%ld,uso_luna2,%ld,uso_luna3,%ld,sonno,%ld,rabbia,%ld,mai_usata,%.4f",
           n, var, eps, u.lune, u.conMagia, u.conMagia ? (double)u.vinteDaChiLaUsa / u.conMagia : 0.0, u.perLuna[0], u.perLuna[1], u.perLuna[2], u.sonno, u.rabbia,
           (double)u.maiUsata / u.giocatori);
    for (int k = 1; k < 8; k++) printf(",legami%d,%ld", k, u.perLegami[k]);
    printf("\n");
    fflush(stdout);
  }
  // 2) ricette contro «libera», posti alternati con lo stesso seme
  for (Ricetta r : {MAI, PRIMA, ULTIMA, SALVA}) {
    int w = 0, wFirst = 0, wSecond = 0;
    for (int gi = 0; gi < games; gi++) {
      Rng2 g(seed * 104729 + gi / 2);
      bool ricettaInizia = gi % 2 == 0;
      int win = ricettaInizia ? partita(S, R, n, r, LIBERA, eps, g, nullptr) : partita(S, R, n, LIBERA, r, eps, g, nullptr);
      bool vince = ricettaInizia ? win == 0 : win == 1;
      if (vince) { w++; if (ricettaInizia) wFirst++; else wSecond++; }
    }
    printf("RICETTA,%d,%s,%.2f,%d,%s,vince,%.4f,iniziando,%.4f,rispondendo,%.4f\n", n, var, eps, games, nomi[r], (double)w / games, 2.0 * wFirst / games, 2.0 * wSecond / games);
    fflush(stdout);
  }
  fprintf(stderr, "nodi %ld\n", S.nodes);
}
