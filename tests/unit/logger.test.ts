import { Writable } from 'node:stream';
import pino from 'pino';
import { describe, expect, it } from 'vitest';
import { loggerOptions } from '../../apps/api/src/logger.js';

describe('structured logger redaction', () => {
  it('removes request credentials and response session cookies', () => {
    let output = '';
    const destination = new Writable({
      write(chunk, _encoding, callback) {
        output += chunk.toString();
        callback();
      },
    });
    const testLogger = pino(loggerOptions, destination);

    testLogger.info({
      req: {
        headers: {
          cookie: 'incoming-session-secret',
          authorization: 'Bearer incoming-token',
        },
      },
      res: {
        headers: {
          'set-cookie': ['outgoing-session-secret'],
          'content-type': 'application/json',
        },
      },
    });

    expect(output).not.toContain('incoming-session-secret');
    expect(output).not.toContain('incoming-token');
    expect(output).not.toContain('outgoing-session-secret');
    expect(output).toContain('application/json');
  });
});
