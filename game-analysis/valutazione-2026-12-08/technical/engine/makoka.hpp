// MAKOKA — motore indipendente (valutazione del 08/12/2026, regole con Volo e Magie).
// Scritto da zero a partire dal regolamento e dal comportamento osservato del motore dell'app; nessuna riga del repository è copiata.
// Una «Luna» è una partita singola; la Tre Lune è gestita da chi usa il motore (solutore, simulatore).
//
// Stato dal punto di vista di chi muove (tM = Magie di chi muove, tO = dell'avversario).
// Posizioni dal basso (0 = base). o[i] in 0..5, 0 = verso il Fuoco.
#pragma once
#include <cstdint>
#include <cstring>
#include <vector>
#include <string>
#include <algorithm>
#include <cstdlib>

namespace mk {

inline int mod6(int x) { x %= 6; return x < 0 ? x + 6 : x; }

struct St {
  uint8_t n = 4;
  uint8_t o[6] = {0, 0, 0, 0, 0, 0};
  bool open = true;      // apertura in corso
  uint8_t birds = 0;     // maschera delle posizioni degli uccelli (gufo, aquila)
  uint8_t fx = 0;        // maschera delle posizioni (animali) che hanno già ricevuto una Magia in questa Luna
  int8_t sl = -1;        // testa che dorme (per la mossa di chi muove adesso)
  int8_t an = -1;        // testa arrabbiata (per la mossa di chi muove adesso)
  uint8_t tM = 3, tO = 3; // Magie di chi muove / dell'avversario
  bool volo = true;      // regola del Volo attiva
  bool ca = false;       // variante Caccia: chi ha mosso ha appena giocato la Caccia, quindi chi muove adesso non può usare una Magia
  uint8_t po = 0;        // mosse giocate dopo la fine dell'apertura (fino a 2): serve solo con MAKOKA_ATTESA
  uint8_t bz = 0;        // variante Balzo: maschera delle posizioni degli animali che hanno già balzato in questa Luna
};

enum Kind : uint8_t { ROT = 0, OPN = 1, SLP = 2, RAG = 3, FLY = 4, CAC = 5, ORM = 6, BLZ = 7 };  // BLZ: Balzo (a = da, b = a, vicino)  // ORM: Orma (a, b = primo gruppo e scatti; c, d = secondo)
struct Mv {
  uint8_t k, a, b;  // ROT: a = testa più bassa del gruppo, b = scatti; OPN: a = testa, b = scatti; SLP/RAG: a = testa; FLY: a = da, b = a
  uint8_t c = 0, d = 0;  // CAC (variante Caccia): a = testa cacciata, b = scatti della sua rotazione; c, d = seconda rotazione (gruppo che
                         // parte dalla testa c, d scatti; d = 0: nessuna)
  bool operator==(const Mv& x) const { return k == x.k && a == x.a && b == x.b && c == x.c && d == x.d; }
  bool operator<(const Mv& x) const { return k != x.k ? k < x.k : a != x.a ? a < x.a : b != x.b ? b < x.b : c != x.c ? c < x.c : d < x.d; }
};
inline bool isMagic(const Mv& m) { return m.k == SLP || m.k == RAG || m.k == CAC; }

inline St lunaStart(int n, int tM, int tO, bool volo = true) {
  St s; s.n = (uint8_t)n; s.open = true; s.tM = (uint8_t)tM; s.tO = (uint8_t)tO; s.volo = volo;
  for (int i = 0; i < 6; i++) s.o[i] = 0;
  s.birds = volo ? (uint8_t)((1 << (n - 1)) | (1 << (n - 2))) : 0;
  return s;
}

inline bool allZero(const St& s) { for (int i = 0; i < s.n; i++) if (s.o[i]) return false; return true; }
inline bool linkClosed(const uint8_t* o, int l) { return l == 0 ? o[0] == 0 : o[l] == o[l - 1]; }
// Allineata con un vicino o (la base) con il Fuoco, senza tener conto di chi dorme (come fa il motore dell'app per il Volo).
inline bool alignedAt(const uint8_t* o, int n, int i) {
  return (i > 0 && o[i - 1] == o[i]) || (i < n - 1 && o[i + 1] == o[i]) || (i == 0 && o[0] == 0);
}
// Variante «come nel regolamento» per l'incongruenza C1: la testa che dorme non conta neanche per il Volo.
// Attiva con la variabile d'ambiente MAKOKA_C1=regolamento (solo per l'esperimento del §3.4; il gioco dell'app usa alignedAt).
// Esperimento «regole superflue» (strumento superflue.cpp, oppure MAKOKA_SENZA=<somma dei codici>): toglie una clausola del regolamento
// del 07/12/2026 per vedere se cambia qualcosa. Senza la variabile e con maschera 0 valgono le regole complete.
enum Clausola {
  SENZA_RISVEGLIO = 1,        // chi completa il totem mentre una testa dorme perde («vittoria al risveglio»)
  SENZA_BLOCCO = 2,           // chi resta senza mosse per la Rabbia perde la Luna (invece di saltare il turno)
  SENZA_STACCO = 4,           // la Rabbia stacca di uno scatto la testa allineata
  SENZA_VIETO_RABBIA = 8,     // non si può arrabbiare una testa che, staccandosi, si allineerebbe a un'altra
  SENZA_UCCELLO_FERMO = 16,   // l'uccello allineato non può volare
  SENZA_LIMITE_LUNA = 32,     // ogni animale riceve al massimo una Magia per Luna
  SENZA_RICARICA = 64,        // sull'1-1 ognuno riceve +1 Magia (fino a 3)
  SENZA_UCCELLO_DORME = 128   // un uccello che dorme non vola
};
inline int& senzaMask() { static int m = [] { const char* e = std::getenv("MAKOKA_SENZA"); return e ? atoi(e) : 0; }(); return m; }
inline bool senza(int c) { return (senzaMask() & c) != 0; }
inline bool flyBlocked(const uint8_t* o, int n, int i, int sl) {
  if (senza(SENZA_UCCELLO_FERMO)) return false;
  static const bool book = [] { const char* e = std::getenv("MAKOKA_C1"); return e && std::string(e) == "regolamento"; }();
  if (!book || sl < 0) return alignedAt(o, n, i);
  return (i > 0 && i - 1 != sl && o[i - 1] == o[i]) || (i < n - 1 && i + 1 != sl && o[i + 1] == o[i]) || (i == 0 && o[0] == 0);
}
// Variante «animali di terra» (MAKOKA_VAR=terra): niente Magie dei giocatori; Sonno e Rabbia sono capacità degli animali di terra (tutti
// tranne Gufo e Aquila), ciascuno usabile una sola volta per Luna da chiunque arrivi prima; effetti identici; nessun limite per giocatore,
// nessuna ricarica allo spareggio. Senza la variabile d'ambiente valgono le regole del 07/12/2026.
inline bool terra() {
  static const bool t = [] { const char* e = std::getenv("MAKOKA_VAR"); return e && std::string(e) == "terra"; }();
  return t;
}
// Via intermedia «terra con Magie» (MAKOKA_VAR=terramagie): regole del 07/12/2026 (3 Magie per partita, +1 sull'1-1, una volta per animale
// e per Luna) con il solo vincolo che Sonno e Rabbia si usano sugli animali di terra (non su Gufo e Aquila).
inline bool terraMagie() {
  static const bool t = [] { const char* e = std::getenv("MAKOKA_VAR"); return e && std::string(e) == "terramagie"; }();
  return t;
}
// Variante «un uso per animale e per partita» (MAKOKA_VAR=terrapartita): niente Magie da contare; ogni giocatore può addormentare OPPURE
// arrabbiare ciascun animale di terra una sola volta per partita (Tre Lune); resta il limite di oggi «ogni animale una volta per Luna,
// chiunque lo usi»; nessuna ricarica sull'1-1; effetti identici. In questa variante tM/tO non sono numeri di Magie ma maschere degli animali
// di terra ancora usabili da chi muove / dall'avversario: bit k = k-esimo animale di terra dal basso (il Volo non cambia il loro ordine).
inline bool perPartita() {
  static const bool t = [] { const char* e = std::getenv("MAKOKA_VAR"); return e && std::string(e) == "terrapartita"; }();
  return t;
}
// Variante «una volta per giocatore» (MAKOKA_VAR=terragiocatore): variante «terra» (niente Magie, solo animali di terra, effetti identici)
// senza il limite condiviso «una volta per animale e per Luna»: in ogni Luna ciascun giocatore può addormentare OPPURE arrabbiare ciascun
// animale di terra una volta (quindi al massimo 2 usi per animale e per Luna). Ogni Luna riparte con tutti gli animali. tM/tO sono maschere
// come in terrapartita, rimesse piene alla fine di ogni Luna.
inline bool perGiocatore() {
  static const bool t = [] { const char* e = std::getenv("MAKOKA_VAR"); return e && std::string(e) == "terragiocatore"; }();
  return t;
}
inline bool maskTok() { return perPartita() || perGiocatore(); }
// Variante «Caccia» (MAKOKA_VAR=caccia1 o caccia2): una terza Magia accanto a Sonno e Rabbia, con le stesse regole (costa una delle 3 Magie,
// solo dopo l'apertura, al posto della mossa, una Magia per animale per Luna, nella mossa successiva l'avversario non può usare Magie).
// Si gioca su un animale qualsiasi (di terra o uccello), che ruota subito con il suo gruppo come in una rotazione normale; poi
//   caccia1: si può ruotare normalmente un'altra testa o gruppo che non contenga l'animale cacciato;
//   caccia2: si può ruotare di nuovo, normalmente, il gruppo che contiene l'animale cacciato.
// La seconda rotazione è facoltativa. Chi completa il totem con una delle due rotazioni vince la Luna.
inline int caccia() {
  static const int t = [] { const char* e = std::getenv("MAKOKA_VAR"); if (!e) return 0; std::string v(e); return v == "caccia1" ? 1 : v == "caccia2" ? 2 : 0; }();
  return t;
}
// Variante «Orma» (MAKOKA_VAR=ormaA, ormaB, ormaC): oltre alle 3 Magie, ogni giocatore ha UNA Orma per partita (una per Luna nella
// Scintilla), che non è una Magia: non costa Magie, non si ricarica, non conta per «una Magia per animale per Luna» e dopo un'Orma
// l'avversario può usare una Magia. Come le Magie si gioca solo dopo l'apertura, al posto della mossa e mai mentre agisce Sonno o Rabbia.
// L'Orma è una doppia rotazione obbligatoria: un gruppo ruota normalmente, poi ruota normalmente un altro gruppo che non lo contiene.
//   ormaA: la seconda rotazione ha lo stesso numero di scatti della prima; chi completa il totem con una delle due vince la Luna;
//   ormaB: come A, ma l'Orma non può completare il totem (né dopo la prima né dopo la seconda rotazione);
//   ormaC: scatti liberi, ma i due gruppi devono avere, prima dell'Orma, facce opposte (orientamenti che differiscono di 3).
// La risorsa di un giocatore è codificata in tM/tO come Magie (bit 0-1) + Orma ancora disponibile (bit 2).
//   ormaCm: l'Orma C come terza Magia, con le regole delle Magie: costa una delle 3 Magie (si ricarica come le altre), mai mentre
//   agisce Sonno o Rabbia, nella mossa dopo l'avversario non può usare Magie, e i due animali scelti (le teste più basse dei due
//   gruppi) contano come colpiti da una Magia in questa Luna (devono non esserlo già). Nessuna risorsa a parte: tM/tO sono Magie.
// Variante «Orme» (MAKOKA_VAR=orme): terza Magia con le regole delle Magie (costa una delle 3 Magie, si ricarica come le altre, mai
// mentre agisce Sonno o Rabbia, nella mossa dopo l'avversario non può usare Magie). Un gruppo ruota normalmente; poi una testa
// qualsiasi (anche un uccello, anche lontana) che non guarda già da quella parte si stacca e si gira da sola nella stessa direzione
// della prima, saltando gli allineamenti intermedi. Solo questa seconda testa («chi insegue») conta come colpita da una Magia nella
// Luna, e non deve esserlo già. Chi completa il totem con una delle due parti vince la Luna. Mossa: a, b = gruppo e scatti; c = chi
// insegue; d = nuovo orientamento + 1 (0: nessuno, quando la prima rotazione completa il totem).
inline int orma() {
  static const int t = [] { const char* e = std::getenv("MAKOKA_VAR"); if (!e) return 0; std::string v(e);
    return v == "ormaA" ? 1 : v == "ormaB" ? 2 : v == "ormaC" ? 3 : v == "ormaCm" ? 4 : v == "orme" ? 5 : 0; }();
  return t;
}
// Variante Balzo (MAKOKA_VAR=balzo): al posto della mossa, dopo l'apertura, un animale di terra (non Gufo né Aquila) sveglio e non
// allineato si scambia con il vicino sopra o sotto (anche un uccello, allineato o no). Ogni animale balza una sola volta per Luna (il
// vicino scambiato non consuma il suo Balzo). Come il Volo: mai a vuoto, mai chiudendo un collegamento della testa arrabbiata; non
// costa Magie. Volo, Sonno e Rabbia come oggi. (Uno scambio non cambia gli orientamenti, quindi da solo non completa il totem.)
inline bool balzo() { static const bool t = [] { const char* e = std::getenv("MAKOKA_VAR"); return e && (std::string(e) == "balzo" || std::string(e) == "balzolibero" || std::string(e) == "balzoallinea" || std::string(e) == "balzosalto"); }(); return t; }
// MAKOKA_VAR=balzolibero: Balzo senza il limite di una volta per Luna (ogni animale di terra può balzare quante volte vuole). Le Lune
// possono non finire (posizioni ripetute): va studiata solo con un calcolo che riconosce i cicli (retro.cpp), non con solve/sim.
inline bool balzoLibero() { static const bool t = [] { const char* e = std::getenv("MAKOKA_VAR"); return e && (std::string(e) == "balzolibero" || std::string(e) == "balzoallinea"); }(); return t; }
// MAKOKA_VAR=balzoallinea: Balzo senza limite per Luna, ma solo se l'animale, nella nuova posizione, si allinea (con il vicino o con
// il Fuoco). Ogni Balzo aumenta allora il numero di collegamenti chiusi, che le rotazioni non diminuiscono mai: la Luna finisce sempre.
// MAKOKA_VAR=balzosalto: Balzo una volta per Luna per animale, ma l'animale che ha già balzato resta bloccato (nessun Balzo lo sposta più;
// il Volo sì): chi balza lo scavalca, insieme a tutti i bloccati di fila, e si scambia con il primo animale libero (uccello compreso).
inline bool balzoSalto() { static const bool t = [] { const char* e = std::getenv("MAKOKA_VAR"); return e && std::string(e) == "balzosalto"; }(); return t; }
inline bool balzoAllinea() { static const bool t = [] { const char* e = std::getenv("MAKOKA_VAR"); return e && std::string(e) == "balzoallinea"; }(); return t; }
// Prova (12/12/2026): un animale di terra può balzare anche se è allineato (MAKOKA_BZ_ALIGNED=1), col resto della regola
// invariato — a 4/5/6 teste resta al massimo uno per animale per Luna (o il blocco/scavalcamento con balzosalto). Il numero
// totale di Balzi possibili in una Luna resta quindi limitato (non "balzolibero": nessun ciclo possibile per questa via).
inline bool bzAligned() { static const bool t = [] { const char* e = std::getenv("MAKOKA_BZ_ALIGNED"); return e && std::string(e) == "1"; }(); return t; }

inline bool ormaTok() { return orma() >= 1 && orma() <= 3; }  // Orma come risorsa a parte (bit 2 di tM/tO)
// Correzione per l'apertura (MAKOKA_ATTESA=1 o 2, con le varianti Orma/Orme): l'Orma/le Orme non si possono giocare nelle prime
// 1 (solo chi muove subito dopo l'apertura) o 2 (le prime mosse di entrambi) mosse dopo la fine dell'apertura.
// Prova «senza Magie» (MAKOKA_SENZAMAGIE=1): nessun Sonno né Rabbia per nessuno, restano rotazioni, Volo e (se la variante lo prevede) Balzo.
inline bool senzaMagie() { static const bool t = [] { const char* e = std::getenv("MAKOKA_SENZAMAGIE"); return e && std::string(e) == "1"; }(); return t; }
inline int attesa() { static const int t = [] { const char* e = std::getenv("MAKOKA_ATTESA"); return e ? atoi(e) : 0; }(); return t; }
// Risorsa di un giocatore a inizio partita, valori possibili, quantità, ricarica allo spareggio (regole attuali: 3 Magie, 0..3, +1 fino a 3).
// Prova «Magie a mano» (MAKOKA_MAGIE=1..3): numero di Magie di ogni giocatore a inizio partita (default 3). Con MAKOKA_SENZA=64 niente ricarica sull'1-1.
inline int magieIniz() { static const int t = [] { const char* e = std::getenv("MAKOKA_MAGIE"); int v = e ? atoi(e) : 3; return v < 0 ? 0 : v > 3 ? 3 : v; }(); return t; }
inline int tokFull(int n) { return maskTok() ? (1 << (n - 2)) - 1 : ormaTok() ? 7 : magieIniz(); }
inline int tokRange(int n) { return maskTok() ? (1 << (n - 2)) : ormaTok() ? 8 : 4; }
inline int tokCount(int t) { return maskTok() ? __builtin_popcount((unsigned)t) : ormaTok() ? (t & 3) + 2 * ((t >> 2) & 1) : t; }
inline int tokRecharge(int t) { return (maskTok() || senza(SENZA_RICARICA)) ? t : ormaTok() ? std::min(3, (t & 3) + 1) | (t & 4) : std::min(3, t + 1); }
inline bool detachAligns(const uint8_t* o, int n, int i) {
  int v = mod6(o[i] + 1);
  return (i > 0 && o[i - 1] == v) || (i < n - 1 && o[i + 1] == v) || (i == 0 && v == 0);
}
// La rotazione da o a r chiude un collegamento della testa arrabbiata an (sotto: link an; sopra: link an+1)?
inline bool closesAngry(const uint8_t* o, const uint8_t* r, int n, int an) {
  for (int l = an; l <= an + 1; l++)
    if (l < n && !linkClosed(o, l) && linkClosed(r, l)) return true;
  return false;
}
// Spostamento della testa from in to: ids[k] = posizione di prima della testa che finisce in k.
inline void shiftIds(int n, int from, int to, int* ids) {
  int t[6]; int c = 0;
  for (int k = 0; k < n; k++) if (k != from) t[c++] = k;
  int d = 0;
  for (int k = 0; k < n; k++) ids[k] = (k == to) ? from : t[d++];
}
// scambio diretto tra le posizioni a e b (le teste in mezzo restano ferme); per vicini coincide con shiftIds
inline void swapIds(int n, int a, int b, int* ids) { for (int k = 0; k < n; k++) ids[k] = k; ids[a] = b; ids[b] = a; }
inline bool shiftClosesAngry(const uint8_t* o, const uint8_t* o2, const int* ids, int n, int an) {
  int b = -1;
  for (int k = 0; k < n; k++) if (ids[k] == an) b = k;
  for (int l = b; l <= b + 1; l++) {
    if (l >= n) continue;
    if (!linkClosed(o2, l)) continue;
    bool before;
    if (l == 0) before = ids[0] == 0 && o[0] == 0;
    else before = std::abs(ids[l] - ids[l - 1]) == 1 && linkClosed(o, std::max(ids[l], ids[l - 1]));
    if (!before) return true;
  }
  return false;
}

// Filtro opzionale (restricted play): quali tipi di mossa sono vietati a chi muove.
struct Restrict { bool noFly = false, noSleep = false, noRage = false, noMagic = false, noHunt = false; int maxSteps = 5; };

// Caccia: rotazioni normali senza effetti attivi (né Sonno né Rabbia), con al più maxSteps scatti; e la rotazione di un gruppo.
inline void genRotPlain(const uint8_t* o, int n, std::vector<Mv>& out, int maxSteps) {
  for (int lo = 0; lo < n;) {
    int v = o[lo], hi = lo;
    while (hi + 1 < n && o[hi + 1] == v) hi++;
    if (!(lo == 0 && v == 0)) {
      int below = mod6((lo == 0 ? 0 : o[lo - 1]) - v);
      int above = hi < n - 1 ? mod6(o[hi + 1] - v) : 99;
      int mx = std::min(std::min(std::min(below, above), 5), maxSteps);
      for (int st = 1; st <= mx; st++) out.push_back({ROT, (uint8_t)lo, (uint8_t)st});
    }
    lo = hi + 1;
  }
}
inline int groupHi(const uint8_t* o, int n, int lo) { int hi = lo; while (hi + 1 < n && o[hi + 1] == o[lo]) hi++; return hi; }
inline int groupLo(const uint8_t* o, int lo) { while (lo > 0 && o[lo - 1] == o[lo]) lo--; return lo; }
inline void rotGroup(uint8_t* o, int n, int lo, int st) { int hi = groupHi(o, n, lo); for (int j = lo; j <= hi; j++) o[j] = (uint8_t)mod6(o[j] + st); }
inline bool allZeroO(const uint8_t* o, int n) { for (int i = 0; i < n; i++) if (o[i]) return false; return true; }

inline void gen(const St& s, std::vector<Mv>& out, const Restrict* R = nullptr) {
  out.clear();
  const int n = s.n;
  if (s.open) {
    for (int p = 0; p < n; p++)
      for (int k = 1; k <= 5 - s.o[p]; k++) if (!R || k <= R->maxSteps) out.push_back({OPN, (uint8_t)p, (uint8_t)k});
    return;
  }
  // rotazioni: tratti separati dalla testa che dorme (muro); il primo tratto poggia sul Fuoco
  auto scan = [&](int a, int b, bool fromBase) {
    for (int lo = a; lo < b;) {
      int v = s.o[lo], hi = lo;
      while (hi + 1 < b && s.o[hi + 1] == v) hi++;
      if (!(fromBase && lo == 0 && v == 0)) {
        int below = (lo == a && !fromBase) ? 99 : mod6((lo == 0 ? 0 : s.o[lo - 1]) - v);
        int above = hi < b - 1 ? mod6(s.o[hi + 1] - v) : 99;
        int mx = std::min(std::min(below, above), 5);
        if (R) mx = std::min(mx, R->maxSteps);
        for (int st = 1; st <= mx; st++) {
          if (s.an >= 0) {
            uint8_t r[6]; memcpy(r, s.o, 6);
            for (int j = lo; j <= hi; j++) r[j] = (uint8_t)mod6(r[j] + st);
            if (closesAngry(s.o, r, n, s.an)) continue;
          }
          out.push_back({ROT, (uint8_t)lo, (uint8_t)st});
        }
      }
      lo = hi + 1;
    }
  };
  if (s.sl >= 0) { if (s.sl > 0) scan(0, s.sl, true); if (s.sl < n - 1) scan(s.sl + 1, n, false); }
  else scan(0, n, true);
  // Magie: una alla volta (mai mentre ne agisce una), su una testa che non ne ha ricevuta una in questa Luna
  // Variante «terra»: nessun conteggio di Magie, solo animali di terra (non uccelli).
  const bool T = terra(), P = maskTok();
  if (!senzaMagie() && s.sl < 0 && s.an < 0 && !s.ca && (T || (ormaTok() ? (s.tM & 3) : s.tM) > 0) && !(R && R->noMagic)) {
    uint8_t no = (uint8_t)(((perGiocatore() || senza(SENZA_LIMITE_LUNA)) ? 0 : s.fx) | ((T || terraMagie() || P) ? s.birds : 0));
    if (P) for (int i = 0, id = 0; i < n; i++) if (!((s.birds >> i) & 1)) { if (!((s.tM >> id) & 1)) no |= (uint8_t)(1 << i); id++; }
    if (!(R && R->noSleep)) for (int i = 0; i < n; i++) if (!((no >> i) & 1)) out.push_back({SLP, (uint8_t)i, 0});
    if (!(R && R->noRage)) for (int i = 0; i < n; i++) if (!((no >> i) & 1) && (senza(SENZA_VIETO_RABBIA) || senza(SENZA_STACCO) || !detachAligns(s.o, n, i))) out.push_back({RAG, (uint8_t)i, 0});
    if (caccia() && !(R && R->noHunt)) {
      const int mxs = R ? R->maxSteps : 5;
      std::vector<Mv> r1, r2; genRotPlain(s.o, n, r1, mxs);
      for (int h = 0; h < n; h++) {
        if ((no >> h) & 1) continue;
        std::vector<uint32_t> seenO;  // stati finali già offerti per questa testa (mosse diverse con lo stesso risultato)
        for (auto& m1 : r1) {
          if (!(m1.a <= h && h <= groupHi(s.o, n, m1.a))) continue;
          uint8_t o1[6]; memcpy(o1, s.o, 6); rotGroup(o1, n, m1.a, m1.b);
          if (allZeroO(o1, n)) { out.push_back({CAC, (uint8_t)h, m1.b, 0, 0}); continue; }
          auto code = [&](const uint8_t* o) { uint32_t c = 0; for (int i = n - 1; i >= 0; i--) c = c * 6 + o[i]; return c; };
          uint32_t c1 = code(o1);
          if (std::find(seenO.begin(), seenO.end(), c1) == seenO.end()) { seenO.push_back(c1); out.push_back({CAC, (uint8_t)h, m1.b, 0, 0}); }
          r2.clear(); genRotPlain(o1, n, r2, mxs);
          for (auto& m2 : r2) {
            bool hasH = m2.a <= h && h <= groupHi(o1, n, m2.a);
            if ((caccia() == 1) == hasH) continue;
            uint8_t o2[6]; memcpy(o2, o1, 6); rotGroup(o2, n, m2.a, m2.b);
            uint32_t c2 = code(o2);
            if (!allZeroO(o2, n)) { if (std::find(seenO.begin(), seenO.end(), c2) != seenO.end()) continue; seenO.push_back(c2); }
            out.push_back({CAC, (uint8_t)h, m1.b, m2.a, m2.b});
          }
        }
      }
    }
  }
  // Orma: doppia rotazione (vedi orma())
  if (orma() && s.sl < 0 && s.an < 0 && !(R && R->noHunt) && s.po >= attesa() &&
      (orma() >= 4 ? (!s.ca && s.tM > 0 && !(R && R->noMagic)) : (s.tM & 4) != 0)) {
    const int mxs = R ? R->maxSteps : 5, V = orma();
    auto code = [&](const uint8_t* o) { uint32_t c = 0; for (int i = n - 1; i >= 0; i--) c = c * 6 + o[i]; return c; };
    std::vector<uint32_t> seenO;  // stati finali già offerti (mosse diverse con lo stesso risultato)
    std::vector<Mv> r1, r2; genRotPlain(s.o, n, r1, mxs);
    for (auto& m1 : r1) {
      uint8_t o1[6]; memcpy(o1, s.o, 6); rotGroup(o1, n, m1.a, m1.b);
      bool done1 = allZeroO(o1, n);
      if (done1) { if (V != 2 && !(V == 4 && ((s.fx >> m1.a) & 1))) out.push_back({ORM, m1.a, m1.b, 0, 0}); continue; }  // completa con la prima rotazione (A, C: vince)
      if (V == 5) {  // Orme: una testa che non guarda già da quella parte si gira da sola come il gruppo appena ruotato
        const uint8_t v = o1[m1.a];
        for (int j = 0; j < n; j++) {
          if (o1[j] == v || ((s.fx >> j) & 1)) continue;
          uint8_t o2[6]; memcpy(o2, o1, 6); o2[j] = v;
          bool done = allZeroO(o2, n);
          if (!done) { uint32_t c2 = code(o2) | (uint32_t)(1u << j) << 24; if (std::find(seenO.begin(), seenO.end(), c2) != seenO.end()) continue; seenO.push_back(c2); }
          out.push_back({ORM, m1.a, m1.b, (uint8_t)j, (uint8_t)(v + 1)});
        }
        continue;
      }
      r2.clear(); genRotPlain(o1, n, r2, mxs);
      for (auto& m2 : r2) {
        if (m2.a <= m1.a && m1.a <= groupHi(o1, n, m2.a)) continue;          // il secondo gruppo non contiene il primo
        if (V <= 2 && m2.b != m1.b) continue;                                 // A, B: stessi scatti
        if (V >= 3 && mod6(s.o[m1.a] - s.o[m2.a]) != 3) continue;             // C: facce opposte prima dell'Orma
        if (V == 4 && (((s.fx >> m1.a) & 1) || ((s.fx >> m2.a) & 1))) continue;  // come Magia: animali non ancora colpiti
        uint8_t o2[6]; memcpy(o2, o1, 6); rotGroup(o2, n, m2.a, m2.b);
        bool done = allZeroO(o2, n);
        if (done && V == 2) continue;
        if (!done) { uint32_t c2 = code(o2) | (V == 4 ? (uint32_t)((1u << m1.a) | (1u << m2.a)) << 24 : 0u);
          if (std::find(seenO.begin(), seenO.end(), c2) != seenO.end()) continue; seenO.push_back(c2); }
        out.push_back({ORM, m1.a, m1.b, m2.a, m2.b});
      }
    }
  }
  // Volo: un uccello sveglio e non allineato scende; mai al posto dell'altro uccello
  if (s.volo && !(R && R->noFly)) {
    for (int i = 0; i < n; i++) {
      if (!((s.birds >> i) & 1) || (i == s.sl && !senza(SENZA_UCCELLO_DORME)) || flyBlocked(s.o, n, i, s.sl)) continue;
      for (int j = 0; j < i; j++) {
        if ((s.birds >> j) & 1) continue;
        int ids[6]; shiftIds(n, i, j, ids);
        uint8_t o2[6] = {0}; bool same = true;
        for (int k = 0; k < n; k++) { o2[k] = s.o[ids[k]]; if (o2[k] != s.o[k]) same = false; }
        if (same) continue;
        if (s.an >= 0 && shiftClosesAngry(s.o, o2, ids, n, s.an)) continue;
        out.push_back({FLY, (uint8_t)i, (uint8_t)j});
      }
    }
  }
  // Balzo: un animale di terra sveglio, non allineato, che non ha ancora balzato in questa Luna, si scambia con un vicino
  if (balzo() && !(R && R->noHunt)) {
    for (int i = 0; i < n; i++) {
      if (((s.birds >> i) & 1) || (!balzoLibero() && ((s.bz >> i) & 1)) || i == s.sl || (!bzAligned() && alignedAt(s.o, n, i))) continue;
      for (int d = -1; d <= 1; d += 2) {
        int j = i + d;
        if (balzoSalto()) while (j >= 0 && j < n && !((s.birds >> j) & 1) && ((s.bz >> j) & 1)) j += d;  // scavalca i bloccati
        if (j < 0 || j >= n) continue;
        int ids[6]; swapIds(n, i, j, ids);
        uint8_t o2[6] = {0};
        for (int k = 0; k < n; k++) o2[k] = s.o[ids[k]];
        if (s.an >= 0 && shiftClosesAngry(s.o, o2, ids, n, s.an)) continue;
        if (balzoAllinea() && !alignedAt(o2, n, j)) continue;
        if (balzoAllinea() && std::getenv("MAKOKA_BZ_NOBIRD") && ((s.birds >> j) & 1)) continue;  // prova: mai scambi con un uccello
        if (balzoAllinea() && std::getenv("MAKOKA_BZ_BIRDDOWN") && ((s.birds >> j) & 1) && j < i) continue;  // prova: l'uccello non risale mai
        out.push_back({BLZ, (uint8_t)i, (uint8_t)j});
      }
    }
  }
}

inline bool hasMoves(const St& s) { static thread_local std::vector<Mv> v; gen(s, v); return !v.empty(); }

// Esito di una mossa. res: 0 la Luna continua; +1 chi ha mosso vince la Luna; −1 chi ha mosso la perde (vittoria al risveglio).
// again: l'avversario non aveva mosse e ha saltato il turno, quindi `s` è di nuovo dal punto di vista di chi ha appena mosso.
struct Next { St s; int8_t res = 0; bool again = false; bool skip = false; bool stuck = false; uint8_t kMover = 0, kOther = 0; };  // kMover/kOther: Magie dopo la mossa

inline Next applyRaw(const St& s, const Mv& m) {
  Next nx; St t = s; const int n = s.n;
  int spent = 0;
  t.ca = false;
  if (!s.open) t.po = (uint8_t)std::min(2, s.po + 1);
  switch (m.k) {
    case OPN: {
      t.o[m.a] = (uint8_t)(t.o[m.a] + m.b);
      bool all = true; for (int i = 0; i < n; i++) if (!t.o[i]) all = false;
      if (all) { t.open = false; t.po = 0; }
      t.sl = -1; t.an = -1;
      break;
    }
    case ROT: {
      int lo = m.a, hi = lo, v = s.o[lo];
      int b = (s.sl >= 0 && lo < s.sl) ? s.sl : n;  // il gruppo non attraversa chi dorme
      while (hi + 1 < b && s.o[hi + 1] == v) hi++;
      for (int j = lo; j <= hi; j++) t.o[j] = (uint8_t)mod6(t.o[j] + m.b);
      if (allZero(t)) { nx.s = t; nx.res = (s.sl >= 0 && !senza(SENZA_RISVEGLIO)) ? -1 : +1; nx.kMover = s.tM; nx.kOther = s.tO; return nx; }
      t.sl = -1; t.an = -1;
      break;
    }
    case CAC: {
      rotGroup(t.o, n, groupLo(s.o, m.a), m.b);
      bool done = allZeroO(t.o, n);
      if (!done && m.d) { rotGroup(t.o, n, m.c, m.d); done = allZeroO(t.o, n); }
      if (done) { nx.s = t; nx.res = +1; nx.kMover = (uint8_t)(s.tM - 1); nx.kOther = s.tO; return nx; }
      t.fx |= (uint8_t)(1 << m.a); t.sl = -1; t.an = -1; t.ca = true; spent = 1;
      break;
    }
    case ORM: {
      rotGroup(t.o, n, m.a, m.b);
      bool done = allZeroO(t.o, n);
      if (!done && m.d) { if (orma() == 5) t.o[m.c] = (uint8_t)(m.d - 1); else rotGroup(t.o, n, m.c, m.d); done = allZeroO(t.o, n); }
      if (done) { nx.s = t; nx.res = +1; nx.kMover = (uint8_t)(orma() >= 4 ? s.tM - 1 : s.tM & ~4); nx.kOther = s.tO; return nx; }
      t.sl = -1; t.an = -1;
      if (orma() == 5) { t.fx |= (uint8_t)(1 << m.c); t.ca = true; spent = 1; }
      if (orma() == 4) { t.fx |= (uint8_t)((1 << m.a) | (m.d ? 1 << m.c : 0)); t.ca = true; spent = 1; }
      break;
    }
    case SLP: t.sl = (int8_t)m.a; t.an = -1; t.fx |= (uint8_t)(1 << m.a); spent = terra() ? 0 : 1; break;
    case RAG: {
      if (alignedAt(s.o, n, m.a) && !senza(SENZA_STACCO)) t.o[m.a] = (uint8_t)mod6(t.o[m.a] + 1);
      t.an = (int8_t)m.a; t.sl = -1; t.fx |= (uint8_t)(1 << m.a); spent = terra() ? 0 : 1;
      break;
    }
    case FLY: {
      int ids[6]; shiftIds(n, m.a, m.b, ids);
      uint8_t fx2 = 0, bd2 = 0;
      for (int k = 0; k < n; k++) {
        t.o[k] = s.o[ids[k]];
        if ((s.fx >> ids[k]) & 1) fx2 |= (uint8_t)(1 << k);
        if ((s.birds >> ids[k]) & 1) bd2 |= (uint8_t)(1 << k);
      }
      t.fx = fx2; t.birds = bd2; t.sl = -1; t.an = -1;
      if (balzo()) { uint8_t bz2 = 0; for (int k = 0; k < n; k++) if ((s.bz >> ids[k]) & 1) bz2 |= (uint8_t)(1 << k); t.bz = bz2; }
      break;
    }
    case BLZ: {
      int ids[6]; swapIds(n, m.a, m.b, ids);
      uint8_t fx2 = 0, bd2 = 0, bz2 = 0;
      for (int k = 0; k < n; k++) {
        t.o[k] = s.o[ids[k]];
        if ((s.fx >> ids[k]) & 1) fx2 |= (uint8_t)(1 << k);
        if ((s.birds >> ids[k]) & 1) bd2 |= (uint8_t)(1 << k);
        if ((s.bz >> ids[k]) & 1) bz2 |= (uint8_t)(1 << k);
      }
      t.fx = fx2; t.birds = bd2; t.bz = (uint8_t)(bz2 | (1 << m.b)); t.sl = -1; t.an = -1;
      break;
    }
  }
  // passa la mano: punto di vista dell'avversario
  uint8_t tm = (uint8_t)(s.tM - spent);
  if (m.k == ORM && ormaTok()) tm = (uint8_t)(s.tM & ~4);
  if (maskTok() && isMagic(m)) tm = (uint8_t)(s.tM & ~(1 << __builtin_popcount(~s.birds & ((1u << m.a) - 1))));  // l'animale usato non torna
  nx.kMover = tm; nx.kOther = s.tO;
  t.tM = s.tO; t.tO = tm;
  if (hasMoves(t)) { nx.s = t; return nx; }
  if (t.an >= 0 && !senza(SENZA_BLOCCO)) { nx.s = t; nx.res = +1; nx.stuck = true; return nx; }  // Rabbia: l'avversario resta senza mosse e perde
  // l'avversario salta il turno: chi dormiva si sveglia e muove di nuovo chi ha appena mosso
  St u = t; u.sl = -1; u.an = -1; u.ca = false; u.tM = t.tO; u.tO = t.tM;
  nx.skip = true;
  if (!hasMoves(u)) { nx.s = u; nx.res = +1; return nx; }
  nx.s = u; nx.again = true; return nx;
}

inline std::string mvStr(const Mv& m) {
  char b[24];
  switch (m.k) {
    case ROT: snprintf(b, sizeof b, "%d+%d", m.a, m.b); break;
    case OPN: snprintf(b, sizeof b, "%d+%d", m.a, m.b); break;
    case SLP: snprintf(b, sizeof b, "S%d", m.a); break;
    case RAG: snprintf(b, sizeof b, "R%d", m.a); break;
    case ORM: if (orma() == 5) snprintf(b, sizeof b, "O%d+%d/%d=%d", m.a, m.b, m.c, m.d - 1); else snprintf(b, sizeof b, "O%d+%d/%d+%d", m.a, m.b, m.c, m.d); break;
    case CAC: if (m.d) snprintf(b, sizeof b, "C%d+%d/%d+%d", m.a, m.b, m.c, m.d); else snprintf(b, sizeof b, "C%d+%d", m.a, m.b); break;
    case BLZ: snprintf(b, sizeof b, "B%d>%d", m.a, m.b); break;
    default: snprintf(b, sizeof b, "V%d>%d", m.a, m.b); break;
  }
  return b;
}

// Variante «una volta per giocatore»: a fine Luna ogni giocatore ritrova tutti i suoi animali.
inline Next apply(const St& s, const Mv& m) {
  Next nx = applyRaw(s, m);
  if (perGiocatore() && nx.res) { nx.kMover = nx.kOther = (uint8_t)tokFull(s.n); }
  return nx;
}

// Chiave compatta (n ≤ 6). Con nessuna Magia in mano a nessuno, la maschera fx non conta più.
inline uint64_t key(const St& s, uint64_t extra = 0) {
  uint64_t c = 0;
  for (int i = s.n - 1; i >= 0; i--) c = c * 6 + s.o[i];
  const bool T = terra();
  uint64_t fx = perGiocatore() ? 0 : (T || ((s.tM | s.tO) & (ormaTok() ? 3 : 7))) ? s.fx : 0;  // nella variante «terra» le Magie dei giocatori non esistono: conta solo fx
  uint64_t k = c;                    // < 6^6 = 46656 < 2^16
  k |= (uint64_t)s.open << 16;
  k |= (uint64_t)s.birds << 17;
  k |= fx << 23;
  k |= (uint64_t)(s.sl + 1) << 29;
  k |= (uint64_t)(s.an + 1) << 32;
  k |= (uint64_t)s.ca << 50;  // variante Caccia (0 altrimenti: chiavi invariate)
  if (attesa()) k |= (uint64_t)std::min<int>(s.po, attesa()) << 51;  // solo con la correzione per l'apertura
  if (balzo() && !balzoLibero()) k |= (uint64_t)(s.bz & ~s.birds & 63) << 53;  // solo con il Balzo (bit 53–58); senza limite non conta
  if (maskTok()) {  // maschere di 4 bit
    k |= (uint64_t)s.tM << 35; k |= (uint64_t)s.tO << 39; k |= (uint64_t)s.n << 43; k |= extra << 46;
    return k;
  }
  if (ormaTok()) {  // risorsa di 3 bit (Magie + Orma)
    k |= (uint64_t)s.tM << 35; k |= (uint64_t)s.tO << 38; k |= (uint64_t)s.n << 41; k |= extra << 44;
    return k;
  }
  if (!T) { k |= (uint64_t)s.tM << 35; k |= (uint64_t)s.tO << 37; }
  k |= (uint64_t)s.n << 39;
  k |= extra << 42;
  return k;
}

}  // namespace mk
