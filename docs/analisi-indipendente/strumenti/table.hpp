#pragma once
#include <cstdint>
#include <cstdlib>
#include <cstdio>
#include <vector>
// tabella hash ad indirizzamento aperto: chiave 64 bit -> valore 32 bit
struct Table {
  uint64_t* k = nullptr; uint32_t* v = nullptr; size_t cap = 0, n = 0, mask = 0;
  explicit Table(size_t logCap = 24) { init(logCap); }
  void init(size_t logCap) { free(k); free(v); cap = size_t(1) << logCap; mask = cap - 1; n = 0; k = (uint64_t*)calloc(cap, 8); v = (uint32_t*)calloc(cap, 4); if (!k || !v) { fprintf(stderr, "memoria\n"); exit(1); } }
  ~Table() { free(k); free(v); }
  static uint64_t h(uint64_t x) { x ^= x >> 33; x *= 0xff51afd7ed558ccdULL; x ^= x >> 33; x *= 0xc4ceb9fe1a85ec53ULL; x ^= x >> 33; return x; }
  bool get(uint64_t key, uint32_t& out) const { key++; for (size_t i = h(key) & mask;; i = (i + 1) & mask) { if (k[i] == key) { out = v[i]; return true; } if (!k[i]) return false; } }
  void put(uint64_t key, uint32_t val) {
    if (n * 10 > cap * 7) grow();
    key++; for (size_t i = h(key) & mask;; i = (i + 1) & mask) { if (k[i] == key) { v[i] = val; return; } if (!k[i]) { k[i] = key; v[i] = val; n++; return; } }
  }
  void grow() {
    uint64_t* ok = k; uint32_t* ov = v; size_t oc = cap;
    cap <<= 1; mask = cap - 1; k = (uint64_t*)calloc(cap, 8); v = (uint32_t*)calloc(cap, 4); if (!k || !v) { fprintf(stderr, "memoria\n"); exit(1); }
    n = 0;
    for (size_t j = 0; j < oc; j++) if (ok[j]) { uint64_t key = ok[j]; for (size_t i = h(key) & mask;; i = (i + 1) & mask) if (!k[i]) { k[i] = key; v[i] = ov[j]; n++; break; } }
    free(ok); free(ov);
  }
};
