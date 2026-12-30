import {
  AuthenticationRegistry,
  SessionCookieProvider,
  type SessionRecord,
} from '@nestjs/authentication';
import { Injectable } from '@nestjs/common';
import type { users } from '../db/schema.js';

export type Account = Pick<typeof users.$inferSelect, 'id' | 'email'>;

declare module '@nestjs/authentication' {
  interface AuthenticationTypes {
    user: Account;
    sessionExtra: Account;
  }
}

@Injectable()
export class SessionProvider extends SessionCookieProvider<Account> {
  constructor(registry: AuthenticationRegistry) {
    super();
    registry.registerProvider(this);
  }

  validate(session: SessionRecord) {
    return session.extra ?? null;
  }
}
