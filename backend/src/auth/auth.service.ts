import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { PasswordHasher, SignInService } from '@nestjs/authentication';
import { eq } from 'drizzle-orm';
import { DatabaseService } from '../db/database.service.js';
import { users } from '../db/schema.js';

const identity = { id: users.id, email: users.email };

@Injectable()
export class AuthService {
  constructor(
    private readonly database: DatabaseService,
    private readonly passwords: PasswordHasher,
    private readonly signIn: SignInService,
  ) {}

  async register(email: string, password: string) {
    const passwordHash = await this.passwords.hash(password);
    const [user] = await this.database.db
      .insert(users)
      .values({ email, passwordHash })
      .onConflictDoNothing({ target: users.email })
      .returning(identity);
    if (!user) throw new ConflictException('Email already registered');
    await this.signIn.signIn(user.id, { method: 'password' });
    return user;
  }

  async login(email: string, password: string) {
    const [user] = await this.database.db
      .select({ ...identity, passwordHash: users.passwordHash })
      .from(users)
      .where(eq(users.email, email));
    const valid = await this.passwords.verify(password, user?.passwordHash);
    if (!valid || !user)
      throw new UnauthorizedException('Invalid email or password');
    await this.signIn.signIn(user.id, { method: 'password' });
    return { id: user.id, email: user.email };
  }

  async logout() {
    if (!(await this.signIn.signOut())) throw new UnauthorizedException();
  }
}
