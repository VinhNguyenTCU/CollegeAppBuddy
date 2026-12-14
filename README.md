# CollegeAppBuddy

A Vietnamese-first college application planning and tracking platform
for students applying to U.S. universities and their families.

CollegeAppBuddy helps students understand their academic readiness,
evaluate affordability, identify suitable universities, and follow a
personalized roadmap throughout their college application journey.

> **Project Status:** Early Development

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
- [Roadmap](#roadmap)
- [Contributing](#contributing)
- [Team](#team)

## Overview

Applying to U.S. universities is a multi-year process involving academic
preparation, standardized testing, extracurricular activities, financial
planning, and application deadlines.

CollegeAppBuddy aims to bring these responsibilities into a single
platform designed specifically for Vietnamese students in grades 9–12
and their parents.

The platform is designed to answer two fundamental questions:

- Given a student's academic profile and family budget, which
  universities should remain on their application list?
- What personalized milestones should the student complete between
  now and their application deadlines?

By combining verified university data, deterministic calculation
algorithms, and personalized planning, CollegeAppBuddy helps families
make informed application decisions.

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

The following features are planned as part of the product roadmap.

### Student Profile

Students can build and maintain an academic and financial profile
containing:

- Current grade level
- GPA and original grading scale
- Current and target IELTS scores
- Current and target SAT scores
- Extracurricular activities
- Intended major
- Annual family budget
- Target universities

### University Discovery and Comparison

- Explore a planned catalog of 150 U.S. universities.
- Search and filter universities by academic and financial criteria.
- Compare up to three universities side by side.
- Review admission requirements and standardized test score ranges.
- Examine international financial aid and scholarship policies.
- Access original data sources and verification information.

### Academic Gap Analysis

Compare a student's current profile against university-specific
academic requirements and historical admission statistics.

The analysis identifies:

- Academic strengths and weaknesses
- English language proficiency gaps
- Standardized testing gaps
- Missing application requirements
- Areas requiring additional preparation

### College Recommendations

Generate a personalized university list using:

- Academic readiness
- Admission requirements
- Family budget
- International financial aid availability
- Scholarship eligibility

Recommendations are organized into reach, match, and safety categories
with explanations for each classification.

Academic fit and financial affordability are evaluated independently.
A university cannot be classified as a safety school when its financial
requirements remain unresolved.

### Financial Planning

Help families understand the financial implications of attending
each university.

- Estimated annual cost of attendance
- Family budget comparison
- Remaining funding gap
- Confirmed financial aid
- International student aid eligibility
- Scholarship opportunities

Published financial aid averages are presented as historical context.
Individual financial aid awards are treated separately.

### Personalized Application Roadmap

Generate a month-by-month preparation plan based on the student's
grade level, academic profile, target universities, and identified gaps.

| Grade | Primary Focus                                         |
| ----- | ----------------------------------------------------- |
| 9     | Academic foundations and extracurricular exploration  |
| 10    | Academic development and interest exploration         |
| 11    | Standardized testing and university research          |
| 12    | Applications, financial aid, and enrollment decisions |

Plans can adapt when students update their scores, budgets, or
university preferences.

### Deadline Tracking and Notifications

- Application deadlines
- Financial aid deadlines
- Scholarship deadlines
- Personalized preparation milestones
- Email reminders
- Task completion tracking

### Parent Dashboard

Provide parents with visibility into student-approved information.

- Application progress
- Upcoming deadlines
- Completed milestones
- Estimated education costs
- Remaining funding gaps

Students control which information is shared with their parents.

### AI-Assisted Explanations

Use a large language model to explain verified information and
calculation results in accessible Vietnamese while preserving
important English admission terminology.

AI-generated explanations will reference underlying data sources
and undergo automated numerical validation.

## Design Principles

### Data Reliability

Every numerical fact should include its source, reporting year,
verification status, and applicable conditions.

### Explainable Recommendations

Students should understand why a university is recommended,
flagged for further review, or excluded from their shortlist.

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

CollegeAppBuddy follows a modular monolith architecture.

The backend is organized into domain-specific modules within a
single deployable application. This approach supports clear
responsibility boundaries while keeping infrastructure manageable
for a small development team.

```mermaid
flowchart TD
    Student["Student"]
    Parent["Parent"]

    Student --> Web
    Parent --> Web

    Web["React Web Application"]

    Web -->|HTTP / JSON| API

    subgraph Backend["NestJS Backend"]
        API["API Controllers"]
        Profile["Student Profiles"]
        College["University Catalog"]
        Analysis["Gap Analysis and Recommendations"]
        Planning["Plans and Deadlines"]
        Notification["Notifications"]

        API --> Profile
        API --> College
        API --> Analysis
        API --> Planning
        Planning --> Notification
    end

    Profile --> DB
    College --> DB
    Analysis --> DB
    Planning --> DB

    DB[("PostgreSQL")]

    Notification --> Queue["BullMQ"]
    Queue --> Redis[("Redis")]
    Queue --> Worker["Background Workers"]
    Worker --> Email["Email Service"]

    Analysis --> AI["AI Explanation Layer"]
```

### Backend Modules

| Module          | Responsibility                              |
| --------------- | ------------------------------------------- |
| Authentication  | User identity and access control            |
| Profiles        | Academic and financial student information  |
| Colleges        | University information and search           |
| Financial Aid   | Cost analysis and funding gaps              |
| Recommendations | Academic fit and university classification  |
| Planning        | Personalized preparation roadmaps           |
| Deadlines       | Application and scholarship deadlines       |
| Notifications   | Scheduled reminders                         |
| Data Ingestion  | University data collection and verification |

### Data Flow

```mermaid
flowchart TD
    A["Official University Data Sources"]
    B["Data Ingestion"]
    C["Validation and Manual Verification"]
    D[("PostgreSQL")]
    E["Student Profile"]
    F["Calculation and Recommendation Engine"]
    G["Personalized Results"]
    H["Vietnamese AI Explanations"]
    I["Student and Parent Dashboards"]

    A --> B
    B --> C
    C --> D
    D --> F
    E --> F
    F --> G
    G --> H
    G --> I
    H --> I
```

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

The initial catalog target is 150 U.S. universities.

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
├── docs/                   # Project documentation
├── AGENTS.md               # AI development guidelines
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

Additional infrastructure requirements will be documented as
database and background processing components are introduced.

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

| Variable       | Description             | Default                 |
| -------------- | ----------------------- | ----------------------- |
| `NODE_ENV`     | Application environment | `development`           |
| `PORT`         | Backend server port     | `3000`                  |
| `FRONTEND_URL` | Allowed frontend origin | `http://localhost:5173` |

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
