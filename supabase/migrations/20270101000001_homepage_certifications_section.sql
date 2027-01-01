-- Homepage Layout, round 2 (client feedback): Certifications & Training becomes its
-- own homepage section that can be ordered and shown/hidden like the others.
-- Run after 20270101000000_homepage_sections.sql.

ALTER TABLE homepage_sections DROP CONSTRAINT IF EXISTS homepage_sections_section_key_check;
ALTER TABLE homepage_sections ADD CONSTRAINT homepage_sections_section_key_check CHECK (
  section_key IN (
    'hero',
    'education',
    'experiences',
    'scholarly_activities',
    'publications',
    'awards',
    'skills',
    'certifications',
    'volunteering',
    'gallery',
    'contact'
  )
);

-- Place it right after Skills, shown by default.
DO $$
DECLARE
  skills_order INTEGER;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM homepage_sections WHERE section_key = 'certifications') THEN
    SELECT display_order INTO skills_order FROM homepage_sections WHERE section_key = 'skills';
    IF skills_order IS NULL THEN
      INSERT INTO homepage_sections (section_key, display_order)
      VALUES ('certifications', COALESCE((SELECT MAX(display_order) + 1 FROM homepage_sections), 0));
    ELSE
      UPDATE homepage_sections SET display_order = display_order + 1 WHERE display_order > skills_order;
      INSERT INTO homepage_sections (section_key, display_order) VALUES ('certifications', skills_order + 1);
    END IF;
  END IF;
END $$;
