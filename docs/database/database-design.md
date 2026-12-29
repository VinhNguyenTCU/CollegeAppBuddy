## Decisions

- One shared account for student + parent; one account, one student profile → profile columns merged into `users`.
- `school_facts` is hybrid: wide columns for numeric/date facts used in computation and filtering, JSONB `facts_detail` for text, policy, source, and notes.
- SAT section ranges get their own columns (`sat_ebrw_low/high`, `sat_math_low/high`); composite and section ranges are never summed.
- `plan_tasks`: gap engine suggests by default, user can edit; `source` + `edited_by_user` so engine re-runs never overwrite user-edited tasks.
- Join on UNITID, never on school name ("Saint John's University" is two schools: New York 195809, Minnesota 174792).
- Blank verified rows = school does not publish → NULL in wide columns; UI shows "not published", never an inferred number.

## ERD

```mermaid
erDiagram
    schools ||--|| school_facts : "unitid"
    users ||--o{ saved_schools : "user_id"
    schools ||--o{ saved_schools : "unitid"
    users ||--o{ plan_tasks : "user_id"
    schools |o--o{ plan_tasks : "unitid (nullable)"

    schools {
        int unitid PK
        text school_name
        text institution_type
        text state
        int ranking_rank
        int ranking_list_position
    }
    school_facts {
        int unitid PK, FK
        numeric total_cost_usd
        numeric international_aid_average_usd
        int international_aid_recipient_count
        numeric ielts_minimum
        numeric ielts_recommended
        int sat_low
        int sat_high
        int sat_ebrw_low
        int sat_ebrw_high
        int sat_math_low
        int sat_math_high
        numeric act_low
        numeric act_high
        numeric acceptance_rate
        numeric gpa_average
        text gpa_scale
        date application_deadline
        date financial_aid_deadline
        date scholarship_deadline
        jsonb facts_detail
    }
    users {
        uuid id PK
        text email UK
        text password_hash
        int grade
        numeric gpa_10
        text gpa_scale        numeric ielts
        int sat_total
        int sat_ebrw
        int sat_math
        int act
        numeric budget_usd_per_year
        boolean needs_aid
        text target_term
        timestamptz created_at
        timestamptz updated_at
    }
    saved_schools {
        uuid user_id PK, FK
        int unitid PK, FK
        text status
        text note
        timestamptz created_at
    }
    plan_tasks {
        uuid id PK
        uuid user_id FK
        int unitid FK
        text title
        date due_date
        text status
        text source
        boolean edited_by_user
        timestamptz created_at
    }
```

## Tables

### schools

257-school catalog from `schools.csv`. Primary key `unitid` (IPEDS). Columns: `school_name`, `institution_type`, `state`, `ranking_rank`, `ranking_list_position`.

### school_facts

One row per school (hybrid wide + JSONB), ingested from `school_facts.csv` (257 × 18 fact types = 4,626 rows) by Tran's importer: pivot 18 fact rows into one wide row + `facts_detail`.

Wide columns (nullable; NULL = not published): `total_cost_usd`, `international_aid_average_usd`, `international_aid_recipient_count`, `ielts_minimum`, `ielts_recommended`, `sat_low/high`, `sat_ebrw_low/high`, `sat_math_low/high`, `act_low/high`, `acceptance_rate`, `gpa_average`, `gpa_scale`, `application_deadline`, `financial_aid_deadline`, `scholarship_deadline`.

`facts_detail` JSONB: per fact type — `value_text`, `source_url`, `source_section`, `data_year`, `notes`, `conditions`, `applicable_term`, `applicant_group`, `extraction_method`, `checked_at`, `status`. Includes the text facts: aid policy, merit policy, IELTS waiver, test policy, special conditions, GPA distribution bands.

### users
One account, one profile. `id` UUID primary key, `email` unique constraint, `password_hash`. Nullable profile columns (filled in gradually): `grade`, `gpa_10`, `gpa_scale`, `ielts`, `sat_total`, `sat_ebrw`, `sat_math`, `act`, `budget_usd_per_year`, `needs_aid`, `target_term`. `created_at`, `updated_at`.

### saved_schools

Many-to-many junction table between `users` and `schools`. Composite primary key (`user_id`, `unitid`). `status` (considering / applying / submitted), `note`, `created_at`.

### plan_tasks

Monthly plan + deadline tracker. `id` UUID primary key, foreign key `user_id`, nullable foreign key `unitid` (general tasks not tied to a school). `title`, `due_date`, `status`, `source` (`engine_suggested` / `user_created`), `edited_by_user` boolean, `created_at`. Engine re-runs only update `engine_suggested` tasks the user has not edited.

## Indexes and constraints

- Indexes: `school_facts(total_cost_usd)`, `school_facts(acceptance_rate)`, `school_facts(application_deadline)`.
- Check constraints: `acceptance_rate` 0–100; `ielts_minimum`/`ielts_recommended` 0–9; `gpa_scale` ∈ {`4.0`, `weighted`, `100-point`, `not_published`}; `saved_schools.status`, `plan_tasks.status`, `plan_tasks.source` per agreed enums.
- Foreign keys: `school_facts.unitid` → `schools.unitid`; `saved_schools.user_id` → `users.id` ON DELETE CASCADE; `saved_schools.unitid` → `schools.unitid`; `plan_tasks.user_id` → `users.id` ON DELETE CASCADE; `plan_tasks.unitid` → `schools.unitid` ON DELETE SET NULL.

## GPA conversion

Vietnamese students report GPA on the 10-point scale; `users.gpa_10` stores the original value and `users.gpa_scale` its scale (`10` default, `4.0` for international-school students). There is no official conversion standard. The gap engine converts 10-point GPA to the 4.0 scale by linear interpolation within the Ministry of Education bands (Circular 08/2021): 8.5–10.0 → 3.7–4.0; 7.0–8.4 → 3.0–3.6; 5.5–6.9 → 2.0–2.9; 4.0–5.4 → 1.0–1.9; below 4.0 → 0. The UI labels converted GPA as a reference estimate; US schools read the original transcript.

## Ingest notes

- Join on UNITID, never on school name.
- 18 GPA rows off the 4.0 scale are flagged in `gpa_scale` (17 weighted, 1 on a 100-point scale); GPA ≤ 4.0 defaults to the 4.0 scale, so weighted-but-≤4.0 rows are not caught by the flag.
- Average aid is historical context, not a promised post-aid cost for an individual student.
