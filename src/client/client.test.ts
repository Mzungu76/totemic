import { describe, expect, it } from 'vitest';
import { RoomHost } from '../online/host';
import { Room } from '../online/room';
import type { RoomConfig } from '../online/room';
import { LocalConnection } from './localConnection';
import { RemoteConnection, type SocketLike } from './remoteConnection';

const config = (humans: number, bots: number): RoomConfig => ({
  seed: 21,
  seats: [
    ...Array.from({ length: humans }, (_, i) => ({ name: `P${i}`, kind: 'human' as const })),
    ...Array.from({ length: bots }, (_, i) => ({ name: `B${i}`, kind: 'bot' as const, level: 4 })),
  ],
});

describe('LocalConnection', () => {
  it('espone una vista per ogni posto umano e fa muovere i bot', async () => {
    const c = new LocalConnection(config(1, 2), { botDelayMs: 0 });
    expect(c.seats).toEqual([0]);
    const v0 = c.views().get(0)!;
    expect(v0.game.myHead).toBeGreaterThanOrEqual(0);
    expect(await c.act(0, { kind: 'rotate', pos: 5, steps: 1 })).toEqual({ ok: true });
    await new Promise((r) => setTimeout(r, 20));
    // i due bot hanno mosso e tocca di nuovo a noi (o la partita è finita)
    const v = c.views().get(0)!;
    expect(v.seq).toBeGreaterThanOrEqual(3);
    c.close();
  });

  it('con un solo telefono ci sono più posti, ognuno con la sua testa', () => {
    const c = new LocalConnection(config(3, 0), { botDelayMs: 0 });
    expect(c.seats).toEqual([0, 1, 2]);
    const heads = c.seats.map((s) => c.views().get(s)!.game.myHead);
    expect(new Set(heads).size).toBe(3);
    c.close();
  });

  it('un posto non di turno non può agire', async () => {
    const c = new LocalConnection(config(2, 0), { botDelayMs: 0 });
    expect(await c.act(1, { kind: 'close' })).toEqual({ ok: false, error: 'not-your-turn' });
    c.close();
  });

  it('avvisa gli ascoltatori a ogni cambio', async () => {
    const c = new LocalConnection(config(2, 0), { botDelayMs: 0 });
    let n = 0;
    c.subscribe(() => n++);
    await c.act(0, { kind: 'rotate', pos: 5, steps: 1 });
    expect(n).toBe(1);
    c.close();
  });
});

/** WebSocket finto collegato direttamente a un RoomHost. */
function bridge(host: RoomHost, peer: string) {
  const sockets: FakeSocket[] = [];
  class FakeSocket implements SocketLike {
    onopen: (() => void) | null = null;
    onmessage: ((ev: { data: string }) => void) | null = null;
    onclose: (() => void) | null = null;
    open = true;
    constructor() {
      sockets.push(this);
      queueMicrotask(() => this.onopen?.());
    }
    send(data: string) {
      host.message(peer, JSON.parse(data));
    }
    close() {
      this.open = false;
      host.disconnect(peer);
      this.onclose?.();
    }
  }
  return { create: () => new FakeSocket(), sockets };
}

describe('RemoteConnection', () => {
  function setup() {
    const room = new Room(config(2, 0));
    let sockets: { onmessage: ((ev: { data: string }) => void) | null }[] = [];
    const host = new RoomHost(room, ['t0', 't1'], (_peer, msg) => sockets.forEach((s) => s.onmessage?.({ data: JSON.stringify(msg) })), 'ROOM1');
    const br = bridge(host, 'p');
    sockets = br.sockets;
    const timers: (() => void)[] = [];
    const conn = new RemoteConnection({ url: 'ws://x', room: 'ROOM1', token: 't0', createSocket: () => br.create(), schedule: (fn) => void timers.push(fn) });
    return { conn, host, br, timers };
  }
  const tick = () => new Promise((r) => setTimeout(r, 0));

  it('si presenta, riceve il posto e la vista, e agisce', async () => {
    const { conn, host } = setup();
    await tick();
    expect(conn.status()).toBe('open');
    expect(conn.seats).toEqual([0]);
    const v = conn.views().get(0)!;
    expect(v.game.myHead).toBeGreaterThanOrEqual(0);
    expect(await conn.act(0, { kind: 'rotate', pos: 5, steps: 1 })).toEqual({ ok: true });
    expect(host.room.seq).toBe(1);
    expect(conn.views().get(0)!.seq).toBe(1);
    conn.close();
  });

  it('un errore del server arriva come esito, non come eccezione', async () => {
    const { conn } = setup();
    await tick();
    const r = await conn.act(0, { kind: 'rotate', pos: 9, steps: 1 });
    expect(r).toEqual({ ok: false, error: 'illegal' });
    conn.close();
  });

  it('gettone sbagliato: il collegamento si chiude', async () => {
    const room = new Room(config(2, 0));
    let sockets: { onmessage: ((ev: { data: string }) => void) | null }[] = [];
    const host = new RoomHost(room, ['t0', 't1'], (_p, msg) => sockets.forEach((s) => s.onmessage?.({ data: JSON.stringify(msg) })), 'ROOM1');
    const br = bridge(host, 'p');
    sockets = br.sockets;
    const conn = new RemoteConnection({ url: 'ws://x', room: 'ROOM1', token: 'sbagliato', createSocket: () => br.create() });
    await tick();
    expect(conn.status()).toBe('closed');
  });

  it('se cade il collegamento si ricollega e riprende lo stato', async () => {
    const { conn, br, timers } = setup();
    await tick();
    await conn.act(0, { kind: 'rotate', pos: 5, steps: 1 });
    br.sockets[0].close(); // caduta della rete
    expect(conn.status()).toBe('connecting');
    expect(timers).toHaveLength(1);
    timers[0]();
    await tick();
    expect(conn.status()).toBe('open');
    expect(conn.views().get(0)!.seq).toBe(1);
    conn.close();
  });
});
