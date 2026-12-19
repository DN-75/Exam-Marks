-- Keep the original inputs for cohorts that already have a published snapshot.
SELECT pg_advisory_xact_lock(384124, 2);

DO $$
DECLARE
  current_status cohort_status;
BEGIN
  SELECT status INTO current_status FROM cohort WHERE id = 1 FOR UPDATE;
  IF current_status IS NULL OR current_status = 'Published' THEN
    RETURN;
  END IF;

  IF current_status = 'Closed' AND EXISTS (
    SELECT 1 FROM module_offerings
    WHERE (module_code, semester) IN (('EL1030', 1), ('CS2953', 2))
  ) THEN
    RAISE EXCEPTION 'Reopen the cohort before applying the revised semester credit assignments.';
  END IF;

  IF current_status IN ('Setup', 'Open') THEN
    UPDATE module_offerings
    SET gpa_credits = CASE module_code WHEN 'EL1030' THEN 2 ELSE 3 END
    WHERE (module_code, semester) IN (('EL1030', 2), ('CS2953', 3));

    DELETE FROM module_offerings
    WHERE (module_code, semester) IN (('EL1030', 1), ('CS2953', 2));
  END IF;
END $$;

