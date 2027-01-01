// Homepage sections the admin can reorder and show/hide from /admin/homepage.
// The keys must stay in sync with the CHECK constraint on homepage_sections.section_key.
// The array order is the default homepage order, used until the migration has run
// and for any section that has no row yet.

export const HOME_SECTIONS = [
  { key: "hero", label: "Hero slider", description: "Introduction and highlight slides at the top" },
  { key: "education", label: "Education", description: "Degrees and qualifications" },
  { key: "experiences", label: "Professional Experience", description: "Research and industry roles" },
  { key: "scholarly_activities", label: "Scholarly Activities", description: "Conferences, workshops and programs" },
  { key: "publications", label: "Publications", description: "Papers and work in progress" },
  { key: "awards", label: "Honors & Awards", description: "Recognition and achievements" },
  { key: "skills", label: "Skills & Expertise", description: "Technical, interpersonal and language skills" },
  { key: "certifications", label: "Certifications & Training", description: "Certificates and courses" },
  { key: "volunteering", label: "Community Service", description: "Volunteering activities" },
  { key: "gallery", label: "Gallery", description: "Photos from the journey" },
  { key: "contact", label: "Get in Touch", description: "Contact details and message form" },
] as const

export type HomeSectionKey = (typeof HOME_SECTIONS)[number]["key"]

export interface HomeSectionSetting {
  key: HomeSectionKey
  label: string
  description: string
  isVisible: boolean
}

// All sections in the saved order, with their visibility. `ready` is false when
// the homepage_sections table doesn't exist yet (migration not run); `missing`
// lists sections added in code that have no row yet (a newer migration not run).
export async function getHomeSections(
  supabase: any,
): Promise<{ sections: HomeSectionSetting[]; ready: boolean; missing: HomeSectionSetting[] }> {
  const { data, error } = await supabase
    .from("homepage_sections")
    .select("section_key, is_visible, display_order")
    .order("display_order", { ascending: true })

  const rows: any[] = error ? [] : data || []
  const byKey = new Map(rows.map((row) => [row.section_key, row]))
  const defaultIndex = new Map(HOME_SECTIONS.map((section, index) => [section.key as string, index]))

  const sections = HOME_SECTIONS.map((section) => ({
    key: section.key,
    label: section.label,
    description: section.description,
    isVisible: byKey.has(section.key) ? byKey.get(section.key).is_visible !== false : true,
    order: byKey.has(section.key) ? Number(byKey.get(section.key).display_order) : 1000 + defaultIndex.get(section.key)!,
  }))
    .sort((a, b) => a.order - b.order)
    .map(({ order: _order, ...section }) => section as HomeSectionSetting)

  const missing = error ? [] : sections.filter((section) => !byKey.has(section.key))
  return { sections, ready: !error, missing }
}

// Saves the given order (and visibility) as display_order 0..n-1.
export async function saveHomeSections(supabase: any, sections: HomeSectionSetting[]) {
  const { error } = await supabase.from("homepage_sections").upsert(
    sections.map((section, index) => ({
      section_key: section.key,
      is_visible: section.isVisible,
      display_order: index,
      updated_at: new Date().toISOString(),
    })),
    { onConflict: "section_key" },
  )
  if (error) throw error
}
