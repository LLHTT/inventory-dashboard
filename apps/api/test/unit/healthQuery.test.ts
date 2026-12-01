import { createServer, type AddressInfo, type Socket } from 'node:net';
import { describe, expect, it, onTestFinished } from 'vitest';
import { createDatabase } from '../../src/shared/db/client';

// PostgreSQL's AuthenticationOk and ReadyForQuery messages.
const READY = Buffer.from([82, 0, 0, 0, 8, 0, 0, 0, 0, 90, 0, 0, 0, 5, 73]);

describe('a database that connects and then stops answering', () => {
  it('fails the health query and lets the connection go', async () => {
    const sockets: Socket[] = [];
    const server = createServer((socket) => {
      sockets.push(socket);
      // Answers the start of the connection, and no query after it.
      socket.once('data', () => socket.write(READY));
    });
    await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
    onTestFinished(() => {
      for (const socket of sockets) socket.destroy();
      server.close();
    });
    const { port } = server.address() as AddressInfo;
    const database = createDatabase(
      `postgres://inventory:inventory@127.0.0.1:${port}/inventory`,
      () => {},
    );

    await expect(database.ping()).rejects.toThrow();
    // Without the query's own limit, the pool would wait for this connection for ever.
    await expect(database.close()).resolves.toBeUndefined();
  }, 10_000);
});
