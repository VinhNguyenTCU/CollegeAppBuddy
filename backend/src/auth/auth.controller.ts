import { Public } from '@nestjs/authentication';
import {
  BadRequestException,
  Body,
  Controller,
  HttpCode,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import { z } from 'zod';
import { AuthService } from './auth.service.js';

const login = z.object({
  email: z.string().trim().toLowerCase().max(254).pipe(z.email()),
  password: z.string().min(1).max(128),
});
const registration = login.extend({ password: z.string().min(8).max(128) });

function credentials(schema: typeof login, body: unknown) {
  const result = schema.safeParse(body);
  if (!result.success) {
    const fields: Record<string, string> = {};
    for (const issue of result.error.issues) {
      fields[String(issue.path[0] ?? 'body')] ??= issue.message;
    }
    throw new BadRequestException({
      message: 'Invalid credentials format',
      fields,
    });
  }
  return result.data;
}

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Public()
  @UseGuards(ThrottlerGuard)
  @Post('register')
  register(@Body() body: unknown) {
    const { email, password } = credentials(registration, body);
    return this.auth.register(email, password);
  }

  @Public()
  @UseGuards(ThrottlerGuard)
  @Post('login')
  @HttpCode(200)
  login(@Body() body: unknown) {
    const { email, password } = credentials(login, body);
    return this.auth.login(email, password);
  }

  @Post('logout')
  @HttpCode(204)
  logout() {
    return this.auth.logout();
  }
}
