import assert from 'node:assert/strict';
import { test } from 'node:test';
import { openDatabase } from '../server/db.ts';
import { hashPassword, loginService, logout, sessionProfile } from '../server/auth.ts';

test('password hashing, sign-in, logout, and session expiration', async (context) => {
  const db = openDatabase(':memory:');
  context.after(() => db.close());

  const password = 'Fictional test password';
  const email = 'student@example.test';
  const hash = hashPassword(password);
  assert.match(hash, /^scrypt:/);
  assert.notEqual(hashPassword(password), hash, 'Each password hash should use its own salt');
  db.prepare("INSERT INTO users VALUES (1, ?, 'Test Student', 'TEST-001', 'Student', ?)").run(email, hash);
  db.prepare("INSERT INTO students VALUES (1, 'Test Programme')").run();

  const request = { headers: {}, ip: '127.0.0.1' } as Parameters<typeof sessionProfile>[1];
  let cookie = '';
  const response = {
    cookie(name: string, value: string, options: { httpOnly: boolean; secure: boolean; sameSite: string }) {
      assert.equal(options.httpOnly, true);
      assert.equal(options.secure, true);
      assert.equal(options.sameSite, 'lax');
      cookie = `${name}=${value}`;
    },
    clearCookie() {},
  } as unknown as Parameters<typeof logout>[2];

  const login = loginService(db, true);
  await assert.rejects(login(request, response, email, 'wrong'), { status: 401 });
  assert.equal((await login(request, response, email, password)).role, 'Student');
  const signedIn = { ...request, headers: { cookie } } as Parameters<typeof sessionProfile>[1];
  assert.equal(sessionProfile(db, signedIn)?.id, 1);
  logout(db, signedIn, response, true);
  assert.equal(sessionProfile(db, signedIn), null);

  await login(request, response, email, password);
  const expiringSession = { ...request, headers: { cookie } } as Parameters<typeof sessionProfile>[1];
  assert.equal(sessionProfile(db, expiringSession)?.id, 1, 'The new session should work before expiry');
  db.prepare('UPDATE sessions SET expires_at = ?').run('2000-01-01T00:00:00.000Z');
  assert.equal(sessionProfile(db, expiringSession), null, 'An expired session should be refused');
});
