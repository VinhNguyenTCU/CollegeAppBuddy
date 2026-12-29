import { sql } from 'drizzle-orm';
import {
  boolean,
  check,
  date,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core';

const createdAt = () =>
  timestamp('created_at', { withTimezone: true }).defaultNow().notNull();

export const schools = pgTable('schools', {
  unitid: integer('unitid').primaryKey(),
  schoolName: text('school_name').notNull(),
  institutionType: text('institution_type'),
  state: text('state'),
  rankingRank: integer('ranking_rank'),
  rankingListPosition: integer('ranking_list_position'),
});

export const users = pgTable('users', {
  id: uuid('id').defaultRandom().primaryKey(),
  email: text('email').unique().notNull(),
  passwordHash: text('password_hash').notNull(),
  grade: integer('grade'),
  gpa: numeric('gpa'),
  ielts: numeric('ielts'),
  satTotal: integer('sat_total'),
  satEbrw: integer('sat_ebrw'),
  satMath: integer('sat_math'),
  act: integer('act'),
  budgetUsdPerYear: numeric('budget_usd_per_year'),
  needsAid: boolean('needs_aid'),
  targetTerm: text('target_term'),
  createdAt: createdAt(),
  updatedAt: timestamp('updated_at', { withTimezone: true })
    .defaultNow()
    .notNull()
    .$onUpdate(() => new Date()),
});

export const sessions = pgTable(
  'sessions',
  {
    // Nest supplies the token digest. The raw token stays in the HttpOnly cookie.
    id: text('id').primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    lastActiveAt: timestamp('last_active_at', { withTimezone: true }).notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    index('sessions_user_idx').on(t.userId),
    index('sessions_expiry_idx').on(t.expiresAt),
  ],
);

export const schoolFacts = pgTable(
  'school_facts',
  {
    unitid: integer('unitid')
      .primaryKey()
      .references(() => schools.unitid),
    totalCostUsd: numeric('total_cost_usd'),
    internationalAidAverageUsd: numeric('international_aid_average_usd'),
    internationalAidRecipientCount: integer(
      'international_aid_recipient_count',
    ),
    ieltsMinimum: numeric('ielts_minimum'),
    ieltsRecommended: numeric('ielts_recommended'),
    satLow: integer('sat_low'),
    satHigh: integer('sat_high'),
    satEbrwLow: integer('sat_ebrw_low'),
    satEbrwHigh: integer('sat_ebrw_high'),
    satMathLow: integer('sat_math_low'),
    satMathHigh: integer('sat_math_high'),
    actLow: integer('act_low'),
    actHigh: integer('act_high'),
    acceptanceRate: numeric('acceptance_rate'),
    gpaAverage: numeric('gpa_average'),
    gpaScale: text('gpa_scale', {
      enum: ['4.0', 'weighted', '100-point', 'not_published'],
    }),
    applicationDeadline: date('application_deadline'),
    financialAidDeadline: date('financial_aid_deadline'),
    scholarshipDeadline: date('scholarship_deadline'),
    factsDetail: jsonb('facts_detail').notNull().default({}),
  },
  (t) => [
    index('school_facts_cost_idx').on(t.totalCostUsd),
    index('school_facts_acceptance_idx').on(t.acceptanceRate),
    index('school_facts_deadline_idx').on(t.applicationDeadline),
    check('acceptance_range', sql`${t.acceptanceRate} between 0 and 100`),
    check('ielts_min_range', sql`${t.ieltsMinimum} between 0 and 9`),
    check('ielts_rec_range', sql`${t.ieltsRecommended} between 0 and 9`),
    check(
      'gpa_scale_values',
      sql`${t.gpaScale} in ('4.0','weighted','100-point','not_published')`,
    ),
  ],
);

export const savedSchools = pgTable(
  'saved_schools',
  {
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    unitid: integer('unitid')
      .notNull()
      .references(() => schools.unitid),
    status: text('status', { enum: ['considering', 'applying', 'submitted'] })
      .notNull()
      .default('considering'),
    note: text('note'),
    createdAt: createdAt(),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.unitid] }),
    check(
      'saved_status',
      sql`${t.status} in ('considering','applying','submitted')`,
    ),
  ],
);

export const planTasks = pgTable(
  'plan_tasks',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    unitid: integer('unitid').references(() => schools.unitid, {
      onDelete: 'set null',
    }),
    title: text('title').notNull(),
    dueDate: date('due_date'),
    status: text('status', { enum: ['todo', 'doing', 'done'] })
      .notNull()
      .default('todo'),
    source: text('source', {
      enum: ['engine_suggested', 'user_created'],
    }).notNull(),
    editedByUser: boolean('edited_by_user').notNull(),
    createdAt: createdAt(),
  },
  (t) => [
    check('task_status', sql`${t.status} in ('todo','doing','done')`),
    check(
      'task_source',
      sql`${t.source} in ('engine_suggested','user_created')`,
    ),
  ],
);
