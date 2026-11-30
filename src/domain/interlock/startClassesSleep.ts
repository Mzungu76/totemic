/** GENERATO da scripts/genStartsSleep.ts: non modificare a mano. Come startClasses.ts ma per le regole di Sonno, Rabbia e Inseguimento. Per ogni altezza, due insiemi di bit indicizzati dal totem (somma di o[i]·6^i). */
export const quickPliesSleep = (blocks: number): number => Math.floor(1.5 * blocks);
/** first: chi inizia vince (con la prima mossa di un solo scatto); quick: la partita è decisa in pochi mezzi turni. */
export const START_CLASSES_SLEEP: Record<number, { first: string; quick: string }> = {
  3: { first: 'AABCAgAAkkgIEAJQAiGgAMAoICUDAEVACAkA', quick: 'AA8AIOADAAACAgCAIAAAAAACAAAAAAAAAAAC' },
  4: { first: 'AABCAgAAqGQqEAWaCkmhAEQpoKQTAoHAkEAAAAhLBgIAkAlAjArRNKZamqmSGk4KCEQpAiEKEKUSGgEhAM9qCgFIqGIgtIRrmCmRhqKilGwQgipJpGajiKOQEiqYqgPQCmAQJMZqBKMZMupIII2ZCIpSBiBroCcLGKlRIEFQEKoSgELgLkUjBENKhEBCMqlxEIxgrATTHCmyDKjICAZiAIwA', quick: 'AA8AAODzBAKBAAAAAAAAAAAAAAAAIAgAAAAAvkAgEOgDAAAAAAAAAAAAAAAAAAAAIAgAAAAAggAAAAAAAAAAAAAAAAAAAAiAAAAAIAgAAAAAAAAAAAAAAAAAAAAAAAAAAAACAAAAIAgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAIAgAAAAC' },
};
