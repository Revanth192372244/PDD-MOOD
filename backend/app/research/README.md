# Research & Review Analysis Module (Future Extension)

This package is reserved for the academic research component of the project:

> **Mobile Apps for Mood Tracking: An Analysis of Features and User Reviews**

It is intentionally isolated from the core mood-tracking APIs (`auth`, `users`, `moods`, `journals`, `analytics`, `dashboard`) so that research datasets and sentiment pipelines can be added without modifying user-facing data models or compromising user journal privacy.

## Planned Scope

- Feature comparison matrix of existing mood-tracking apps (verified public feature data).
- Analysis of verified public user review datasets (ratings, categories, common feature requests).
- Positive / negative / neutral review categorization and sentiment scoring.
- Comparative visualization endpoints (e.g., `/api/research/apps`, `/api/research/reviews/summary`).

## Strict Data Integrity & Privacy Rules

1. **No fabricated data**: Only ingest verified datasets (e.g., cited CSV/JSON exports) or clearly labeled synthetic test fixtures used in unit tests.
2. **Complete isolation from user journals**: Never mix personal user journal content or private mood records into research analytics or public endpoints.
