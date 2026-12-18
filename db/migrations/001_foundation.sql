CREATE TYPE cohort_status AS ENUM ('Setup', 'Open', 'Closed', 'Published');
CREATE TYPE stream AS ENUM ('DSE', 'Cyber Security', 'ICE', 'Main');
CREATE TYPE grade_code AS ENUM ('A+', 'A', 'A-', 'B+', 'B', 'B-', 'C+', 'C', 'C-', 'D', 'F', 'I-we', 'I-ca', 'N', 'W');
CREATE TYPE pending_reason AS ENUM ('cutoff_tie', 'selection_gpa_unavailable');
CREATE TYPE cohort_rank_metric AS ENUM ('sgpa_1', 'sgpa_2', 'sgpa_3', 'cgpa_3');

CREATE TABLE cohort (
  id smallint PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  status cohort_status NOT NULL DEFAULT 'Setup',
  status_revision integer NOT NULL DEFAULT 1 CHECK (status_revision > 0),
  show_names boolean NOT NULL DEFAULT false,
  show_index_numbers boolean NOT NULL DEFAULT true,
  closed_at timestamptz,
  CHECK ((closed_at IS NOT NULL) = (status IN ('Closed', 'Published')))
);

CREATE TABLE roster_entries (
  index_number text PRIMARY KEY CHECK (index_number COLLATE "C" ~ '^24[0-9]{4}[A-Z]$')
);

CREATE TABLE accounts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  login_identifier text NOT NULL UNIQUE,
  student_index text UNIQUE REFERENCES roster_entries (index_number) ON DELETE RESTRICT,
  display_name text NOT NULL CHECK (length(btrim(display_name)) > 0),
  password_hash text NOT NULL,
  is_admin boolean NOT NULL DEFAULT false,
  grade_revision integer NOT NULL DEFAULT 1 CHECK (grade_revision > 0),
  created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CHECK (
    (student_index IS NOT NULL AND login_identifier = student_index)
    OR (student_index IS NULL AND is_admin AND login_identifier = upper(btrim(login_identifier))
        AND length(login_identifier) > 0 AND login_identifier COLLATE "C" !~ '^[0-9]{6}[A-Z]$')
  )
);

CREATE UNIQUE INDEX accounts_one_standalone_admin ON accounts ((true)) WHERE student_index IS NULL;

CREATE TABLE modules (
  code text PRIMARY KEY,
  name text NOT NULL
);

CREATE TABLE module_offerings (
  semester smallint NOT NULL CHECK (semester BETWEEN 1 AND 3),
  module_code text NOT NULL REFERENCES modules (code) ON DELETE RESTRICT,
  gpa_credits smallint NOT NULL CHECK (gpa_credits > 0),
  PRIMARY KEY (semester, module_code)
);
