CREATE TABLE student_grades (
  student_index text NOT NULL REFERENCES accounts (student_index) ON DELETE RESTRICT,
  module_code text NOT NULL REFERENCES modules (code) ON DELETE RESTRICT,
  grade grade_code,
  updated_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (student_index, module_code)
);

CREATE TABLE stream_preferences (
  student_index text PRIMARY KEY REFERENCES accounts (student_index) ON DELETE RESTRICT,
  stream stream NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE published_snapshots (
  cohort_id smallint PRIMARY KEY REFERENCES cohort (id) ON DELETE RESTRICT,
  published_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
  published_by uuid NOT NULL REFERENCES accounts (id) ON DELETE RESTRICT
);

CREATE TABLE published_results (
  cohort_id smallint NOT NULL REFERENCES published_snapshots (cohort_id) ON DELETE RESTRICT,
  student_index text NOT NULL REFERENCES accounts (student_index) ON DELETE RESTRICT,
  preferred_stream stream,
  assigned_stream stream,
  pending_reason pending_reason,
  selection_gpa_numerator bigint,
  selection_gpa_denominator bigint,
  stream_selection_rank smallint CHECK (stream_selection_rank > 0),
  stream_cgpa_rank smallint CHECK (stream_cgpa_rank > 0),
  PRIMARY KEY (cohort_id, student_index),
  CHECK ((assigned_stream IS NOT NULL) <> (pending_reason IS NOT NULL)),
  CHECK (assigned_stream IS NULL OR assigned_stream = 'Main' OR assigned_stream IS NOT DISTINCT FROM preferred_stream),
  CHECK (pending_reason IS NULL OR (preferred_stream IS NOT NULL AND preferred_stream <> 'Main')),
  CHECK ((selection_gpa_numerator IS NULL) = (selection_gpa_denominator IS NULL)),
  CHECK (selection_gpa_denominator > 0),
  CHECK (selection_gpa_numerator IS NULL OR (preferred_stream IS NOT NULL AND preferred_stream <> 'Main')),
  CHECK (pending_reason <> 'cutoff_tie' OR selection_gpa_numerator IS NOT NULL),
  CHECK (pending_reason <> 'selection_gpa_unavailable' OR selection_gpa_numerator IS NULL),
  CHECK (stream_selection_rank IS NULL OR (assigned_stream IS NOT NULL AND assigned_stream <> 'Main' AND selection_gpa_numerator IS NOT NULL)),
  CHECK (stream_cgpa_rank IS NULL OR assigned_stream IS NOT NULL)
);

CREATE TABLE published_cohort_ranks (
  cohort_id smallint NOT NULL,
  student_index text NOT NULL,
  metric cohort_rank_metric NOT NULL,
  gpa_numerator bigint,
  gpa_denominator bigint CHECK (gpa_denominator > 0),
  cohort_rank smallint CHECK (cohort_rank > 0),
  PRIMARY KEY (cohort_id, student_index, metric),
  FOREIGN KEY (cohort_id, student_index) REFERENCES published_results (cohort_id, student_index) ON DELETE RESTRICT,
  CHECK ((gpa_numerator IS NULL) = (gpa_denominator IS NULL)),
  CHECK ((gpa_numerator IS NULL) = (cohort_rank IS NULL))
);

CREATE TABLE credential_rate_limits (
  bucket_key text PRIMARY KEY,
  attempt_count integer NOT NULL CHECK (attempt_count > 0),
  expires_at timestamptz NOT NULL
);

CREATE INDEX credential_rate_limits_expiry ON credential_rate_limits (expires_at);

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'estimator_runtime') THEN
    CREATE ROLE estimator_runtime NOLOGIN;
  END IF;
EXCEPTION WHEN duplicate_object THEN
  NULL;
END $$;

GRANT USAGE ON SCHEMA public TO estimator_runtime;
GRANT SELECT ON cohort, roster_entries, modules, module_offerings TO estimator_runtime;
GRANT UPDATE ON cohort TO estimator_runtime;
GRANT SELECT, INSERT, UPDATE ON accounts, student_grades, stream_preferences TO estimator_runtime;
GRANT SELECT, INSERT ON published_snapshots, published_results, published_cohort_ranks TO estimator_runtime;
GRANT SELECT, INSERT, UPDATE, DELETE ON credential_rate_limits TO estimator_runtime;
