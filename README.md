# CollegeAppBuddy

A Vietnamese-first college application planning and tracking platform
for students applying to U.S. universities and their families.

> **Early development** — The backend supports registration, login, logout,
> and authenticated profile reads under `/api/v1`. The frontend is a starter
> application. The remaining product features are planned.

## Table of Contents

- [Overview](#overview)
- [Problem Statement](#problem-statement)
- [Core Features](#core-features)
- [Design Principles](#design-principles)
- [Technology Stack](#technology-stack)
- [System Architecture](#system-architecture)
- [Data Sources](#data-sources)
- [Repository Structure](#repository-structure)
- [Getting Started](#getting-started)
- [Available Scripts](#available-scripts)
- [Contributing](./CONTRIBUTING.md)
- [Team](#team)

## Overview

CollegeAppBuddy is designed for Vietnamese students in grades 9–12
and their parents. **A student and parent share one account with one
student profile.** Both use the same login to update the profile, manage
saved schools, and track application tasks.

The platform helps families answer two questions:

- Which universities fit the student's academic profile and family budget?
- What should the student work on before each application deadline?

## Problem Statement

Vietnamese students and their families face several challenges when
applying to U.S. universities:

- University information is fragmented across multiple websites
  and data sources.
- Financial aid policies for international students are difficult
  to understand and compare.
- Published average financial aid and net prices can create
  inaccurate expectations for individual families.
- Admission requirements, scholarship conditions, and deadlines
  change across application cycles.
- Personalized college consulting services can be expensive.
- Students lack a centralized system for tracking long-term
  preparation and application progress.

CollegeAppBuddy addresses these challenges through source-backed
university information, explainable recommendations, affordability
analysis, and continuous progress tracking.

## Core Features

### Shared Student Profile

Families can fill in the profile gradually, adding the student's grade,
GPA on a 4.0 scale, IELTS score, SAT total and section scores, ACT score,
and target enrollment term. They can also record their annual budget in
USD and whether they need financial aid.

### University Search and Shortlist

Search a planned catalog of 257 U.S. universities by name, institution
type, state, total cost, acceptance rate, and application deadline.
Review each school's requirements, aid policies, and sources. Save schools
with notes and track each application as `considering`, `applying`, or
`submitted`.

### Gap Analysis and Affordability

Each request compares the saved profile with current school data and
returns only schools matching the selected filters. Results include
academic, English proficiency, testing, and financial signals, along with
missing facts and a label of `reach`, `match`, `safety`, or `insufficient_data`.
The system calculates results on demand and does not store them.

Academic fit and affordability are evaluated separately. A school cannot
qualify as a safety while affordability remains unresolved. Published
average aid provides historical context and never determines a family's
personal net cost.

### Application Tasks and Deadlines

The planner suggests tasks based on saved schools' deadlines and gaps in
the student's profile. Families can add tasks, edit due dates, and track
progress. Regenerating the plan updates or removes only untouched
suggestions. Tasks created or edited by either family member are preserved.

Email reminders are planned as a separate background service.

### Vietnamese Explanations

Families can request a Vietnamese explanation of a school's results.
The language model explains existing signals and cites the underlying
sources. The backend checks numbers and citations before returning the
text. Families can still run gap analysis when the model is unavailable.

## Design Principles

### Data Reliability

Every numerical fact should include its source, reporting year,
verification status, and applicable conditions.

### Explainable Recommendations

Families should be able to see which facts support each school's
classification and which missing facts limit the analysis.

### Financial Realism

Academic competitiveness and affordability are evaluated separately.
Financial aid estimates must communicate uncertainty and eligibility
conditions.

### Deterministic Calculations

Academic comparisons, financial calculations, recommendation rules,
and deadline tracking are implemented through application logic.

The core platform remains functional independently of the AI
explanation layer.

### Transparency

Missing or unverified information is explicitly identified.
Insufficient data is a valid analysis result.

### Responsible AI

AI functionality is limited to explaining and contextualizing
verified information.

CollegeAppBuddy does not:

- Predict individual admission probabilities.
- Guarantee admission or financial aid.
- Generate unsupported numerical information.
- Write application essays on behalf of students.

## Technology Stack

### Frontend

| Technology      | Purpose                                  |
| --------------- | ---------------------------------------- |
| React           | Component-based user interface           |
| TypeScript      | Static typing and type safety            |
| Vite            | Development server and production builds |
| TanStack Router | Type-safe client-side routing            |
| TanStack Query  | Server-state management and caching      |
| Tailwind CSS    | Styling and responsive design            |

### Backend

| Technology  | Purpose                                    |
| ----------- | ------------------------------------------ |
| Node.js     | JavaScript runtime                         |
| TypeScript  | Type-safe application development          |
| NestJS      | Modular backend framework                  |
| PostgreSQL  | Relational data storage                    |
| Drizzle ORM | Type-safe database access and migrations   |
| Redis       | Caching and background job infrastructure  |
| BullMQ      | Background jobs, scheduling, and reminders |

### Development and Testing

| Technology     | Purpose                        |
| -------------- | ------------------------------ |
| npm Workspaces | Monorepo dependency management |
| GitHub Actions | Continuous integration         |
| Vitest         | Unit testing                   |
| Testcontainers | Integration testing            |
| Playwright     | End-to-end testing             |

The technology stack represents the planned architecture.
Individual components will be introduced incrementally.

## System Architecture

The planned backend is a NestJS modular monolith. The React application
calls the HTTP/JSON API under `/api/v1`. Registration and login establish
a session using an HttpOnly cookie. The session identifies the shared
account for profile, shortlist, and task requests.

```mermaid
flowchart LR
    Family["Student and parent · one shared account"] --> Web["React web app"]
    Web -->|HTTP/JSON| API["NestJS API"]
    API -->|Drizzle ORM| DB[(PostgreSQL)]
    Import["University data import"] --> DB
    API -->|Optional explanation| Model["Language model"]
    API -.->|Planned reminders| Queue["BullMQ on Redis"]
    Queue --> Worker["Reminder worker"]
    Worker --> Email["Email service"]
```

See the design documents for details:

- [High-level design](./docs/architecture/high-level-design.md) covers component responsibilities, data flows, and tradeoffs.
- [API design](./docs/api/api-design.md) defines endpoints, authentication, and response formats.
- [Database design](./docs/database/database-design.md) describes the schema, relationships, and import rules.

## Data Sources

CollegeAppBuddy plans to combine structured government datasets,
institutional reports, and official university websites.

| Source                                                | Information                                             |
| ----------------------------------------------------- | ------------------------------------------------------- |
| [College Scorecard](https://collegescorecard.ed.gov/) | Institutional costs, graduation rates, and outcomes     |
| [IPEDS](https://nces.ed.gov/ipeds/)                   | Institutional characteristics and enrollment statistics |
| [Common Data Set](https://commondataset.org/)         | Admission statistics, testing ranges, and financial aid |
| University admission websites                         | Application requirements and deadlines                  |
| University financial aid websites                     | International student aid and scholarship policies      |

### Data Verification

The importer joins `schools.csv` and `school_facts.csv` by IPEDS UNITID
because different universities can share a name. Numeric and date columns
support filtering and calculations. JSONB preserves policy text, sources,
and conditions. When verification confirms that a school does not publish
a fact, the corresponding column remains null and the UI shows “not published.”

Each institution will undergo manual verification for critical
information, including:

- International student financial aid policies
- English language proficiency requirements
- Application deadlines
- Financial aid deadlines
- Scholarship requirements

Data provenance will be maintained through metadata such as:

- Source URL
- Reporting year
- Applicable admission cycle
- Verification status
- Last verification date
- Eligibility conditions

Institutions awaiting verification will be clearly identified.

## Repository Structure

This project uses an npm workspaces monorepo.

```text
collegeappbuddy/
├── .github/
│   └── workflows/
├── frontend/               # React application
│   ├── public/
│   ├── src/
│   ├── .env.example
│   └── package.json
├── backend/                # NestJS application
│   ├── src/
│   ├── test/
│   ├── .env.example
│   └── package.json
├── docs/
│   ├── api/                # HTTP API contract
│   ├── architecture/       # High-level design
│   └── database/           # Schema and import rules
├── CONTRIBUTING.md         # Contribution guidelines
├── README.md
├── package.json            # Workspace configuration
└── package-lock.json       # Shared dependency lockfile
```

## Getting Started

### Prerequisites

- Node.js 24
- npm
- Git
- Docker with Compose for local PostgreSQL

### 1. Clone the Repository

```bash
git clone https://github.com/VinhNguyenTCU/CollegeAppBuddy.git
cd CollegeAppBuddy
```

### 2. Install Dependencies

Run the following command from the repository root:

```bash
npm ci
```

npm workspaces installs dependencies for both the frontend
and backend applications.

### 3. Configure Environment Variables

Create local environment files from the provided templates.

#### macOS / Linux

```bash
cp frontend/.env.example frontend/.env
cp backend/.env.example backend/.env
```

#### Windows PowerShell

```powershell
Copy-Item frontend/.env.example frontend/.env
Copy-Item backend/.env.example backend/.env
```

### Frontend Environment Variables

| Variable            | Description     | Default                 |
| ------------------- | --------------- | ----------------------- |
| `VITE_API_BASE_URL` | Backend API URL | `http://localhost:3000` |

### Backend Environment Variables

| Variable       | Description               | Default                 |
| -------------- | ------------------------- | ----------------------- |
| `NODE_ENV`     | Application environment   | `development`           |
| `PORT`         | Backend server port       | `3000`                  |
| `FRONTEND_URL` | Allowed frontend origin   | `http://localhost:5173` |
| `DATABASE_URL` | PostgreSQL connection URL | Required                |

Follow the [PostgreSQL setup guide](./docs/database/postgresql-setup.md)
to start the database on port 5434, configure credentials, and apply migrations
before starting the backend.

Keep local environment files and credentials out of version control.

Variables prefixed with `VITE_` are exposed to the browser and
must contain only public configuration values.

### 4. Start the Development Servers

Open two terminals in the repository root.

#### Frontend

```bash
npm run dev:frontend
```

#### Backend

```bash
npm run dev:backend
```

### 5. Access the Application

| Service  | Local URL             |
| -------- | --------------------- |
| Frontend | http://localhost:5173 |
| Backend  | http://localhost:3000 |

## Available Scripts

Run these commands from the repository root.

| Command                | Description                                     |
| ---------------------- | ----------------------------------------------- |
| `npm install`          | Install workspace dependencies                  |
| `npm ci`               | Perform a clean installation using the lockfile |
| `npm run dev:frontend` | Start the frontend development server           |
| `npm run dev:backend`  | Start the backend development server            |
| `npm run build`        | Build all workspaces                            |
| `npm run lint`         | Run workspace linting                           |
| `npm run format`       | Format project files                            |
| `npm run format:check` | Check code formatting                           |
| `npm test`             | Run available workspace tests                   |

### Installing Workspace Dependencies

Install frontend dependencies:

```bash
npm install <package-name> -w frontend
```

Install backend dependencies:

```bash
npm install <package-name> -w backend
```

Install shared development dependencies:

```bash
npm install --save-dev <package-name>
```

## Team

- Tran Nguyen
- Vinh Nguyen
