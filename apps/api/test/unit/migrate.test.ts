import { createServer, type AddressInfo, type Socket } from 'node:net';
import { describe, expect, it, onTestFinished } from 'vitest';
import { migrateDatabase } from '../../src/shared/db/migrate';

describe('migrations without an answering database', () => {
  it('gives up on a server that never answers', async () => {
    const sockets: Socket[] = [];
    const server = createServer((socket) => sockets.push(socket));
    await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
    onTestFinished(() => {
      for (const socket of sockets) socket.destroy();
      server.close();
    });
    const { port } = server.address() as AddressInfo;
    const url = `postgres://inventory:inventory@127.0.0.1:${port}/inventory`;

    await expect(migrateDatabase(url, 200)).rejects.toThrow();
  });
});
