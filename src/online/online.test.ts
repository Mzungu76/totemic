import { describe, expect, it } from 'vitest';
import { legalFromView } from '../domain/secret/model';
import { RoomHost } from './host';
import { PROTOCOL_VERSION, type ServerMsg } from './protocol';
import { Room, type RoomConfig } from './room';

const cfg = (humans: number, bots: number, seed = 5): RoomConfig => ({
  seed,
  seats: [
    ...Array.from({ length: humans }, (_, i) => ({ name: `P${i}`, kind: 'human' as const })),
    ...Array.from({ length: bots }, (_, i) => ({ name: `B${i}`, kind: 'bot' as const, level: 5 })),
  ],
});

/** Gioca i bot fino al turno di un umano o alla fine. */
function runBots(room: Room) {
  let guard = 0;
  while (room.nextBot() !== null) {
    if (guard++ > 500) throw new Error('bot senza fine');
    room.stepBot();
  }
}

describe('Room', () => {
  it('la vista di un posto non contiene le identità degli altri', () => {
    const room = new Room(cfg(2, 2));
    const snap = room.snapshot().state;
    for (let seat = 0; seat < 4; seat++) {
      const text = JSON.stringify(room.view(seat));
      expect(text).not.toContain('"owner"');
      const v = room.view(seat);
      expect(v.game.myHead).toBe(snap.owner.indexOf(seat));
      expect(v.reveal).toBeNull();
      expect(v.game.revealed.every((h) => h === -1)).toBe(true);
    }
  });

  it('solo chi è di turno può agire, e solo con azioni legali', () => {
    const room = new Room(cfg(2, 0));
    expect(room.act(1, { kind: 'rotate', pos: 5, steps: 1 })).toEqual({ ok: false, error: 'not-your-turn' });
    expect(room.act(0, { kind: 'rotate', pos: 9, steps: 1 })).toEqual({ ok: false, error: 'illegal' });
    expect(room.act(0, { kind: 'rotate', pos: 5, steps: 1 })).toEqual({ ok: true, seq: 1 });
    expect(room.current).toBe(1);
  });

  it('un bot non si può comandare da fuori', () => {
    const room = new Room(cfg(1, 1));
    room.act(0, { kind: 'rotate', pos: 5, steps: 1 });
    expect(room.nextBot()).toBe(1);
    expect(room.act(1, { kind: 'close' })).toEqual({ ok: false, error: 'not-your-turn' });
  });

  it('un client rimasto indietro (seq vecchio) viene respinto', () => {
    const room = new Room(cfg(2, 0));
    room.act(0, { kind: 'rotate', pos: 5, steps: 1 });
    expect(room.act(1, { kind: 'rotate', pos: 5, steps: 1 }, 0)).toEqual({ ok: false, error: 'stale' });
    expect(room.act(1, { kind: 'rotate', pos: 5, steps: 1 }, 1).ok).toBe(true);
  });

  it('una partita con bot arriva alla fine e rivela le identità solo allora', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const room = new Room(cfg(0, 4, seed));
      runBots(room);
      expect(room.over).toBe(true);
      const v = room.view(0);
      expect(v.reveal).toHaveLength(4);
      expect(new Set(v.reveal).size).toBe(4);
      expect(v.seats[v.winner].alive).toBe(true);
    }
  });

  it('snapshot e ripristino: la partita riprende dallo stesso punto', () => {
    const room = new Room(cfg(1, 3, 9));
    room.act(0, { kind: 'rotate', pos: 5, steps: 2 });
    runBots(room);
    const copy = new Room(room.config, JSON.parse(JSON.stringify(room.snapshot())));
    expect(copy.seq).toBe(room.seq);
    expect(copy.current).toBe(room.current);
    expect(copy.view(0)).toEqual(room.view(0));
  });

  it('le azioni legali si calcolano dalla sola vista del giocatore', () => {
    const room = new Room(cfg(1, 3));
    const v = room.view(0);
    expect(legalFromView(v.game).length).toBeGreaterThan(0);
  });
});

describe('RoomHost', () => {
  function setup(humans = 2) {
    const sent: { peer: string; msg: ServerMsg }[] = [];
    const room = new Room(cfg(humans, 0));
    const host = new RoomHost(room, ['tok0', 'tok1', 'tok2'].slice(0, humans), (peer, msg) => sent.push({ peer, msg }), 'ABCD');
    const last = (peer: string) => [...sent].reverse().find((x) => x.peer === peer)?.msg;
    return { host, room, sent, last };
  }
  const hello = (token: string, room = 'ABCD') => ({ t: 'hello' as const, v: PROTOCOL_VERSION, room, token });

  it('il gettone assegna il posto e la vista è quella del posto', () => {
    const { host, last } = setup();
    host.message('a', hello('tok1'));
    const m = last('a');
    expect(m?.t).toBe('welcome');
    if (m?.t === 'welcome') {
      expect(m.seat).toBe(1);
      expect(m.view.seat).toBe(1);
    }
  });

  it('gettone, stanza o versione sbagliati vengono rifiutati', () => {
    const { host, last } = setup();
    host.message('a', hello('nope'));
    expect(last('a')).toMatchObject({ t: 'error', code: 'bad-token' });
    host.message('a', hello('tok0', 'ZZZZ'));
    expect(last('a')).toMatchObject({ t: 'error', code: 'bad-token' });
    host.message('a', { t: 'hello', v: 99, room: 'ABCD', token: 'tok0' });
    expect(last('a')).toMatchObject({ t: 'error', code: 'bad-version' });
  });

  it('non si agisce senza presentarsi, e non al posto di un altro', () => {
    const { host, last, room } = setup();
    host.message('a', { t: 'act', seq: 0, action: { kind: 'close' } });
    expect(last('a')).toMatchObject({ t: 'error', code: 'not-joined' });
    host.message('b', hello('tok1'));
    host.message('b', { t: 'act', seq: 0, action: { kind: 'rotate', pos: 5, steps: 1 } });
    expect(last('b')).toMatchObject({ t: 'state' }); // dopo l'errore riceve lo stato aggiornato
    expect(room.seq).toBe(0);
  });

  it('ogni azione aggiorna tutti i collegati, ognuno con la propria vista', () => {
    const { host, sent } = setup();
    host.message('a', hello('tok0'));
    host.message('b', hello('tok1'));
    sent.length = 0;
    host.message('a', { t: 'act', seq: 0, action: { kind: 'rotate', pos: 5, steps: 1 } });
    const states = sent.filter((x) => x.msg.t === 'state');
    expect(states).toHaveLength(2);
    const seats = states.map((x) => (x.msg.t === 'state' ? x.msg.view.seat : -1)).sort();
    expect(seats).toEqual([0, 1]);
    const heads = states.map((x) => (x.msg.t === 'state' ? x.msg.view.game.myHead : -1));
    expect(heads[0]).not.toBe(heads[1]);
  });

  it('riconnessione: lo stesso gettone riceve di nuovo lo stato corrente', () => {
    const { host, last } = setup();
    host.message('a', hello('tok0'));
    host.message('a', { t: 'act', seq: 0, action: { kind: 'rotate', pos: 5, steps: 1 } });
    host.disconnect('a');
    host.message('c', hello('tok0'));
    const m = last('c');
    expect(m?.t === 'welcome' && m.view.seq).toBe(1);
  });

  it('ripristino da snapshot (riavvio del Durable Object)', () => {
    const { host } = setup();
    host.message('a', hello('tok0'));
    host.message('a', { t: 'act', seq: 0, action: { kind: 'rotate', pos: 5, steps: 3 } });
    const snap = JSON.parse(JSON.stringify(host.snapshot()));
    const sent: ServerMsg[] = [];
    const again = RoomHost.restore(snap, (_p, m) => sent.push(m), 'ABCD');
    again.message('x', hello('tok1'));
    const w = sent.at(-1);
    expect(w?.t === 'welcome' && w.view.seq).toBe(1);
    expect(again.room.current).toBe(1);
  });
});

describe('mosse dei bot annunciate', () => {
  it('prima si annuncia (lo stato non cambia), poi si compie', () => {
    const room = new Room(cfg(1, 1));
    room.act(0, { kind: 'rotate', pos: 5, steps: 1 });
    expect(room.nextBot()).toBe(1);
    const seq = room.seq;
    expect(room.view(0).intent).toBeNull();
    room.planBot();
    const v = room.view(0);
    expect(v.intent?.seat).toBe(1);
    expect(room.seq).toBe(seq); // ancora nulla è cambiato
    expect(room.current).toBe(1);
    const planned = v.intent!.action;
    expect(room.commitBot()).toEqual({ ok: true, seq: seq + 1 });
    expect(room.view(0).intent).toBeNull();
    expect(room.current).toBe(0);
    expect(planned.kind).toMatch(/rotate|swap|accuse/);
  });

  it('annunciare due volte non cambia la mossa; commit senza annuncio è rifiutato', () => {
    const room = new Room(cfg(1, 1));
    room.act(0, { kind: 'rotate', pos: 5, steps: 1 });
    room.planBot();
    const first = room.view(0).intent;
    room.planBot();
    expect(room.view(0).intent).toEqual(first);
    room.commitBot();
    expect(room.commitBot()).toEqual({ ok: false, error: 'illegal' });
  });

  it('l’host fa avanzare il bot in due passi e avvisa tutti ogni volta', () => {
    const sent: ServerMsg[] = [];
    const room = new Room(cfg(1, 1));
    const host = new RoomHost(room, ['t0', null], (_p, m) => sent.push(m), 'R');
    host.message('a', { t: 'hello', v: PROTOCOL_VERSION, room: 'R', token: 't0' });
    host.message('a', { t: 'act', seq: 0, action: { kind: 'rotate', pos: 5, steps: 1 } });
    sent.length = 0;
    expect(host.advanceBot()).toBe('planned');
    expect(sent.at(-1)?.t === 'state' && sent.at(-1)).toBeTruthy();
    const m = sent.at(-1);
    expect(m?.t === 'state' && m.view.intent).not.toBeNull();
    expect(host.advanceBot()).toBe('committed');
    const m2 = sent.at(-1);
    expect(m2?.t === 'state' && m2.view.intent).toBeNull();
    expect(host.advanceBot()).toBeNull(); // ora tocca a un umano
  });

  it('un umano non può agire mentre un bot sta per muovere', () => {
    const room = new Room(cfg(1, 1));
    room.act(0, { kind: 'rotate', pos: 5, steps: 1 });
    room.planBot();
    expect(room.act(0, { kind: 'rotate', pos: 5, steps: 1 })).toEqual({ ok: false, error: 'not-your-turn' });
  });
});
