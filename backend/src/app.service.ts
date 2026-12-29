import { Injectable, UnauthorizedException } from '@nestjs/common';
import { eq } from 'drizzle-orm';
import { DatabaseService } from './db/database.service.js';
import { users } from './db/schema.js';

@Injectable()
export class AppService {
  constructor(private readonly database: DatabaseService) {}

  async getMe(id: string) {
    const [account] = await this.database.db
      .select({
        id: users.id,
        email: users.email,
        profile: {
          grade: users.grade,
          gpa: users.gpa,
          ielts: users.ielts,
          sat_total: users.satTotal,
          sat_ebrw: users.satEbrw,
          sat_math: users.satMath,
          act: users.act,
          budget_usd_per_year: users.budgetUsdPerYear,
          needs_aid: users.needsAid,
          target_term: users.targetTerm,
        },
      })
      .from(users)
      .where(eq(users.id, id));
    if (!account) throw new UnauthorizedException();
    const { profile } = account;
    return {
      ...account,
      profile: {
        ...profile,
        gpa: profile.gpa === null ? null : Number(profile.gpa),
        ielts: profile.ielts === null ? null : Number(profile.ielts),
        budget_usd_per_year:
          profile.budget_usd_per_year === null
            ? null
            : Number(profile.budget_usd_per_year),
      },
    };
  }
}
