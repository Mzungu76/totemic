/** Binding e variabili del Worker «makoka-playtest» (vedi playtest/wrangler.jsonc). */
export interface PtEnv {
  DB: D1Database;
  ASSETS: Fetcher;
  /** Stanze (PtMatchDO) e coda (PtLobbyDO) delle partite fra tester: vedi rooms.ts. */
  ROOMS: DurableObjectNamespace;
  LOBBY: DurableObjectNamespace;
  /** Secret: chiave Resend. Senza, l'invio delle email è spento e l'accesso passa dal link personale. */
  RESEND_API_KEY?: string;
  /** Mittente verificato su Resend (es. `Makoka <playtest@dominio.it>`): l'invio si attiva solo se ci sono chiave e mittente. */
  MAIL_FROM?: string;
  /** Cloudflare Access sul percorso /admin*: dominio del team (`nome.cloudflareaccess.com`) e «Application Audience (AUD) Tag». */
  ACCESS_TEAM_DOMAIN?: string;
  ACCESS_AUD?: string;
  /** Facoltativa: accetta come admin solo questa email (oltre al controllo di Access). */
  ADMIN_EMAIL?: string;
  /** Solo per le prove in locale (`wrangler dev --var DEV_ADMIN:1`): salta Access, ma solo su localhost. Mai in produzione. */
  DEV_ADMIN?: string;
  /** Facoltativa: indirizzo pubblico del portale, per i link nelle email (altrimenti quello della richiesta). */
  PUBLIC_URL?: string;
}

/** Dipendenze sostituibili nei test. */
export interface Deps {
  now: () => number;
  /** Numero casuale in [0, 1): per il numero dei tester. */
  rand: () => number;
  fetch: typeof fetch;
}

export const defaultDeps: Deps = { now: () => Date.now(), rand: cryptoRand, fetch: (...a) => fetch(...a) };

/** Casuale da crypto (non prevedibile da chi si iscrive). */
export function cryptoRand(): number {
  return crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32;
}
