import { errorEnvelopeSchema } from '@inventory/contracts';
import { createServer, type AddressInfo, type Server, type Socket } from 'node:net';
import { describe, expect, it, onTestFinished } from 'vitest';
import { buildServer } from '../../src/app/server';
import { createDatabase } from '../../src/shared/db/client';

const listen = (server: Server) =>
  new Promise<number>((done) =>
    server.listen(0, '127.0.0.1', () => done((server.address() as AddressInfo).port)),
  );

/** A port that nothing listens on. */
async function closedPort() {
  const server = createServer();
  const port = await listen(server);
  await new Promise((done) => server.close(done));
  return port;
}

/** A server that accepts a connection and never answers it. */
async function silentPort() {
  const sockets: Socket[] = [];
  const server = createServer((socket) => sockets.push(socket));
  const port = await listen(server);
  onTestFinished(() => {
    for (const socket of sockets) socket.destroy();
    server.close();
  });
  return port;
}

describe('health without a database', () => {
  it.each([
    ['is down', closedPort],
    ['never answers', silentPort],
  ])(
    'answers 503 in time when the database %s',
    async (_, port) => {
      const url = `postgres://inventory:secret-value@127.0.0.1:${await port()}/inventory`;
      const database = createDatabase(url, () => {});
      const app = buildServer({ ping: database.ping, logger: false });
      onTestFinished(async () => {
        await app.close();
        await database.close();
      });

      const started = Date.now();
      const response = await app.inject({ method: 'GET', url: '/api/health' });

      expect(Date.now() - started).toBeLessThan(5000);
      expect(response.statusCode).toBe(503);
      const { error } = errorEnvelopeSchema.parse(response.json());
      expect(error).toEqual({
        code: 'INTERNAL',
        message: 'The service is unavailable.',
        requestId: expect.stringMatching(/.+/),
      });
      // No address, credential or stack trace.
      expect(response.body).not.toMatch(/127\.0\.0\.1|secret-value|ECONNREFUSED| at /);
    },
    10_000,
  );
});
