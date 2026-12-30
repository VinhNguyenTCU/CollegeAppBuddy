import {
  AuthenticationStorage,
  type SessionRecord,
  type SessionStore,
} from '@nestjs/authentication';
import { Injectable } from '@nestjs/common';
import { and, eq, getTableColumns, lt, lte } from 'drizzle-orm';
import { DatabaseService } from '../db/database.service.js';
import { sessions, users } from '../db/schema.js';

@Injectable()
export class PostgresSessionStore implements SessionStore {
  constructor(
    private readonly database: DatabaseService,
    storage: AuthenticationStorage,
  ) {
    storage.registerSource({ sessions: this });
  }

  async createSession(record: SessionRecord) {
    const { db } = this.database;
    await db.delete(sessions).where(lte(sessions.expiresAt, record.createdAt));
    await db.insert(sessions).values(record);
  }

  async getSession(id: string) {
    const [session] = await this.database.db
      .select({
        ...getTableColumns(sessions),
        extra: { id: users.id, email: users.email },
      })
      .from(sessions)
      .innerJoin(users, eq(users.id, sessions.userId))
      .where(eq(sessions.id, id));
    return session;
  }

  async touchSession(id: string, lastActiveAt: Date) {
    await this.database.db
      .update(sessions)
      .set({ lastActiveAt })
      .where(and(eq(sessions.id, id), lt(sessions.lastActiveAt, lastActiveAt)));
  }

  async deleteSession(id: string) {
    const result = await this.database.db
      .delete(sessions)
      .where(eq(sessions.id, id));
    return result.rowCount === 1;
  }

  async listUserSessions(userId: string) {
    return this.database.db
      .select()
      .from(sessions)
      .where(eq(sessions.userId, userId));
  }

  async deleteUserSessions(userId: string) {
    await this.database.db.delete(sessions).where(eq(sessions.userId, userId));
  }
}
