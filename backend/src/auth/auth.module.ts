import { AuthenticationModule } from '@nestjs/authentication';
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ThrottlerModule } from '@nestjs/throttler';
import { DatabaseModule } from '../db/database.module.js';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { SessionProvider } from './session.provider.js';
import { PostgresSessionStore } from './session.store.js';

@Module({
  imports: [
    DatabaseModule,
    AuthenticationModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        session: {
          trustedOrigins: [config.getOrThrow<string>('FRONTEND_URL')],
          cookie: {
            secure: !['development', 'test'].includes(
              config.get<string>('NODE_ENV') ?? '',
            ),
          },
          absoluteTtl: '7d',
          idleTtl: '1d',
        },
      }),
    }),
    ThrottlerModule.forRoot([{ ttl: 60000, limit: 10 }]),
  ],
  controllers: [AuthController],
  providers: [AuthService, SessionProvider, PostgresSessionStore],
})
export class AuthModule {}
