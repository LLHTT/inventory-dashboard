import { describe, expect, it } from 'vitest';
import { loadDatabaseSettings, loadSettings } from '../../src/shared/config/settings';

const valid = {
  DATABASE_URL: 'postgres://inventory:secret-value@127.0.0.1:5432/inventory',
  APP_ENV: 'development',
  PORT: '3000',
  LOG_LEVEL: 'info',
  SESSION_SECRET: 'secret-value-of-at-least-32-characters',
  COOKIE_SECURE: 'false',
};

describe('settings', () => {
  it('reads the settings of the API', () => {
    expect(loadSettings(valid)).toEqual({
      ...valid,
      PORT: 3000,
      COOKIE_SECURE: false,
      API_HOST: '127.0.0.1',
    });
  });

  it.each(Object.keys(valid))('names a missing %s, with no default', (name) => {
    expect(() => loadSettings({ ...valid, [name]: undefined })).toThrow(`${name}:`);
  });

  it.each([
    ['DATABASE_URL', ''],
    ['DATABASE_URL', 'mysql://inventory:secret-value@127.0.0.1/inventory'],
    ['APP_ENV', 'staging'],
    ['PORT', ''],
    ['PORT', '0'],
    ['PORT', '70000'],
    ['PORT', '3000x'],
    ['LOG_LEVEL', 'loud'],
    ['SESSION_SECRET', 'secret-value-too-short'],
    ['COOKIE_SECURE', ''],
    ['COOKIE_SECURE', 'yes'],
    ['TRUSTED_PROXY', 'true'],
    ['API_HOST', 'localhost'],
    ['TRUSTED_PROXY', '127.0.0.1,proxy'],
    ['TRUSTED_PROXY', '10.0.0.0/64'],
  ])('names an invalid %s "%s"', (name, value) => {
    expect(() => loadSettings({ ...valid, [name]: value })).toThrow(`${name}:`);
  });

  it.each([
    [' ', undefined],
    ['', undefined],
    [' 127.0.0.1, ', '127.0.0.1'],
    ['10.0.0.0/8,::1', '10.0.0.0/8,::1'],
  ])('reads the trusted proxies "%s"', (value, expected) => {
    expect(loadSettings({ ...valid, TRUSTED_PROXY: value }).TRUSTED_PROXY).toBe(expected);
  });

  it('listens on this machine unless an address is given', () => {
    expect(loadSettings(valid).API_HOST).toBe('127.0.0.1');
    expect(loadSettings({ ...valid, API_HOST: '0.0.0.0' }).API_HOST).toBe('0.0.0.0');
    // The shell's own variable of the shorter name is not read.
    expect(loadSettings({ ...valid, HOST: 'a-machine-name' }).API_HOST).toBe('127.0.0.1');
  });

  it('names every problem and never prints a value', () => {
    const load = () =>
      loadSettings({ ...valid, DATABASE_URL: 'secret-value', PORT: 'secret-value' });

    expect(load).toThrow(/DATABASE_URL:[\s\S]*PORT:/);
    expect(load).not.toThrow('secret-value');
  });

  it('needs only the database address for the command line', () => {
    const { DATABASE_URL } = valid;

    expect(loadDatabaseSettings({ DATABASE_URL })).toEqual({ DATABASE_URL });
  });
});
