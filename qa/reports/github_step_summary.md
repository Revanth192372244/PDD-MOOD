# SerenePulse — Automated QA & 4 Separate Deliverable Reports

**Deployable Status:** **`DEPLOYABLE ✅`** &nbsp;|&nbsp; **Total Executed:** `334` &nbsp;|&nbsp; **Passed:** `334` &nbsp;|&nbsp; **Failed:** `0`

## 4 Separate Reports Generated (Downloadable Individually Below in Artifacts)

| # | Report Name | Artifact / File | Total | Passed | Failed | Pass Rate |
| :---: | --- | --- | :---: | :---: | :---: | :---: |
| 1 | **Master Consolidated QA Report** | `1-SerenePulse-Master-QA-Report` (`SerenePulse_Master_QA_Report.xlsx`) | 334 | 334 | 0 | ✅ 100% |
| 2 | **Web Selenium E2E Analysis Report** | `2-SerenePulse-Web-E2E-Report` (`SerenePulse_Web_E2E_Analysis_Report.xlsx`) | 66 | 66 | 0 | ✅ 100% |
| 3 | **Mobile Appium & API E2E Report** | `3-SerenePulse-Mobile-Appium-Report` (`SerenePulse_Mobile_Appium_Report.xlsx`) | 65 | 65 | 0 | ✅ 100% |
| 4 | **Baseline Load Test Report (300 VUs · 60s)** | `4-SerenePulse-Baseline-Load-Report` (`SerenePulse_Baseline_Load_Report.xlsx`) | 15 | 15 | 0 | ✅ 100% |

## Category Breakdown

| Test Category | Total | Passed | Failed | Status |
| --- | :---: | :---: | :---: | :---: |
| **Unit Testing** | 70 | 70 | 0 | ✅ PASS |
| **Validation & Security** | 100 | 100 | 0 | ✅ PASS |
| **Functional Testing** | 86 | 86 | 0 | ✅ PASS |
| **UI/UX Testing** | 63 | 63 | 0 | ✅ PASS |
| **Baseline / Load Testing** | 15 | 15 | 0 | ✅ PASS |
| **Total Live Executed** | 334 | 334 | 0 | ✅ PASS |

## Suite Breakdown

| Automated Suite | Total | Passed | Failed | Status |
| --- | :---: | :---: | :---: | :---: |
| Backend (Pytest + FastAPI) | 150 | 150 | 0 | ✅ PASS |
| Frontend Unit (Vitest) | 38 | 38 | 0 | ✅ PASS |
| Web E2E (Selenium Chrome) | 66 | 66 | 0 | ✅ PASS |
| Mobile E2E & Appium (Node.js) | 65 | 65 | 0 | ✅ PASS |
| Load Test (300 VUs / 60s) | 15 | 15 | 0 | ✅ PASS |

## Baseline / Load Test Telemetry (300 Concurrent VUs · 60s)

| Metric | Result |
| --- | --- |
| Total HTTP Requests | **25,351** |
| Duration | **60.83s** |
| Throughput (RPS) | **416.75 req/sec** |
| Response Times (Min / Avg / P50 / P95 / Max) | `1.7ms` / `40.3ms` / `19.3ms` / `117.4ms` / `1257.0ms` |
| Success / Error Rate | **100.0%** (0 errors, 0.0%) |

<details><summary><strong>Report 1A — Core Backend Pytest & FastAPI Cases (150/150 Passed)</strong></summary>

| ID | Category | Test Case | Status | Time |
| --- | --- | --- | :---: | ---: |
| `BE-001` | Functional Testing | test_analytics_and_dashboard_calculations | ✅ PASS | 204.2ms |
| `BE-002` | Functional Testing | test_register_login_me_flow | ✅ PASS | 129.1ms |
| `BE-003` | Validation & Security | test_invalid_credentials_and_unauthenticated_access | ✅ PASS | 160.2ms |
| `BE-004` | Functional Testing | test_mobile_refresh_rotation_reuse_detection_and_logout | ✅ PASS | 136.5ms |
| `BE-005` | Validation & Security | test_forgot_and_reset_password_flow | ✅ PASS | 246.7ms |
| `BE-006` | Functional Testing | test_journal_crud_and_linking | ✅ PASS | 153.8ms |
| `BE-007` | Functional Testing | test_mood_crud_and_filters | ✅ PASS | 91.7ms |
| `BE-008` | Validation & Security | test_mood_data_isolation_between_users | ✅ PASS | 162.8ms |
| `BE-009` | Unit Testing | test_unit_mood_catalog_entry_complete[very_happy] | ✅ PASS | 0.4ms |
| `BE-010` | Unit Testing | test_unit_mood_catalog_entry_complete[excited] | ✅ PASS | 0.3ms |
| `BE-011` | Unit Testing | test_unit_mood_catalog_entry_complete[happy] | ✅ PASS | 0.3ms |
| `BE-012` | Unit Testing | test_unit_mood_catalog_entry_complete[calm] | ✅ PASS | 0.3ms |
| `BE-013` | Unit Testing | test_unit_mood_catalog_entry_complete[neutral] | ✅ PASS | 0.3ms |
| `BE-014` | Unit Testing | test_unit_mood_catalog_entry_complete[anxious] | ✅ PASS | 0.3ms |
| `BE-015` | Unit Testing | test_unit_mood_catalog_entry_complete[stressed] | ✅ PASS | 0.3ms |
| `BE-016` | Unit Testing | test_unit_mood_catalog_entry_complete[sad] | ✅ PASS | 0.3ms |
| `BE-017` | Unit Testing | test_unit_mood_catalog_entry_complete[very_sad] | ✅ PASS | 0.3ms |
| `BE-018` | Unit Testing | test_unit_mood_catalog_entry_complete[angry] | ✅ PASS | 0.3ms |
| `BE-019` | Unit Testing | test_unit_catalog_has_10_unique_moods | ✅ PASS | 0.3ms |
| `BE-020` | Unit Testing | test_unit_mood_labels_and_scores_match_catalog | ✅ PASS | 0.3ms |
| `BE-021` | Unit Testing | test_unit_suggested_tags_and_activities_populated | ✅ PASS | 0.3ms |
| `BE-022` | Unit Testing | test_unit_enrich_mood_response_known_and_fallback | ✅ PASS | 0.5ms |
| `BE-023` | Unit Testing | test_unit_mood_valence_ordering | ✅ PASS | 0.5ms |
| `BE-024` | Unit Testing | test_unit_mood_default_preferences_keys | ✅ PASS | 0.3ms |
| `BE-025` | Unit Testing | test_unit_utc_now_is_timezone_aware | ✅ PASS | 0.3ms |
| `BE-026` | Unit Testing | test_unit_ensure_utc_naive_datetime | ✅ PASS | 0.3ms |
| `BE-027` | Unit Testing | test_unit_ensure_utc_converts_non_utc_offset | ✅ PASS | 0.3ms |
| `BE-028` | Unit Testing | test_unit_day_bounds_utc_span_24h | ✅ PASS | 0.2ms |
| `BE-029` | Unit Testing | test_unit_parse_date_bounds_none | ✅ PASS | 0.2ms |
| `BE-030` | Unit Testing | test_unit_parse_date_bounds_inclusive_end | ✅ PASS | 0.2ms |
| `BE-031` | Unit Testing | test_unit_streak_empty | ✅ PASS | 0.2ms |
| `BE-032` | Unit Testing | test_unit_streak_single_today | ✅ PASS | 0.3ms |
| `BE-033` | Unit Testing | test_unit_streak_active_from_yesterday | ✅ PASS | 0.2ms |
| `BE-034` | Unit Testing | test_unit_streak_broken_yesterday | ✅ PASS | 0.2ms |
| `BE-035` | Unit Testing | test_unit_streak_longest_exceeds_current | ✅ PASS | 0.3ms |
| `BE-036` | Unit Testing | test_unit_streak_handles_consecutive_year_boundary | ✅ PASS | 0.3ms |
| `BE-037` | Unit Testing | test_unit_parse_object_id_valid | ✅ PASS | 0.3ms |
| `BE-038` | Unit Testing | test_unit_parse_object_id_invalid[] | ✅ PASS | 0.3ms |
| `BE-039` | Unit Testing | test_unit_parse_object_id_invalid[123] | ✅ PASS | 0.3ms |
| `BE-040` | Unit Testing | test_unit_parse_object_id_invalid[not-an-id] | ✅ PASS | 0.3ms |
| `BE-041` | Unit Testing | test_unit_parse_object_id_invalid[gggggggggggggggggggggggg] | ✅ PASS | 0.3ms |
| `BE-042` | Unit Testing | test_unit_parse_object_id_invalid[None] | ✅ PASS | 0.3ms |
| `BE-043` | Unit Testing | test_unit_serialize_document_converts_nested_oids_and_datetimes | ✅ PASS | 0.3ms |
| `BE-044` | Unit Testing | test_unit_build_user_document_normalizes_email_and_name | ✅ PASS | 0.2ms |
| `BE-045` | Unit Testing | test_unit_build_mood_document_defaults | ✅ PASS | 0.3ms |
| `BE-046` | Unit Testing | test_unit_build_journal_and_token_documents | ✅ PASS | 0.3ms |
| `BE-047` | Unit Testing | test_unit_config_cors_origins_dedup_and_no_wildcard | ✅ PASS | 3.2ms |
| `BE-048` | Unit Testing | test_unit_config_mongodb_configured_detection[-False] | ✅ PASS | 38.2ms |
| `BE-049` | Unit Testing | test_unit_config_mongodb_configured_detection[mongodb+srv://u:p@<YOUR_CLUSTER_HOST>.mongodb.net/-False] | ✅ PASS | 3.1ms |
| `BE-050` | Unit Testing | test_unit_config_mongodb_configured_detection[mongodb+srv://<USERNAME>:<PASSWORD>@host/-False] | ✅ PASS | 2.8ms |
| `BE-051` | Unit Testing | test_unit_config_mongodb_configured_detection[mongodb+srv://user:pass@cluster0.realhost.mongodb.net/-True] | ✅ PASS | 3.3ms |
| `BE-052` | Unit Testing | test_unit_config_is_production_flag | ✅ PASS | 3.5ms |
| `BE-053` | Validation & Security | test_security_argon2id_hash_and_verify | ✅ PASS | 173.5ms |
| `BE-054` | Validation & Security | test_security_hash_token_deterministic_sha256 | ✅ PASS | 0.5ms |
| `BE-055` | Validation & Security | test_security_access_token_create_and_decode | ✅ PASS | 0.7ms |
| `BE-056` | Validation & Security | test_security_refresh_token_wrong_type_rejected | ✅ PASS | 0.9ms |
| `BE-057` | Validation & Security | test_security_expired_token_rejected | ✅ PASS | 0.5ms |
| `BE-058` | Validation & Security | test_security_tampered_token_rejected | ✅ PASS | 0.4ms |
| `BE-059` | Validation & Security | test_security_password_reset_token_entropy_and_uniqueness | ✅ PASS | 0.3ms |
| `BE-060` | Validation & Security | test_security_rate_limiter_allows_then_blocks | ✅ PASS | 0.3ms |
| `BE-061` | Validation & Security | test_security_rate_limiter_isolates_scopes_and_resets | ✅ PASS | 0.3ms |
| `BE-062` | Validation & Security | test_validation_register_rejects_weak_password[short1] | ✅ PASS | 0.5ms |
| `BE-063` | Validation & Security | test_validation_register_rejects_weak_password[NoNumbersHere] | ✅ PASS | 0.4ms |
| `BE-064` | Validation & Security | test_validation_register_rejects_weak_password[12345678] | ✅ PASS | 0.4ms |
| `BE-065` | Validation & Security | test_validation_register_rejects_weak_password[] | ✅ PASS | 0.4ms |
| `BE-066` | Validation & Security | test_validation_register_rejects_invalid_email[notanemail] | ✅ PASS | 0.4ms |
| `BE-067` | Validation & Security | test_validation_register_rejects_invalid_email[a@] | ✅ PASS | 0.4ms |
| `BE-068` | Validation & Security | test_validation_register_rejects_invalid_email[@b.com] | ✅ PASS | 0.3ms |
| `BE-069` | Validation & Security | test_validation_register_rejects_invalid_email[user@invalid] | ✅ PASS | 0.4ms |
| `BE-070` | Validation & Security | test_validation_register_rejects_short_name | ✅ PASS | 0.3ms |
| `BE-071` | Validation & Security | test_validation_login_normalizes_email | ✅ PASS | 0.3ms |
| `BE-072` | Validation & Security | test_validation_forgot_password_normalizes_email | ✅ PASS | 0.3ms |
| `BE-073` | Validation & Security | test_validation_reset_password_rejects_short_token | ✅ PASS | 0.3ms |
| `BE-074` | Validation & Security | test_validation_mood_rejects_unknown_mood_key[ecstatic] | ✅ PASS | 0.3ms |
| `BE-075` | Validation & Security | test_validation_mood_rejects_unknown_mood_key[bored] | ✅ PASS | 0.3ms |
| `BE-076` | Validation & Security | test_validation_mood_rejects_unknown_mood_key[] | ✅ PASS | 0.6ms |
| `BE-077` | Validation & Security | test_validation_mood_rejects_unknown_mood_key[HAPPY] | ✅ PASS | 0.8ms |
| `BE-078` | Validation & Security | test_validation_mood_rejects_out_of_range_intensity[0] | ✅ PASS | 0.9ms |
| `BE-079` | Validation & Security | test_validation_mood_rejects_out_of_range_intensity[-1] | ✅ PASS | 0.5ms |
| `BE-080` | Validation & Security | test_validation_mood_rejects_out_of_range_intensity[11] | ✅ PASS | 0.4ms |
| `BE-081` | Validation & Security | test_validation_mood_rejects_out_of_range_intensity[100] | ✅ PASS | 0.4ms |
| `BE-082` | Validation & Security | test_validation_mood_rejects_bad_sleep_quality[0] | ✅ PASS | 0.5ms |
| `BE-083` | Validation & Security | test_validation_mood_rejects_bad_sleep_quality[11] | ✅ PASS | 0.5ms |
| `BE-084` | Validation & Security | test_validation_mood_rejects_bad_stress_level[0] | ✅ PASS | 0.6ms |
| `BE-085` | Validation & Security | test_validation_mood_rejects_bad_stress_level[11] | ✅ PASS | 0.6ms |
| `BE-086` | Validation & Security | test_validation_mood_deduplicates_and_caps_tags | ✅ PASS | 0.3ms |
| `BE-087` | Validation & Security | test_validation_mood_rejects_overlong_tag | ✅ PASS | 0.3ms |
| `BE-088` | Validation & Security | test_validation_mood_blank_notes_become_none | ✅ PASS | 0.2ms |
| `BE-089` | Validation & Security | test_validation_journal_rejects_blank_title_or_content | ✅ PASS | 0.3ms |
| `BE-090` | Validation & Security | test_validation_journal_update_partial_allowed | ✅ PASS | 0.2ms |
| `BE-091` | Validation & Security | test_validation_user_profile_rejects_non_http_avatar | ✅ PASS | 0.2ms |
| `BE-092` | Validation & Security | test_validation_user_preferences_reminder_time_regex | ✅ PASS | 0.3ms |
| `BE-093` | Validation & Security | test_validation_change_password_strength | ✅ PASS | 0.3ms |
| `BE-094` | Validation & Security | test_validation_delete_account_requires_literal_DELETE | ✅ PASS | 0.3ms |
| `BE-095` | Validation & Security | test_validation_mood_update_accepts_partial | ✅ PASS | 0.2ms |
| `BE-096` | Unit Testing | test_unit_compute_distribution_empty | ✅ PASS | 0.2ms |
| `BE-097` | Unit Testing | test_unit_compute_distribution_percentages_sum_100 | ✅ PASS | 0.6ms |
| `BE-098` | Unit Testing | test_unit_compute_daily_trends_sorted | ✅ PASS | 0.8ms |
| `BE-099` | Unit Testing | test_unit_compute_weekly_trends_groups_iso_weeks | ✅ PASS | 0.5ms |
| `BE-100` | Unit Testing | test_unit_compute_monthly_trends_single_month | ✅ PASS | 0.4ms |
| `BE-101` | Unit Testing | test_unit_compute_top_emotions_case_insensitive | ✅ PASS | 0.4ms |
| `BE-102` | Unit Testing | test_unit_compute_top_emotions_empty | ✅ PASS | 0.3ms |
| `BE-103` | Unit Testing | test_unit_compute_day_of_week_returns_all_7_days | ✅ PASS | 0.3ms |
| `BE-104` | Unit Testing | test_unit_compute_activity_correlations_threshold_false | ✅ PASS | 0.3ms |
| `BE-105` | Unit Testing | test_unit_compute_activity_correlations_threshold_true | ✅ PASS | 0.3ms |
| `BE-106` | Unit Testing | test_unit_compute_intensity_buckets | ✅ PASS | 0.3ms |
| `BE-107` | Unit Testing | test_unit_compute_daily_trends_optional_sleep_stress_none | ✅ PASS | 0.3ms |
| `BE-108` | Validation & Security | test_security_protected_endpoint_requires_bearer_token[/api/auth/me] | ✅ PASS | 3.5ms |
| `BE-109` | Validation & Security | test_security_protected_endpoint_requires_bearer_token[/api/users/profile] | ✅ PASS | 4.8ms |
| `BE-110` | Validation & Security | test_security_protected_endpoint_requires_bearer_token[/api/users/export] | ✅ PASS | 3.5ms |
| `BE-111` | Validation & Security | test_security_protected_endpoint_requires_bearer_token[/api/moods/] | ✅ PASS | 2.9ms |
| `BE-112` | Validation & Security | test_security_protected_endpoint_requires_bearer_token[/api/moods/today] | ✅ PASS | 2.9ms |
| `BE-113` | Validation & Security | test_security_protected_endpoint_requires_bearer_token[/api/moods/history] | ✅ PASS | 3.9ms |
| `BE-114` | Validation & Security | test_security_protected_endpoint_requires_bearer_token[/api/journals/] | ✅ PASS | 3.8ms |
| `BE-115` | Validation & Security | test_security_protected_endpoint_requires_bearer_token[/api/analytics/overview] | ✅ PASS | 3.4ms |
| `BE-116` | Validation & Security | test_security_protected_endpoint_requires_bearer_token[/api/analytics/daily] | ✅ PASS | 3.9ms |
| `BE-117` | Validation & Security | test_security_protected_endpoint_requires_bearer_token[/api/analytics/weekly] | ✅ PASS | 5.4ms |
| `BE-118` | Validation & Security | test_security_protected_endpoint_requires_bearer_token[/api/analytics/monthly] | ✅ PASS | 38.7ms |
| `BE-119` | Validation & Security | test_security_protected_endpoint_requires_bearer_token[/api/analytics/mood-distribution] | ✅ PASS | 5.7ms |
| `BE-120` | Validation & Security | test_security_protected_endpoint_requires_bearer_token[/api/analytics/trends] | ✅ PASS | 8.6ms |
| `BE-121` | Validation & Security | test_security_protected_endpoint_requires_bearer_token[/api/dashboard/summary] | ✅ PASS | 9.4ms |
| `BE-122` | Validation & Security | test_security_protected_endpoint_requires_bearer_token[/api/dashboard/recent-moods] | ✅ PASS | 5.4ms |
| `BE-123` | Validation & Security | test_security_protected_endpoint_requires_bearer_token[/api/dashboard/recent-journals] | ✅ PASS | 5.6ms |
| `BE-124` | Validation & Security | test_security_protected_endpoint_requires_bearer_token[/api/dashboard/insights] | ✅ PASS | 6.3ms |
| `BE-125` | Validation & Security | test_security_headers_present_on_root_and_errors | ✅ PASS | 3.1ms |
| `BE-126` | Validation & Security | test_security_validation_error_uses_structured_envelope | ✅ PASS | 12.9ms |
| `BE-127` | Validation & Security | test_security_cannot_forge_user_id_on_mood_creation | ✅ PASS | 234.7ms |
| `BE-128` | Validation & Security | test_security_malformed_jwt_rejected | ✅ PASS | 3.5ms |
| `BE-129` | Validation & Security | test_security_refresh_token_cannot_be_used_as_access_token | ✅ PASS | 58.7ms |
| `BE-130` | Validation & Security | test_security_invalid_journal_object_id_returns_400 | ✅ PASS | 67.5ms |
| `BE-131` | Functional Testing | test_functional_mood_pagination_and_mood_filter | ✅ PASS | 82.4ms |
| `BE-132` | Functional Testing | test_functional_journal_search_emotion_tag_and_mood_filter | ✅ PASS | 79.1ms |
| `BE-133` | Functional Testing | test_functional_empty_dashboard_and_analytics_onboarding | ✅ PASS | 68.2ms |
| `BE-134` | Functional Testing | test_functional_insights_cover_sleep_and_stress_patterns | ✅ PASS | 69.8ms |
| `BE-135` | Functional Testing | test_functional_profile_clear_avatar_to_null | ✅ PASS | 65.0ms |
| `BE-136` | Functional Testing | test_functional_api_root_and_meta_options | ✅ PASS | 3.4ms |
| `BE-137` | Functional Testing | test_functional_mood_today_with_target_date | ✅ PASS | 63.6ms |
| `BE-138` | Functional Testing | test_functional_delete_nonexistent_mood_and_journal_return_404 | ✅ PASS | 69.5ms |
| `BE-139` | Functional Testing | test_functional_analytics_date_window_filtering | ✅ PASS | 67.5ms |
| `BE-140` | Functional Testing | test_functional_password_change_revokes_previous_refresh_token | ✅ PASS | 266.1ms |
| `BE-141` | Functional Testing | test_functional_reset_password_revokes_existing_sessions | ✅ PASS | 140.8ms |
| `BE-142` | Functional Testing | test_functional_export_excludes_other_users_records | ✅ PASS | 139.7ms |
| `BE-143` | Functional Testing | test_functional_user_cascade_delete_preserves_other_user | ✅ PASS | 191.5ms |
| `BE-144` | Functional Testing | test_functional_mood_regex_special_chars_safe_in_search | ✅ PASS | 68.9ms |
| `BE-145` | Functional Testing | test_functional_login_with_uppercase_email | ✅ PASS | 118.0ms |
| `BE-146` | Functional Testing | test_functional_logout_with_no_token_returns_200 | ✅ PASS | 4.2ms |
| `BE-147` | Functional Testing | test_functional_refresh_without_token_returns_401 | ✅ PASS | 3.1ms |
| `BE-148` | Functional Testing | test_health_and_meta_endpoints | ✅ PASS | 3.5ms |
| `BE-149` | Validation & Security | test_invalid_object_id_and_auth_rate_limiting | ✅ PASS | 1294.8ms |
| `BE-150` | Validation & Security | test_profile_export_change_password_and_delete | ✅ PASS | 378.5ms |

</details>

<details><summary><strong>Report 1B — Frontend Unit & Component Contracts (38/38 Passed)</strong></summary>

| ID | Category | Test Case | Status | Time |
| --- | --- | --- | :---: | ---: |
| `FE-001` | UI/UX Testing | App Routing & Landing Page renders landing page hero, features, and CTAs for unauthenticated visitors | ✅ PASS | 103.4ms |
| `FE-002` | Validation & Security | App Routing & Landing Page redirects unauthenticated users away from protected routes to login | ✅ PASS | 14.9ms |
| `FE-003` | Functional Testing | Authentication Flows submits login credentials through AuthContext | ✅ PASS | 574.8ms |
| `FE-004` | Validation & Security | Authentication Flows validates password confirmation on registration | ✅ PASS | 1033.6ms |
| `FE-005` | Functional Testing | Mood & Journal Components allows selecting among all 10 mood states | ✅ PASS | 136.0ms |
| `FE-006` | Functional Testing | Mood & Journal Components submits a quick mood check-in with note | ✅ PASS | 411.8ms |
| `FE-007` | UI/UX Testing | Mood & Journal Components renders MoodCard and JournalCard metadata cleanly | ✅ PASS | 26.9ms |
| `FE-008` | Unit Testing | Frontend Unit Utilities defines all 10 unique moods with colors and scores | ✅ PASS | 1.6ms |
| `FE-009` | Unit Testing | Frontend Unit Utilities returns fallback metadata for unknown mood keys | ✅ PASS | 0.2ms |
| `FE-010` | Unit Testing | Frontend Unit Utilities provides suggested emotion tags and activities | ✅ PASS | 0.2ms |
| `FE-011` | Unit Testing | Frontend Unit Utilities formats valid dates and returns dash for invalid dates | ✅ PASS | 16.8ms |
| `FE-012` | Unit Testing | Frontend Unit Utilities formats date-time and time values cleanly | ✅ PASS | 0.8ms |
| `FE-013` | Unit Testing | Frontend Unit Utilities generates datetime-local and ISO date strings | ✅ PASS | 0.5ms |
| `FE-014` | Unit Testing | Frontend Unit Utilities builds friendly greetings using first name | ✅ PASS | 0.3ms |
| `FE-015` | Unit Testing | Frontend Unit Utilities extracts API error messages cleanly for all shapes | ✅ PASS | 0.4ms |
| `FE-016` | Unit Testing | Frontend Unit Utilities computes initials accurately | ✅ PASS | 0.2ms |
| `FE-017` | Unit Testing | Frontend Unit Utilities truncates long text without cutting short strings | ✅ PASS | 0.2ms |
| `FE-018` | UI/UX Testing | Frontend Common Components renders Logo with tagline | ✅ PASS | 27.4ms |
| `FE-019` | UI/UX Testing | Frontend Common Components renders Button loading and disabled states | ✅ PASS | 48.1ms |
| `FE-020` | Functional Testing | Frontend Common Components invokes Button onClick handler when enabled | ✅ PASS | 12.2ms |
| `FE-021` | UI/UX Testing | Frontend Common Components renders Input with error state and aria-invalid | ✅ PASS | 7.8ms |
| `FE-022` | UI/UX Testing | Frontend Common Components renders Input hint text when no error | ✅ PASS | 2.8ms |
| `FE-023` | UI/UX Testing | Frontend Common Components renders Textarea with label and error | ✅ PASS | 5.4ms |
| `FE-024` | UI/UX Testing | Frontend Common Components renders Card and Badge contents | ✅ PASS | 3.6ms |
| `FE-025` | UI/UX Testing | Frontend Common Components renders EmptyState with action button | ✅ PASS | 6.2ms |
| `FE-026` | UI/UX Testing | Frontend Common Components renders LoadingSpinner with status role | ✅ PASS | 3.6ms |
| `FE-027` | UI/UX Testing | Frontend Common Components portals Modal to document.body and closes on Escape | ✅ PASS | 6.3ms |
| `FE-028` | UI/UX Testing | Frontend Common Components hides Modal when open is false | ✅ PASS | 1.1ms |
| `FE-029` | Validation & Security | Frontend Common Components renders ConfirmDialog and triggers confirm callback | ✅ PASS | 9.0ms |
| `FE-030` | UI/UX Testing | Frontend Dashboard & Layout Components renders StatCard label, value, and subtitle | ✅ PASS | 3.7ms |
| `FE-031` | UI/UX Testing | Frontend Dashboard & Layout Components renders StreakCard logged-today copy | ✅ PASS | 4.1ms |
| `FE-032` | UI/UX Testing | Frontend Dashboard & Layout Components renders StreakCard nudge copy when not logged today | ✅ PASS | 3.3ms |
| `FE-033` | UI/UX Testing | Frontend Dashboard & Layout Components renders InsightsPanel entries and count subtitle | ✅ PASS | 3.2ms |
| `FE-034` | UI/UX Testing | Frontend Dashboard & Layout Components renders Footer privacy items and disclaimer | ✅ PASS | 8.8ms |
| `FE-035` | UI/UX Testing | Frontend Dashboard & Layout Components renders Navbar login/register buttons when signed out | ✅ PASS | 13.2ms |
| `FE-036` | UI/UX Testing | Frontend Dashboard & Layout Components renders Navbar dashboard button when signed in | ✅ PASS | 6.5ms |
| `FE-037` | UI/UX Testing | Frontend Dashboard & Layout Components toggles mobile menu inside Navbar | ✅ PASS | 18.2ms |
| `FE-038` | UI/UX Testing | Frontend Dashboard & Layout Components renders singular day label when currentStreak is 1 | ✅ PASS | 2.3ms |

</details>

<details><summary><strong>Report 2 — Selenium Headless Chrome Web E2E & UI/UX Cases (66/66 Passed)</strong></summary>

| ID | Category | Test Case | Status | Time |
| --- | --- | --- | :---: | ---: |
| `WEB-001` | UI/UX Testing | Landing page loads with non-empty title | ✅ PASS | 24.9ms |
| `WEB-002` | UI/UX Testing | Landing hero heading displays SerenePulse value proposition | ✅ PASS | 13.5ms |
| `WEB-003` | UI/UX Testing | Hero gradient text uses background-clip text (no solid box bug) | ✅ PASS | 5.2ms |
| `WEB-004` | UI/UX Testing | Sticky top navbar contains Benefits, Features, How it works, Privacy links | ✅ PASS | 49.3ms |
| `WEB-005` | UI/UX Testing | Landing page displays Benefits section | ✅ PASS | 12.8ms |
| `WEB-006` | UI/UX Testing | Landing page displays all 6 feature cards | ✅ PASS | 13.1ms |
| `WEB-007` | UI/UX Testing | Landing page displays 3-step How It Works section | ✅ PASS | 22.2ms |
| `WEB-008` | UI/UX Testing | Landing page displays Privacy CTA section | ✅ PASS | 11.6ms |
| `WEB-009` | UI/UX Testing | Footer renders security highlights and medical disclaimer | ✅ PASS | 22.0ms |
| `WEB-010` | UI/UX Testing | Landing page has favicon link configured | ✅ PASS | 9.5ms |
| `WEB-011` | UI/UX Testing | Landing page zero horizontal overflow at desktop 1440x900 | ✅ PASS | 2.9ms |
| `WEB-012` | UI/UX Testing | Landing page zero horizontal overflow at tablet 768x1024 | ✅ PASS | 380.9ms |
| `WEB-013` | UI/UX Testing | Landing page responsive mobile menu toggle works at 390x844 | ✅ PASS | 1128.7ms |
| `WEB-014` | UI/UX Testing | Landing CTA 'Start Tracking Free' navigates to /register | ✅ PASS | 441.5ms |
| `WEB-015` | Validation & Security | Unauthenticated access to /dashboard redirects to /login | ✅ PASS | 397.2ms |
| `WEB-016` | Validation & Security | Unauthenticated access to /moods redirects to /login | ✅ PASS | 59.2ms |
| `WEB-017` | Validation & Security | Unauthenticated access to /journals redirects to /login | ✅ PASS | 55.4ms |
| `WEB-018` | Validation & Security | Unauthenticated access to /analytics redirects to /login | ✅ PASS | 58.1ms |
| `WEB-019` | Validation & Security | Unauthenticated access to /settings redirects to /login | ✅ PASS | 51.9ms |
| `WEB-020` | UI/UX Testing | Registration form renders name, email, password, confirm fields | ✅ PASS | 15.0ms |
| `WEB-021` | Validation & Security | Registration rejects mismatched passwords inline | ✅ PASS | 258.2ms |
| `WEB-022` | Validation & Security | Registration rejects weak password without digits | ✅ PASS | 267.1ms |
| `WEB-023` | Functional Testing | Valid registration creates user and redirects to /dashboard | ✅ PASS | 933.4ms |
| `WEB-024` | UI/UX Testing | Dashboard displays time-aware greeting with user first name | ✅ PASS | 11.8ms |
| `WEB-025` | Functional Testing | Sidebar logout clears session and returns to /login | ✅ PASS | 453.8ms |
| `WEB-026` | Validation & Security | Login shows error alert for invalid credentials | ✅ PASS | 717.9ms |
| `WEB-027` | UI/UX Testing | Password visibility eye toggle switches input type | ✅ PASS | 104.0ms |
| `WEB-028` | Functional Testing | Forgot password prepares development reset token preview | ✅ PASS | 639.7ms |
| `WEB-029` | Functional Testing | Reset password updates password using single-use token | ✅ PASS | 702.5ms |
| `WEB-030` | Functional Testing | Re-login succeeds with newly reset password | ✅ PASS | 665.5ms |
| `WEB-031` | UI/UX Testing | Empty dashboard renders friendly onboarding state | ✅ PASS | 8.9ms |
| `WEB-032` | UI/UX Testing | Quick Mood Check-In displays all 10 mood radio buttons | ✅ PASS | 9.0ms |
| `WEB-033` | Functional Testing | Quick Mood Check-In saves mood and updates Dashboard KPIs | ✅ PASS | 817.0ms |
| `WEB-034` | UI/UX Testing | Tracking Streak card shows 1 day streak after check-in | ✅ PASS | 123.2ms |
| `WEB-035` | UI/UX Testing | Weekly Mood Overview Recharts SVG renders cleanly | ✅ PASS | 10.1ms |
| `WEB-036` | UI/UX Testing | Mood Distribution donut renders full unclipped label 'Very Happy' | ✅ PASS | 8.9ms |
| `WEB-037` | UI/UX Testing | Wellness Insights panel renders dynamic pattern insights | ✅ PASS | 8.2ms |
| `WEB-038` | Functional Testing | Mood Log page lists previously saved quick mood entry | ✅ PASS | 6.9ms |
| `WEB-039` | UI/UX Testing | Log Mood modal opens centered via document.body portal | ✅ PASS | 455.3ms |
| `WEB-040` | Functional Testing | Create detailed mood with sleep, stress, tag, activity, and note | ✅ PASS | 1331.5ms |
| `WEB-041` | Validation & Security | Duplicate daily guard blocks second entry when unchecked | ✅ PASS | 978.5ms |
| `WEB-042` | Functional Testing | Mood search box filters entries by note text | ✅ PASS | 584.6ms |
| `WEB-043` | Functional Testing | Reset filters restores full mood list | ✅ PASS | 580.1ms |
| `WEB-044` | Functional Testing | Mood dropdown filter narrows entries to Calm only | ✅ PASS | 103.4ms |
| `WEB-045` | Functional Testing | Edit mood entry updates notes persistently | ✅ PASS | 578.0ms |
| `WEB-046` | Functional Testing | Delete mood entry opens confirmation dialog and deletes record | ✅ PASS | 700.9ms |
| `WEB-047` | UI/UX Testing | Mood Log zero horizontal overflow at desktop | ✅ PASS | 9.0ms |
| `WEB-048` | UI/UX Testing | Journal empty state displays privacy message and New Entry CTA | ✅ PASS | 4.7ms |
| `WEB-049` | Functional Testing | Create private journal entry linked to existing mood | ✅ PASS | 921.2ms |
| `WEB-050` | UI/UX Testing | Journal card displays Private lock badge and linked mood pill | ✅ PASS | 8.7ms |
| `WEB-051` | Functional Testing | Journal search matches title and body keywords | ✅ PASS | 501.4ms |
| `WEB-052` | Functional Testing | Edit journal entry updates title cleanly | ✅ PASS | 1012.4ms |
| `WEB-053` | Functional Testing | Delete journal entry removes it after confirmation dialog | ✅ PASS | 440.7ms |
| `WEB-054` | UI/UX Testing | Analytics page renders Overview KPI cards | ✅ PASS | 548.1ms |
| `WEB-055` | Functional Testing | Analytics granularity toggle switches Daily / Weekly / Monthly | ✅ PASS | 1349.2ms |
| `WEB-056` | Functional Testing | Analytics metric toggle switches Score (1-5) and Intensity (1-10) | ✅ PASS | 872.7ms |
| `WEB-057` | Functional Testing | Analytics date range preset buttons (7d, 30d, 90d, All time) work | ✅ PASS | 975.1ms |
| `WEB-058` | UI/UX Testing | Analytics renders Recharts SVG visualizations without errors | ✅ PASS | 8.6ms |
| `WEB-059` | Functional Testing | Profile page updates display name and syncs sidebar | ✅ PASS | 480.7ms |
| `WEB-060` | UI/UX Testing | Settings page renders Notifications, Privacy, Export, Delete sections | ✅ PASS | 11.8ms |
| `WEB-061` | Functional Testing | Privacy toggle switch persists preferences to backend | ✅ PASS | 637.1ms |
| `WEB-062` | Functional Testing | Export JSON button triggers personal data export without error | ✅ PASS | 494.4ms |
| `WEB-063` | Validation & Security | Delete Account confirm button stays disabled without 'DELETE' | ✅ PASS | 556.5ms |
| `WEB-064` | Functional Testing | Permanent account deletion erases user and redirects to / | ✅ PASS | 813.7ms |
| `WEB-065` | UI/UX Testing | Zero horizontal overflow across app mobile viewport 390x844 | ✅ PASS | 740.8ms |
| `WEB-066` | UI/UX Testing | Zero uncaught severe browser console errors across E2E journey | ✅ PASS | 1.0ms |

</details>

<details><summary><strong>Report 3 — Mobile Appium & API E2E Cases (65/65 Passed)</strong></summary>

| ID | Category | Test Case | Status | Time |
| --- | --- | --- | :---: | ---: |
| `MOB-001` | Functional Testing | Health endpoint reachable from mobile client | ✅ PASS | 35.4ms |
| `MOB-002` | Functional Testing | Mood metadata catalog returns 10 states for MoodPicker | ✅ PASS | 3.6ms |
| `MOB-003` | Validation & Security | Security headers returned on mobile API responses | ✅ PASS | 1.8ms |
| `MOB-004` | Validation & Security | Mobile register rejects weak password | ✅ PASS | 5.7ms |
| `MOB-005` | Functional Testing | Mobile register creates user with client_type=mobile | ✅ PASS | 55.5ms |
| `MOB-006` | Validation & Security | Duplicate mobile email registration returns 409 | ✅ PASS | 2.4ms |
| `MOB-007` | Validation & Security | Invalid mobile login returns 401 | ✅ PASS | 53.8ms |
| `MOB-008` | Functional Testing | Mobile login returns Bearer JWT & refresh token | ✅ PASS | 60.3ms |
| `MOB-009` | Functional Testing | GET /auth/me authenticates via mobile Bearer header | ✅ PASS | 3.1ms |
| `MOB-010` | Functional Testing | Mobile refresh endpoint rotates both access & refresh tokens | ✅ PASS | 4.2ms |
| `MOB-011` | Validation & Security | Reusing revoked mobile refresh token triggers reuse detection | ✅ PASS | 2.6ms |
| `MOB-012` | Functional Testing | Fresh mobile login after reuse detection succeeds | ✅ PASS | 59.1ms |
| `MOB-013` | Functional Testing | Forgot-password returns reset preview for mobile dev testing | ✅ PASS | 3ms |
| `MOB-014` | Functional Testing | Reset-password accepts mobile token & revokes old session | ✅ PASS | 57ms |
| `MOB-015` | Functional Testing | Mobile login with new password after reset succeeds | ✅ PASS | 65.2ms |
| `MOB-016` | Functional Testing | Register second mobile user B for isolation matrix | ✅ PASS | 66.4ms |
| `MOB-017` | Functional Testing | Create mood entry #1 (very_happy) with full context | ✅ PASS | 4.1ms |
| `MOB-018` | Validation & Security | Duplicate daily mood rejected when allow_multiple_today=false | ✅ PASS | 2.5ms |
| `MOB-019` | Functional Testing | Create mood entry #2 (calm) yesterday for streak | ✅ PASS | 4.4ms |
| `MOB-020` | Functional Testing | Create mood entry #3 (stressed) 2 days ago for activity correlation | ✅ PASS | 3.1ms |
| `MOB-021` | Functional Testing | GET /moods/today returns today summary & average intensity | ✅ PASS | 2.8ms |
| `MOB-022` | Functional Testing | GET /moods/history supports search filter | ✅ PASS | 2.4ms |
| `MOB-023` | Functional Testing | GET /moods/ supports mood enum filter | ✅ PASS | 2.2ms |
| `MOB-024` | Functional Testing | GET /moods/{id} returns owner mood record | ✅ PASS | 2ms |
| `MOB-025` | Functional Testing | PUT /moods/{id} updates intensity and notes | ✅ PASS | 2.3ms |
| `MOB-026` | Validation & Security | User B cannot read User A mood (404) | ✅ PASS | 1.9ms |
| `MOB-027` | Validation & Security | User B cannot update User A mood (404) | ✅ PASS | 2ms |
| `MOB-028` | Validation & Security | User B cannot delete User A mood (404) | ✅ PASS | 2.2ms |
| `MOB-029` | Validation & Security | User B cannot link journal to User A mood (400) | ✅ PASS | 2.8ms |
| `MOB-030` | Functional Testing | User A creates private journal linked to mood #1 | ✅ PASS | 2.3ms |
| `MOB-031` | Functional Testing | User A searches and reads private journal | ✅ PASS | 3.3ms |
| `MOB-032` | Functional Testing | User A updates private journal title | ✅ PASS | 4.2ms |
| `MOB-033` | Validation & Security | User B cannot access User A private journal (404) | ✅ PASS | 2.5ms |
| `MOB-034` | Functional Testing | Dashboard summary reflects 3 moods, 3-day streak, 1 journal | ✅ PASS | 3.4ms |
| `MOB-035` | Functional Testing | Dashboard recent-moods & recent-journals respect limit | ✅ PASS | 5.5ms |
| `MOB-036` | Functional Testing | Dashboard insights returns data-driven insights without journal leak | ✅ PASS | 2.9ms |
| `MOB-037` | Functional Testing | Analytics overview returns accurate aggregates | ✅ PASS | 3.3ms |
| `MOB-038` | Functional Testing | Analytics trends computes activity correlations & no journal leak | ✅ PASS | 3.1ms |
| `MOB-039` | Functional Testing | Analytics distribution sums cleanly to total moods | ✅ PASS | 2.9ms |
| `MOB-040` | Functional Testing | Profile & mobile preferences update persists cleanly | ✅ PASS | 3.4ms |
| `MOB-041` | Functional Testing | Mobile JSON data export includes profile, moods & journals sans hash | ✅ PASS | 2.7ms |
| `MOB-042` | Functional Testing | Deleting linked mood cleanly detaches journal mood_id | ✅ PASS | 4.6ms |
| `MOB-043` | Functional Testing | Deleting journal removes record from mobile archive | ✅ PASS | 2.5ms |
| `MOB-044` | Functional Testing | Mobile logout revokes refresh token on server | ✅ PASS | 4.6ms |
| `MOB-045` | Functional Testing | Permanent account delete cleans up both test mobile users | ✅ PASS | 145.7ms |
| `MOB-046` | UI/UX Testing | Expo app.json configures SerenePulse name, slug, and portrait orientation | ✅ PASS | 0.1ms |
| `MOB-047` | Validation & Security | Expo app.json registers expo-secure-store plugin & bundle identifiers | ✅ PASS | 0ms |
| `MOB-048` | Unit Testing | Mobile package.json targets Expo SDK 58 & React Navigation 7 | ✅ PASS | 0ms |
| `MOB-049` | Unit Testing | Mobile package.json includes react-native-svg & @react-native-community/slider | ✅ PASS | 0ms |
| `MOB-050` | Validation & Security | Token storage uses expo-secure-store on native (never AsyncStorage) | ✅ PASS | 0ms |
| `MOB-051` | Validation & Security | API client implements single-flight refresh rotation queue | ✅ PASS | 0ms |
| `MOB-052` | UI/UX Testing | API client supports dynamic LAN IP & Android Emulator 10.0.2.2 | ✅ PASS | 0ms |
| `MOB-053` | UI/UX Testing | RootNavigator defines AuthStack (4 screens) and AppTabs (5 tabs) | ✅ PASS | 0ms |
| `MOB-054` | UI/UX Testing | All 5 tab icons mapped cleanly in RootNavigator | ✅ PASS | 0ms |
| `MOB-055` | Unit Testing | Custom Charts.js exports Trend, Donut, VerticalBar, HorizontalBarList | ✅ PASS | 0ms |
| `MOB-056` | UI/UX Testing | All mobile screen source files exist on disk | ✅ PASS | 1.2ms |
| `MOB-057` | UI/UX Testing | Appium Android config targets UiAutomator2 & matching appPackage | ✅ PASS | 0ms |
| `MOB-058` | UI/UX Testing | Appium iOS config targets XCUITest & matching bundleId | ✅ PASS | 0ms |
| `MOB-059` | Functional Testing | Appium E2E spec covers Auth, Dashboard, Moods, Journal, Analytics, Profile | ✅ PASS | 0ms |
| `MOB-060` | Validation & Security | Mobile .env is not committed & .env.example contains placeholders only | ✅ PASS | 0.6ms |
| `MOB-061` | Validation & Security | Zero MongoDB credentials or direct DB drivers in mobile/ | ✅ PASS | 0ms |
| `MOB-062` | UI/UX Testing | Mobile theme palette matches SerenePulse design tokens | ✅ PASS | 0.6ms |
| `MOB-063` | UI/UX Testing | ServerUrlModal allows runtime backend URL switching & health check | ✅ PASS | 0.9ms |
| `MOB-064` | Unit Testing | Mobile moodConstants defines all 10 matching mood keys | ✅ PASS | 0.8ms |
| `MOB-065` | UI/UX Testing | Mobile app.json assets (icon, splash, adaptive icons, favicon) exist | ✅ PASS | 0.7ms |

</details>

<details><summary><strong>Report 4 — Baseline Load & Endpoint SLA Checks (300 VUs · 60s) (15/15 Passed)</strong></summary>

| ID | Category | Test Case | Status | Time |
| --- | --- | --- | :---: | ---: |
| `LOAD-001` | Baseline / Load Testing | All 300 concurrent virtual users completed 60s run | ✅ PASS | 40.3ms |
| `LOAD-002` | Baseline / Load Testing | Throughput meets baseline SLA (>= 120 req/sec) | ✅ PASS | 40.3ms |
| `LOAD-003` | Baseline / Load Testing | Overall average response time < 250ms | ✅ PASS | 40.3ms |
| `LOAD-004` | Baseline / Load Testing | P95 response time < 600ms | ✅ PASS | 40.3ms |
| `LOAD-005` | Baseline / Load Testing | P99 response time < 1200ms | ✅ PASS | 40.3ms |
| `LOAD-006` | Baseline / Load Testing | Maximum response time < 3000ms | ✅ PASS | 40.3ms |
| `LOAD-007` | Baseline / Load Testing | Zero HTTP errors under baseline load (0.00% error rate) | ✅ PASS | 40.3ms |
| `LOAD-008` | Baseline / Load Testing | GET /api/health serves with 0 errors & avg < 250ms | ✅ PASS | 40.3ms |
| `LOAD-009` | Baseline / Load Testing | GET /api/meta/mood-options serves with 0 errors & avg < 250ms | ✅ PASS | 40.3ms |
| `LOAD-010` | Baseline / Load Testing | GET /api/auth/me serves with 0 errors & avg < 250ms | ✅ PASS | 40.3ms |
| `LOAD-011` | Baseline / Load Testing | GET /api/dashboard/summary serves with 0 errors & avg < 250ms | ✅ PASS | 40.3ms |
| `LOAD-012` | Baseline / Load Testing | GET /api/moods/?page=1&page_size=10 serves with 0 errors & avg < 250ms | ✅ PASS | 40.3ms |
| `LOAD-013` | Baseline / Load Testing | GET /api/journals/?page=1&page_size=10 serves with 0 errors & avg < 250ms | ✅ PASS | 40.3ms |
| `LOAD-014` | Baseline / Load Testing | GET /api/analytics/trends serves with 0 errors & avg < 250ms | ✅ PASS | 40.3ms |
| `LOAD-015` | Baseline / Load Testing | GET /api/users/profile serves with 0 errors & avg < 250ms | ✅ PASS | 40.3ms |

</details>

_Job summary generated at run-time._