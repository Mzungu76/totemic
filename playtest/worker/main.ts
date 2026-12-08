/** Punto d'ingresso del Worker «makoka-playtest»: il gestore delle richieste (index.ts) e i Durable Object delle partite (rooms.ts). */
import { handle } from './index';

export { PtLobbyDO, PtMatchDO } from './rooms';

export default {
  fetch: (request, env) => handle(request, env),
} satisfies ExportedHandler<import('./env').PtEnv>;
