# CollegeAppBuddy High-Level Design

## System architecture

CollegeAppBuddy is designed as a React web application backed by a single
NestJS modular monolith. The browser calls the [HTTP/JSON API](../api/api-design.md)
under `/api/v1`. Backend modules share [PostgreSQL](../database/database-design.md)
through Drizzle ORM. The diagram shows the target architecture. The backend
stores sessions in PostgreSQL and protects routes by default.

```mermaid
flowchart LR
    Web[React web app] -->|HTTP/JSON| API[NestJS API]
    API -->|Drizzle| DB[(PostgreSQL)]
    Import[University data import] -->|Verified facts| DB
    API -->|Optional explanation| LLM[Language model]
    API -.->|Planned reminders| Queue[BullMQ on Redis]
    Queue --> Worker[Reminder worker]
    Worker --> Email[Email service]
```

## Component responsibilities

| Component                        | Responsibility                                                                                                   |
| -------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| React web app                    | Collect profile inputs and filters, display results and citations, and let users manage saved schools and tasks. |
| Authentication and profiles      | Identify the account through an HttpOnly session cookie and maintain one student profile per account.            |
| University catalog and ingestion | Validate and import school facts, retain their sources, and serve search and school details.                     |
| Gap analysis                     | Evaluate academic readiness and affordability independently, classify schools, and identify missing evidence.    |
| Explanations                     | Turn computed signals into Vietnamese text and check numerical claims and citations against the underlying data. |
| Saved schools and planning       | Maintain the shortlist, application status, and editable tasks for each account.                                 |
| Notifications (planned)          | Schedule reminders through BullMQ and deliver email through a background worker.                                 |

## Core data flows

1. **Catalog import.** The importer joins school records and facts by IPEDS
   UNITID, validates values, and stores them with source metadata. Verified
   gaps in published data appear as “not published” in the UI.
2. **Gap analysis.** The API loads the signed-in user's profile and candidate
   schools, computes signals and labels, then returns only results matching
   the filters. Average aid provides historical context. Unresolved
   affordability rules out a safety label.
3. **Vietnamese explanation.** The browser sends the selected school's UNITID
   and signals to `/explain`. The backend uses the school's source records
   to check the generated explanation before returning it with citations.
   If the model is unavailable, the structured analysis remains usable.
4. **Plan generation.** The planner uses saved schools' deadlines and profile
   gaps to generate tasks. On regeneration, it reconciles only untouched
   suggestions, preserving tasks the user created or edited.
