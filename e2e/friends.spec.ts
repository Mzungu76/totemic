import { expect, test, type APIRequestContext, type Browser, type Page } from '@playwright/test';
import { applySleepMove, sleepMoves } from '../src/domain/interlock/sleep';
import { replay } from '../src/online/match';
import { PROTOCOL_VERSION, type MatchView, type MeResponse, type QueueServerMsg, type ServerMsg } from '../src/online/protocol';

async function newPlayer(browser: Browser, nick: string, face: number): Promise<Page> {
  const ctx = await browser.newContext({ viewport: { width: 412, height: 915 }, hasTouch: false });
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write']);
  const page = await ctx.newPage();
  await page.addInitScript(
    ([n, f]) => {
      localStorage.setItem('totem.settings.v1', JSON.stringify({ animationSpeed: 'instant', tutorialSeen: true }));
      localStorage.setItem('totem.profile.v1', JSON.stringify({ nick: n, face: f }));
    },
    [nick, face] as const,
  );
  await page.goto('/');
  return page;
}

const codeOf = async (p: Page) => {
  await p.goto('/#/friends');
  await expect(p.getByTestId('friends-code')).toHaveText(/^[A-Z2-9]{6}$/);
  return (await p.getByTestId('friends-code').textContent())!;
};

test.describe('Amici', () => {
  test('codice amico e link, amicizia reciproca, sfida con invito, classifica degli amici', async ({ browser }) => {
    const a = await newPlayer(browser, 'Dani', 0);
    const b = await newPlayer(browser, 'Kiara', 20);
    const ca = await codeOf(a);
    const cb = await codeOf(b);
    await expect(a.getByTestId('friends-empty')).toBeVisible();

    // Kiara apre il link di Dani: il codice è già pronto, basta aggiungerlo
    await b.goto(`/#/friends/${ca}`);
    await expect(b.getByTestId('friends-from-link')).toBeVisible();
    await expect(b.getByTestId('friend-input')).toHaveValue(ca);
    await b.getByTestId('friend-add').click();
    await expect(b.getByTestId(`friend-${ca}`)).toContainText('Dani');
    await expect(b.getByTestId(`friend-seen-${ca}`)).toContainText('in linea');
    // un codice inesistente dà un errore chiaro
    await b.getByTestId('friend-input').fill('ZZZZZZ');
    await b.getByTestId('friend-add').click();
    await expect(b.getByTestId('friends-error')).toContainText('Nessun giocatore');

    // l'amicizia è reciproca
    await a.reload();
    await expect(a.getByTestId(`friend-${cb}`)).toContainText('Kiara');

    // Dani sfida Kiara: entra nella stanza ad aspettarla; a Kiara arriva l'invito
    await a.getByTestId(`friend-challenge-${cb}`).click();
    await expect(a.getByTestId('room-code-big')).toBeVisible();
    await b.reload();
    await expect(b.getByTestId(`invite-${ca}`)).toContainText('Dani ti sfida');
    await expect(b.getByTestId('invite-banner')).toBeVisible();
    await b.getByTestId(`invite-play-${ca}`).click();
    await expect(b.getByTestId('incastro')).toBeVisible({ timeout: 15_000 });
    await expect(a.getByTestId('incastro')).toBeVisible({ timeout: 15_000 });
    await expect(b.getByTestId('invite-banner')).toHaveCount(0);

    // in Classifica, «Amici»: tu e i tuoi amici
    await b.goto('/#/board');
    await b.getByTestId('board-tab-friends').click();
    await expect(b.getByTestId(`board-player-${ca}`)).toContainText('Dani');
    await expect(b.getByTestId('board-me')).toBeVisible();
    // e «Mondo» mostra anche i giocatori veri della stagione
    await b.getByTestId('board-tab-world').click();
    await expect(b.getByTestId('board-me')).toBeVisible();

    // togliere un amico chiede conferma
    await b.goto('/#/friends');
    await b.getByTestId(`friend-remove-${ca}`).click();
    await b.getByTestId(`friend-remove-yes-${ca}`).click();
    await expect(b.getByTestId('friends-empty')).toBeVisible();
  });

  test('senza amici la scheda «Amici» della classifica invita ad aggiungerli', async ({ browser }) => {
    const a = await newPlayer(browser, 'Solo', 3);
    await a.goto('/#/board');
    await a.getByTestId('board-tab-friends').click();
    await expect(a.getByTestId('board-no-friends')).toBeVisible();
    await a.getByTestId('board-add-friends').click();
    await expect(a.getByTestId('friends')).toBeVisible();
  });

  /** Gioca una Tre Lune completa tra due account contro il Worker e restituisce i giocatori dopo la partita. */
  const playMatch = async (request: APIRequestContext, baseURL: string, height: number, via: 'queue' | 'room' = 'queue') => {
    const reg = async (nick: string) => (await (await request.post('/api/me', { data: { nick, face: 1, rating: 1000, games: 0 } })).json()) as MeResponse;
    const p = [await reg('Uno'), await reg('Due')];
    let room: string;
    if (via === 'room') {
      room = ((await (await request.post('/api/rooms', { data: { config: { height, mode: 'lune' } } })).json()) as { room: string }).room;
    } else {
      // «Cerca un avversario»: serve l'iscrizione; la stanza nasce dalla coda
      for (const x of p) expect((await request.post('/api/premium', { data: { id: x.id, secret: x.secret } })).ok()).toBe(true);
      const found = await Promise.all(
        p.map(
          (x, i) =>
            new Promise<string>((ok, ko) => {
              const q = new WebSocket(`${baseURL.replace('http', 'ws')}/api/queue/ws`);
              q.onopen = () => q.send(JSON.stringify({ t: 'join', v: PROTOCOL_VERSION, config: { height, mode: 'lune' }, profile: { nick: i ? 'Due' : 'Uno', face: 1, rating: 1000 }, auth: { id: x.id, secret: x.secret } }));
              q.onmessage = (ev) => {
                const m = JSON.parse(String(ev.data)) as QueueServerMsg;
                if (m.t === 'matched') ok(m.room);
                if (m.t === 'error') ko(new Error(m.message));
              };
            }),
        ),
      );
      room = found[0];
    }
    const ws = p.map(() => new WebSocket(`${baseURL.replace('http', 'ws')}/api/rooms/${room}/ws`));
    const views: (MatchView | null)[] = [null, null];
    const seats = [-1, -1];
    await Promise.all(
      ws.map(
        (w, i) =>
          new Promise<void>((ok) => {
            w.onmessage = (ev) => {
              const m = JSON.parse(String(ev.data)) as ServerMsg;
              if (m.t === 'welcome') {
                seats[i] = m.seat;
                views[i] = m.view;
                ok();
              } else if (m.t === 'state') views[i] = m.view;
            };
            w.onopen = () => w.send(JSON.stringify({ t: 'hello', v: PROTOCOL_VERSION, token: null, profile: { nick: i ? 'Due' : 'Uno', face: 1, rating: 1000, code: p[i].code }, auth: { id: p[i].id, secret: p[i].secret } }));
          }),
      ),
    );
    // si gioca con il motore: chi può chiudere il giro lo chiude, altrimenti la prima rotazione
    for (let k = 0; k < 2000; k++) {
      await new Promise((r) => setTimeout(r, 30));
      const v = views[0];
      if (!v?.game || v.series.done) {
        if (v?.series.done) break;
        continue;
      }
      const state = replay(v.game);
      const who = state.current;
      const i = seats.indexOf(who);
      if (views[i]?.game?.moves.length !== v.game.moves.length) continue;
      const moves = sleepMoves(state).filter((m) => m.steps > 0);
      const win = moves.find((m) => {
        const n = applySleepMove(state, m);
        return n.over || (n.sleep?.rounds?.lap ?? 0) > (state.sleep?.rounds?.lap ?? 0);
      });
      const m = win ?? moves[0];
      ws[i].send(JSON.stringify({ t: 'move', seq: v.game.moves.length, pos: m.pos, steps: m.steps }));
      await expect.poll(() => views[0]?.game?.moves.length ?? 0).toBeGreaterThan(v.game.moves.length);
    }
    expect(views[0]?.series.done).toBe(true);
    const winner = views[0]!.seriesWinner;
    const winnerIdx = seats.indexOf(winner);
    ws.forEach((w) => w.close());
    const after = await Promise.all(p.map(async (x) => (await (await request.post('/api/me', { data: { id: x.id, secret: x.secret, nick: 'x', face: 1 } })).json()) as MeResponse));
    return { after, winnerIdx };
  };

  test('a fine partita Tre Lune a 6 teste trovata dalla coda la bravura la aggiorna il server, per entrambi', async ({ request, baseURL }) => {
    test.setTimeout(120_000);
    const { after, winnerIdx } = await playMatch(request, baseURL!, 6);
    expect(after[winnerIdx].rating).toBe(1020);
    expect(after[1 - winnerIdx].rating).toBe(980);
    expect(after[0].games).toBe(1);
    expect(after[0].days).toBe(1);
  });

  test('una Tre Lune a 4 teste non cambia né la bravura né la costanza', async ({ request, baseURL }) => {
    test.setTimeout(120_000);
    const { after } = await playMatch(request, baseURL!, 4);
    for (const x of after) {
      expect(x.rating).toBe(1000);
      expect(x.games).toBe(0);
      expect(x.days).toBe(0);
    }
  });

  test('una Tre Lune a 6 teste in una stanza con un amico non cambia la bravura', async ({ request, baseURL }) => {
    test.setTimeout(120_000);
    const { after } = await playMatch(request, baseURL!, 6, 'room');
    for (const x of after) {
      expect(x.rating).toBe(1000);
      expect(x.games).toBe(0);
    }
  });

  test('la coda è per gli iscritti: chi non lo è riceve «premium» e non entra', async ({ request, baseURL }) => {
    const me = (await (await request.post('/api/me', { data: { nick: 'Visitatore', face: 1, rating: 1000, games: 0 } })).json()) as MeResponse;
    expect(me.premium).toBe(false);
    const code = await new Promise<string | undefined>((ok) => {
      const q = new WebSocket(`${baseURL!.replace('http', 'ws')}/api/queue/ws`);
      q.onopen = () => q.send(JSON.stringify({ t: 'join', v: PROTOCOL_VERSION, config: { height: 6, mode: 'lune' }, profile: { nick: 'Visitatore', face: 1 }, auth: { id: me.id, secret: me.secret } }));
      q.onmessage = (ev) => ok((JSON.parse(String(ev.data)) as QueueServerMsg).t === 'error' ? (JSON.parse(String(ev.data)) as { code?: string }).code : 'ammesso');
    });
    expect(code).toBe('premium');
    const board = (await (await request.get('/api/board')).json()) as { top: { nick: string }[] };
    expect(board.top.some((r) => r.nick === 'Visitatore')).toBe(false);
    const sub = (await (await request.post('/api/premium', { data: { id: me.id, secret: me.secret } })).json()) as MeResponse;
    expect(sub.premium).toBe(true);
    expect(sub.rating).toBe(1000);
  });
});
