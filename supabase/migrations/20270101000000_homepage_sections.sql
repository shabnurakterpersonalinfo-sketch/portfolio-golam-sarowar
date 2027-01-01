-- Homepage layout (client feedback): the order of the homepage sections and which
-- ones are shown, set from /admin/homepage. One row per section; the keys must stay
-- in sync with HOME_SECTIONS in lib/home-sections.ts.
-- Run after 20261024000000_hero_slider_interval.sql.

CREATE TABLE IF NOT EXISTS homepage_sections (
  section_key TEXT PRIMARY KEY CHECK (
    section_key IN (
      'hero',
      'education',
      'experiences',
      'scholarly_activities',
      'publications',
      'awards',
      'skills',
      'volunteering',
      'gallery',
      'contact'
    )
  ),
  is_visible BOOLEAN NOT NULL DEFAULT true,
  display_order INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Current homepage order.
INSERT INTO homepage_sections (section_key, display_order) VALUES
  ('hero', 0),
  ('education', 1),
  ('experiences', 2),
  ('scholarly_activities', 3),
  ('publications', 4),
  ('awards', 5),
  ('skills', 6),
  ('volunteering', 7),
  ('gallery', 8),
  ('contact', 9)
ON CONFLICT (section_key) DO NOTHING;

ALTER TABLE homepage_sections ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public read access to homepage_sections" ON homepage_sections;
DROP POLICY IF EXISTS "Allow authenticated users to insert homepage_sections" ON homepage_sections;
DROP POLICY IF EXISTS "Allow authenticated users to update homepage_sections" ON homepage_sections;

CREATE POLICY "Allow public read access to homepage_sections"
  ON homepage_sections FOR SELECT
  USING (true);

CREATE POLICY "Allow authenticated users to insert homepage_sections"
  ON homepage_sections FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Allow authenticated users to update homepage_sections"
  ON homepage_sections FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);
