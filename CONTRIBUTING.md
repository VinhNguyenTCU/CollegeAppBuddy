# Contributing to CollegeAppBuddy

This document defines the development workflow, coding standards, and
contribution requirements for CollegeAppBuddy.

## Getting Started

Follow the [README](./README.md) to configure your local development
environment.

## Development Workflow

We follow GitHub Flow. All changes must be submitted through pull
requests targeting `main`.

1. Create a branch from the latest `main`.
2. Implement your changes in small, focused commits.
3. Run all required checks locally.
4. Open a pull request and request a review.
5. Address feedback and resolve review conversations.
6. Squash and merge after approval and successful CI checks.

Direct pushes to `main` are prohibited.

## Branch Naming

Use lowercase, hyphen-separated branch names following this convention:

```text
<type>/<short-description>
```

| Type       | Purpose                       |
| ---------- | ----------------------------- |
| `feat`     | New functionality             |
| `fix`      | Bug fixes                     |
| `refactor` | Code restructuring            |
| `docs`     | Documentation                 |
| `test`     | Test additions or updates     |
| `chore`    | Maintenance and configuration |
| `ci`       | CI/CD changes                 |
| `perf`     | Performance improvements      |

Examples:

```text
feat/college-search
fix/profile-validation
refactor/recommendation-service
chore/setup-docker
```

## Commit Messages

Follow the [Conventional Commits](https://www.conventionalcommits.org/)
specification.

```text
<type>(<optional-scope>): <description>
```

- Use the imperative mood.
- Keep the subject concise.
- Use lowercase descriptions without a trailing period.
- Reference related issues when applicable.
- Mark breaking changes using `!` or a `BREAKING CHANGE` footer.

Examples:

```text
feat(backend): implement college search endpoint
feat(frontend): add university comparison table
fix(auth): handle expired access tokens
refactor(backend): extract financial aid calculation logic
test(backend): cover missing financial aid data
ci: configure automated build checks
```

## Coding Standards

### General

- Follow the repository's formatting and linting configurations.
- Maintain TypeScript type safety and avoid unnecessary `any` types.
- Prefer descriptive names and small, focused functions.
- Reuse existing abstractions and avoid unnecessary dependencies.
- Keep changes scoped to the associated task.
- Document non-obvious business rules and technical decisions.

### Frontend

- Build reusable, composable React components.
- Use TanStack Router for routing and TanStack Query for server state.
- Use Tailwind CSS and shared design conventions.
- Handle loading, error, empty, and success states.
- Follow responsive design and accessibility best practices.

### Backend

- Maintain NestJS module boundaries and separation of concerns.
- Keep controllers focused on request and response handling.
- Implement business logic in services.
- Validate external inputs using DTOs and runtime validation.
- Use dependency injection and centralized configuration.
- Manage database schema changes through version-controlled migrations.

## Testing and Quality Checks

Add or update tests for new functionality and bug fixes.

Run the following commands from the repository root before submitting
a pull request:

```bash
npm run format:check
npm run lint
npm test
npm run build
```

All applicable checks must pass before merging.

## Pull Request Guidelines

Each pull request should:

- Address a single feature, bug, or maintenance task.
- Include a clear title following Conventional Commits.
- Describe the motivation and implementation.
- Reference related issues.
- Provide testing instructions.
- Include screenshots for user-facing changes.
- Document breaking changes, migrations, or configuration updates.

Keep pull requests small and independently reviewable.

## Code Review and Merge Policy

- At least one approval from another maintainer is required.
- All required CI checks must pass.
- All review conversations must be resolved.
- Authors must review their own changes before requesting review.
- Use squash merging to maintain a concise commit history.
- Delete merged branches after integration.

## Security and Data Integrity

- Never commit credentials, API keys, or local environment files.
- Document required environment variables in `.env.example`.
- Use synthetic or anonymized student data for development and testing.
- Preserve source attribution, reporting year, and verification status
  for university data.
- Represent missing information explicitly.
- Keep financial calculations and recommendation rules deterministic.
- Validate AI-generated explanations against verified source data.

## Documentation

Update relevant documentation when changes affect setup instructions,
API contracts, database schemas, architecture, or business rules.

Record significant architectural decisions in Architecture Decision
Records (ADRs).
