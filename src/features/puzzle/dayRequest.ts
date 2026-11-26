/** L'album chiede di aprire un giorno passato: il Makoka di quel giorno si gioca solo in allenamento. */
let requested: string | null = null;
export const requestDay = (dateKey: string): void => {
  requested = dateKey;
};
export function takeRequestedDay(): string | null {
  const d = requested;
  requested = null;
  return d;
}
