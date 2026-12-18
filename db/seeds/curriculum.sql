INSERT INTO cohort (id) VALUES (1) ON CONFLICT DO NOTHING;

WITH approved (semester, code, name, credits) AS (
  VALUES
    (1, 'MA1014', 'Mathematics', 3),
    (1, 'CS1033', 'Programming Fundamentals', 3),
    (1, 'ME1033', 'Mechanics', 2),
    (1, 'MT1023', 'Properties of Materials', 2),
    (1, 'CE1023', 'Fluid Mechanics', 2),
    (1, 'EE1040', 'Electrical Fundamentals', 2),
    (1, 'EL1030', 'Language Skills Enhancement', 1),
    (2, 'MA1024', 'Methods of Mathematics', 3),
    (2, 'EE2094', 'Theory of Electricity', 3),
    (2, 'EL1030', 'Language Skills Enhancement', 1),
    (2, 'CS2953', 'Communication Skills', 2),
    (2, 'CS2023', 'Data Structures and Algorithms', 3),
    (2, 'CS1040', 'Program Construction', 3),
    (2, 'CS1050', 'Computer Organization and Digital Design', 3),
    (3, 'MA2014', 'Differential Equations', 2),
    (3, 'MA3014', 'Applied Statistics', 2),
    (3, 'ME1823', 'Fundamentals of Engineering Thermodynamics and Applications', 3),
    (3, 'CS2953', 'Communication Skills', 1),
    (3, 'CS2033', 'Data Communication and Networking', 3),
    (3, 'CS2043', 'Operating Systems', 3),
    (3, 'CS2053', 'Computer Architecture', 3),
    (3, 'CS3043', 'Database Systems', 3),
    (3, 'CS3613', 'Introduction to Artificial Intelligence', 3)
), upsert_modules AS (
  INSERT INTO modules (code, name)
  SELECT DISTINCT code, name FROM approved
  ON CONFLICT (code) DO UPDATE SET name = EXCLUDED.name
  RETURNING code
)
INSERT INTO module_offerings (semester, module_code, gpa_credits)
SELECT semester, approved.code, credits FROM approved JOIN upsert_modules USING (code)
ON CONFLICT (semester, module_code) DO UPDATE SET gpa_credits = EXCLUDED.gpa_credits;
