# PostgreSQL and database schema setup

Run the commands below in PowerShell from the repository root. CollegeAppBuddy
uses PostgreSQL 18 in Docker and runs Drizzle Kit in the backend npm workspace.
Docker maps `127.0.0.1:5434` to port `5432` inside the container.

## 1. Start PostgreSQL

Install Node.js 24 and start Docker Desktop. On a fresh checkout, install
the locked dependencies and create only the missing environment files.

```powershell
npm.cmd ci
if (!(Test-Path .env)) { Copy-Item .env.example .env }
if (!(Test-Path backend/.env)) { Copy-Item backend/.env.example backend/.env }
```

Before the first startup, set a local password in the root `.env`. The
[Compose file](../../compose.yaml) reads `POSTGRES_USER`, `POSTGRES_PASSWORD`,
and `POSTGRES_DB` to initialize the database on an empty volume. Keep the
default user `collegeappbuddy` and database `collegeappbuddy_dev` for this guide.

```powershell
docker compose up -d --wait postgres
docker compose ps
```

Expect the service to be healthy. If it fails, check `docker compose logs postgres`.
Changing the root password variable after initialization leaves the existing
database password unchanged. Keep the original password for an existing volume.

## 2. Configure the backend connection

In `backend/.env`, set the connection URL using the same password. URL-encode
special characters in the password portion of the URL. Keep both `.env` files local.

```dotenv
DATABASE_URL=postgresql://collegeappbuddy:REPLACE_ME@127.0.0.1:5434/collegeappbuddy_dev
```

Test the host port and credentials from the repo root. This command uses the
same PostgreSQL driver as Drizzle and prints the database name.

```powershell
node --env-file=backend/.env --input-type=module -e "import pg from 'pg'; const client = new pg.Client({connectionString: process.env.DATABASE_URL}); await client.connect(); console.log((await client.query('select current_database()')).rows); await client.end()"
```

Expect `collegeappbuddy_dev`. An existing shell variable named `DATABASE_URL`
takes precedence over the file. Check that it targets this project before migrating.

## 3. Check the Drizzle configuration

[drizzle.config.ts](../../backend/drizzle.config.ts) loads `backend/.env`,
selects the PostgreSQL dialect, reads `src/db/schema.ts`, and writes migrations
to `backend/drizzle/`. Run Drizzle commands with `-w backend` so these paths
resolve from the backend workspace. The configuration is for the migration CLI.

At runtime, NestJS loads `DATABASE_URL` from the environment or `backend/.env`.
Start PostgreSQL before running `npm run dev:backend`. The backend checks
connectivity with `SELECT 1` during startup and closes its pool on shutdown.
Apply migrations separately to create or update tables.

For database access in a feature module, import
[DatabaseModule](../../backend/src/db/database.module.ts) and inject
[DatabaseService](../../backend/src/db/database.service.ts) into the feature
service. Use `this.database.db.select().from(schools)` with the `schools`
table from `schema.ts` and the injected service named `database`.

## 4. Review the schema

[schema.ts](../../backend/src/db/schema.ts) implements the
[database design](database-design.md). Editing TypeScript alone leaves the
running database unchanged.

| Table           | Purpose and constraints                                                                                                                              |
| --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `schools`       | Identifies each institution by IPEDS UNITID.                                                                                                         |
| `users`         | Stores one shared family login and one student profile. Email is unique and profile fields are optional.                                             |
| `school_facts`  | Uses UNITID as both primary and foreign key, allowing at most one facts row per school. Cost, acceptance rate, and application deadline are indexed. |
| `saved_schools` | The composite key prevents an account from saving the same school twice.                                                                             |
| `plan_tasks`    | Each task belongs to an account and may reference a school. Deleting that school clears the task's school reference.                                 |

Deleting an account removes its saved schools and tasks. Existing facts or
saved links block school deletion. The planner must restrict regeneration to
untouched suggestions for the current account. New saves default to
`considering` and tasks to `todo`. Supply both `source` and `edited_by_user`
when creating tasks.

## 5. Generate and apply migrations

**On a fresh checkout with committed migrations**, skip generation and apply
the existing migrations. **If creating the first migration**, run the following
once and review the SQL before applying it.

```powershell
npm.cmd exec -w backend -- drizzle-kit generate --name=initial
Get-ChildItem backend/drizzle -Filter *.sql | Get-Content
```

Expect five tables, five foreign keys, seven check constraints, and three
explicit indexes. Apply pending migrations to the configured database.

```powershell
npm.cmd exec -w backend -- drizzle-kit migrate
```

For later schema changes, generate a migration with a descriptive name, review
the SQL, and migrate again. Commit the SQL and Drizzle metadata together with
the schema change.

## 6. Verify the tables

```powershell
docker compose exec postgres psql -U collegeappbuddy -d collegeappbuddy_dev
```

At the psql prompt, list the tables and inspect their keys and indexes.

```text
\dt public.*
\d school_facts
\d saved_schools
\d plan_tasks
\q
```

Expect all five tables from Step 4. Run `npm run test:e2e -w backend` from
the repository root to verify NestJS can query the migrated school catalog.
The backend end-to-end tests require a running, migrated PostgreSQL database.
The initial migration creates empty tables.
Import schools before loading facts, joining by UNITID. To pause PostgreSQL
while keeping the data, run `docker compose stop postgres`.
