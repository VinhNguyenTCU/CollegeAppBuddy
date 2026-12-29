import { randomUUID } from 'node:crypto';
import { PasswordHasher } from '@nestjs/authentication';
import { Test, TestingModule } from '@nestjs/testing';
import { eq } from 'drizzle-orm';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { DatabaseService } from '../src/db/database.service.js';
import { schools, users, sessions } from '../src/db/schema.js';
import { configureApp } from '../src/configure-app.js';

describe('CollegeAppBuddy API (e2e)', () => {
  let app: INestApplication<App>;
  const email = `test-${randomUUID()}@example.org`;
  const password = 'test-only password';
  const credentials = { email, password };
  const auth = '/api/v1/auth';
  const me = '/api/v1/me';
  const api = () => request(app.getHttpServer());

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PasswordHasher)
      .useValue(new PasswordHasher({ logN: 10 }))
      .compile();

    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();
  });

  it('requires a session and rejects untrusted origins and invalid inputs', async () => {
    await api().get(me).expect(401);
    await api()
      .post(auth + '/logout')
      .expect(401);
    await api()
      .post(auth + '/register')
      .set('Origin', 'https://untrusted.invalid')
      .send(credentials)
      .expect(403);
    const invalid = await api()
      .post(auth + '/register')
      .send({ email: 'invalid', password: 'short' })
      .expect(400);
    expect(invalid.body.error).toMatchObject({
      code: 'VALIDATION_ERROR',
      fields: { email: expect.any(String), password: expect.any(String) },
    });
  });

  it('creates, rotates and revokes sessions without exposing password hashes', async () => {
    const register = await api()
      .post(auth + '/register')
      .set('Origin', process.env.FRONTEND_URL!)
      .send({ ...credentials, email: ' ' + email.toUpperCase() + ' ' })
      .expect(201);
    const id = register.body.id;
    expect(register.body).toEqual({ email, id: expect.any(String) });
    const cookie = register.headers['set-cookie'][0];
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/SameSite=Lax/i);
    const original = cookie.split(';')[0];
    const profile = await api().get(me).set('Cookie', original).expect(200);
    expect(profile.body).toMatchObject({
      id,
      email,
      profile: { grade: null, gpa: null, budget_usd_per_year: null },
    });
    expect(profile.body).not.toHaveProperty('passwordHash');
    await api()
      .post(auth + '/register')
      .send(credentials)
      .expect(409);
    const wrong = await api()
      .post(auth + '/login')
      .send({ email, password: 'incorrect' })
      .expect(401);
    const missing = await api()
      .post(auth + '/login')
      .send({ email: 'missing-' + email, password })
      .expect(401);
    expect(wrong.body).toEqual(missing.body);
    const login = await api()
      .post(auth + '/login')
      .set('Cookie', original)
      .send(credentials)
      .expect(200);
    expect(login.body).toEqual({ email, id });
    const current = login.headers['set-cookie'][0].split(';')[0];
    expect(current).not.toEqual(original);
    await api().get(me).set('Cookie', original).expect(401);
    await api().get(me).set('Cookie', current).expect(200);
    await api()
      .post(auth + '/logout')
      .set('Cookie', current)
      .expect(204)
      .expect('Set-Cookie', /Max-Age=0/i);
    await api().get(me).set('Cookie', current).expect(401);
    expect(
      await app
        .get(DatabaseService)
        .db.$count(sessions, eq(sessions.userId, id)),
    ).toBe(0);
  });

  it('rejects an expired session even if the browser still sends the cookie', async () => {
    const expiredEmail = 'expiry-' + email;
    const response = await api()
      .post(auth + '/register')
      .send({ email: expiredEmail, password })
      .expect(201);
    const cookie = response.headers['set-cookie'][0].split(';')[0];
    const { db } = app.get(DatabaseService);
    try {
      await db
        .update(sessions)
        .set({ expiresAt: new Date(0) })
        .where(eq(sessions.userId, response.body.id));
      await api().get(me).set('Cookie', cookie).expect(401);
    } finally {
      await db.delete(users).where(eq(users.email, expiredEmail));
    }
  });

  it('can count schools in the migrated catalog', async () => {
    const { db } = app.get(DatabaseService);
    expect(await db.$count(schools)).toBeGreaterThanOrEqual(0);
  });

  afterAll(async () => {
    if (!app) return;
    try {
      await app
        .get(DatabaseService)
        .db.delete(users)
        .where(eq(users.email, email));
    } finally {
      await app.close();
    }
  });
});
