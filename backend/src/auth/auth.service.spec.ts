import { PasswordHasher, SignInService } from '@nestjs/authentication';
import { UnauthorizedException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { DatabaseService } from '../db/database.service.js';
import { AuthService } from './auth.service.js';

describe('AuthService', () => {
  it('still verifies the password for an unknown email and never starts a session', async () => {
    const verify = vi.fn().mockResolvedValue(false);
    const signIn = vi.fn();
    const query = {
      select: vi.fn().mockReturnThis(),
      from: vi.fn().mockReturnThis(),
      where: vi.fn().mockResolvedValue([]),
    };
    const module = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: DatabaseService, useValue: { db: query } },
        { provide: PasswordHasher, useValue: { verify } },
        { provide: SignInService, useValue: { signIn } },
      ],
    }).compile();
    await expect(
      module.get(AuthService).login('missing@example.org', 'test-only'),
    ).rejects.toBeInstanceOf(UnauthorizedException);
    expect(verify).toHaveBeenCalledWith('test-only', undefined);
    expect(signIn).not.toHaveBeenCalled();
    await module.close();
  });
});
