## Decisions

- Gap analysis is **on-the-fly**: computed when the user clicks, results are not stored. The student profile is stored in `users`; analysis reads the stored profile plus school data each run.
- `POST /gap-analysis` takes filters in the request and returns **only schools matching the filters**.
- Gap analysis returns labels, signals, and numbers — never prose. Prose is `POST /explain` (LLM layer), which only verbalizes computed signals with citations.
- Auth: **session cookie** (httpOnly). One error format for every endpoint.

## Auth

Session cookie set on login/register, cleared on logout. All endpoints except `POST /auth/register` and `POST /auth/login` require a valid session; otherwise `401`.

Use `credentials: 'include'` on browser requests from the configured `FRONTEND_URL`.
The HttpOnly, SameSite=Lax cookie requires HTTPS outside development and test.
Sessions expire after one idle day or seven days total. Signing in replaces
the current browser session. Other devices can stay signed in.

Email addresses are trimmed and lowercased. Registration accepts passwords
of 8–128 characters. Login and registration each allow 10 attempts per IP
per minute per API instance. Additional attempts return `429`. Untrusted
cross-origin writes return `403`.

### POST /auth/register

Request: `{ "email": "string", "password": "string" }`
Response `201`: `{ "id": "uuid", "email": "string" }` + session cookie.
Errors: `400` validation, `409` email already registered.

### POST /auth/login

Request: `{ "email": "string", "password": "string" }`
Response `200`: `{ "id": "uuid", "email": "string" }` + session cookie.
Errors: `401` invalid credentials.

### POST /auth/logout

Response `204`. Clears the session cookie.

## Profile

### GET /me

Response `200`:

```json
{
  "id": "uuid",
  "email": "string",
  "profile": {
    "grade": 11,
    "gpa": 3.8,
    "ielts": 7.0,
    "sat_total": 1450,
    "sat_ebrw": 700,
    "sat_math": 750,
    "act": null,
    "budget_usd_per_year": 40000,
    "needs_aid": true,
    "target_term": "Fall 2028"
  }
}
```

Profile fields are nullable; the student fills them in gradually.

### PATCH /me/profile

Request: any subset of profile fields. Response `200`: updated profile.
Validation: `gpa` 0–4.0, `ielts` 0–9 in 0.5 steps, `sat_total` 400–1600, section scores 200–800, `act` 1–36, `budget_usd_per_year` ≥ 0.

## Schools

### GET /schools

Query params (all optional): `search`, `institution_type`, `state`, `max_total_cost_usd`, `min_acceptance_rate`, `max_acceptance_rate`, `deadline_after`, `page`, `page_size` (default 20, max 100).
Response `200`:

```json
{
  "items": [
    {
      "unitid": 195809,
      "school_name": "Saint John's University",
      "institution_type": "National University",
      "state": "NY",
      "total_cost_usd": 78000,
      "acceptance_rate": 90.1,
      "application_deadline": "2027-02-01"
    }
  ],
  "page": 1,
  "page_size": 20,
  "total": 257
}
```

Null wide-column values mean the school does not publish that fact; the UI shows "not published", never an inferred number.

### GET /schools/:unitid

Response `200`: school identity, all wide columns, and `facts_detail` (per fact type: `value_text`, `source_url`, `source_section`, `data_year`, `notes`, `conditions`).
Errors: `404` unknown unitid.

## Gap analysis

### POST /gap-analysis

On-the-fly, nothing stored. Profile comes from the session user's stored profile. Filters narrow the result set; omitted filters do not constrain. `max_budget_usd` defaults to the profile budget when omitted.

Request:

```json
{
  "filters": {
    "max_budget_usd": 40000,
    "labels": ["match", "safety"],
    "institution_type": "National University",
    "state": null
  }
}
```

Response `200`:

```json
{
  "profile_snapshot": { "gpa": 3.8, "ielts": 7.0, "budget_usd_per_year": 40000 },
  "results": [
    {
      "unitid": 195809,
      "school_name": "Saint John's University",
      "label": "match",
      "signals": {
        "financial": {
          "status": "within_budget",
          "total_cost_usd": 78000,
          "international_aid_average_usd": 25000,
          "budget_usd": 40000
        },
        "english": {
          "status": "meets",
          "user_ielts": 7.0,
          "ielts_minimum": 6.5,
          "ielts_recommended": 7.0
        },
        "testing": {
          "status": "within_range",
          "user_sat_total": 1450,
          "sat_low": 1100,
          "sat_high": 1300
        },
        "academic": {
          "status": "above_average",
          "user_gpa": 3.8,
          "gpa_average": 3.6,
          "gpa_scale": "4.0",
          "acceptance_rate": 90.1
        }
      },
      "missing_data": ["gpa_average"]
    }
  ],
  "total": 42
}
```

Rules:

- `label` ∈ `reach` / `match` / `safety` / `insufficient_data`. Label thresholds are defined by the gap engine spec (Tran + Vinh), not by this contract.
- Numbers only, no prose. Average aid is historical context, never a promised post-aid cost; no field may present a computed personal net cost from average aid.
- `missing_data` lists fact types the school does not publish that the engine needed.
- SAT section ranges are compared per section when no composite range exists; sections are never summed into a composite.
- GPA comparison only when `gpa_scale` is `4.0`; weighted / 100-point scales surface as `insufficient_data` for the academic signal unless the engine spec defines a conversion.

## Explain (LLM layer)

### POST /explain

Request: `{ "unitid": 195809, "signals": { "...": "as returned by /gap-analysis" } }`
Response `200`:

```json
{
  "explanation_vi": "string",
  "citations": [{ "fact_type": "ielts_minimum", "source_url": "https://..." }]
}
```

Hard rules: the LLM verbalizes the provided signals only. It must not compute new numbers, invent aid amounts, deadlines, or IELTS requirements, or promise admission or aid. Every factual claim cites a `source_url` from `facts_detail`. Missing data is stated plainly.

## Saved schools

### GET /saved-schools

Response `200`: list of `{ unitid, school_name, status, note, created_at }`.

### POST /saved-schools

Request: `{ "unitid": 195809, "status": "considering" }`. Response `201`. Errors: `404` unknown unitid, `409` already saved.

### PATCH /saved-schools/:unitid

Request: subset of `{ status, note }`; `status` ∈ `considering` / `applying` / `submitted`. Response `200`.

### DELETE /saved-schools/:unitid

Response `204`.

## Plan tasks

### GET /plan-tasks

Query params: `status`, `unitid`, `due_before`, `due_after`. Response `200`: list of tasks.

### POST /plan-tasks

Request: `{ "title": "string", "due_date": "2027-06-01", "unitid": null }`. Created with `source: "user_created"`, `edited_by_user: true`. Response `201`.

### POST /plan-tasks/generate

Engine generates suggested tasks from saved schools' deadlines and profile gaps. Only `engine_suggested` tasks the user has not edited are created/updated/removed; user-edited and user-created tasks are never overwritten. Response `200`: full task list.

### PATCH /plan-tasks/:id

Request: subset of `{ title, due_date, status }`; `status` ∈ `todo` / `doing` / `done`. Sets `edited_by_user: true`. Response `200`.

### DELETE /plan-tasks/:id

Response `204`.

## Errors

One format everywhere:

```json
{
  "error": { "code": "VALIDATION_ERROR", "message": "string", "fields": { "ielts": "must be 0-9" } }
}
```

Status codes: `200` ok, `201` created, `204` no content, `400` validation, `401` not logged in, `404` not found, `409` conflict (duplicate email, school already saved). `fields` present only for validation errors.

## Versioning

Base path `/api/v1`. Breaking changes bump the version; additive fields do not.
