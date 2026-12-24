# CollegeAppBuddy Dataset

Hand-verified catalog of 257 U.S. universities for Vietnamese students applying to U.S. colleges. Sources: NCES IPEDS, each school's Common Data Set, and official university admission/financial aid pages. Every fact row carries its `source_url`, `source_section`, and `data_year`.

## Files

- `schools.csv` — 257 schools, one row per school: `unitid`, `school_name`, `institution_type`, `state`, ranking fields.
- `school_facts.csv` — 4,626 rows = 257 schools × 18 fact types, one row per fact.

Fact types: `total_cost_of_attendance`, `international_aid_policy`, `international_aid_recipient_count`, `international_aid_average`, `international_aid_total`, `merit_scholarship_policy`, `ielts_minimum`, `ielts_recommended`, `ielts_waiver_policy`, `standardized_test_policy`, `sat_range`, `act_range`, `application_deadline`, `financial_aid_deadline`, `scholarship_deadline`, `special_eligibility_conditions`, `acceptance_rate`, `gpa_distribution`.

## Import rules

- **Join on `unitid`, never on school name.** "Saint John's University" is two different schools (New York, UNITID 195809; Minnesota, UNITID 174792).
- **Blank verified rows are intentional.** A blank `value_number`/`value_text` with `status = verified` means the school does not publish that fact. The importer stores NULL and the UI shows "not published" — never infer a number.
- **`gpa_scale` column** (only on `gpa_distribution` rows): `4.0` (147 schools), `weighted` (17), `100-point` (1), `not_published` (92). GPA averages are only comparable on the `4.0` scale. Weighted-but-≤4.0 rows are not caught by this flag.
- **Acceptance rate** is filled for all 257 schools; it is the overall first-year rate, not international-only. `value_number` is a percent.
- **GPA average** is published for 165 of 257 schools; the rest do not print GPA in their Common Data Set.
- **SAT ranges** may be composite or per-section (EBRW/Math). Never sum sections into a composite.
- **Average international aid** is historical context only, never a promised post-aid cost for an individual student.

## Updating the dataset

Edit the CSVs, commit, and re-run the importer. The importer upserts on `unitid`, so re-running after a data fix updates the database in place without duplicates.

See `docs/database/` for the schema and `docs/api/` for the API contract.
