import { createClient } from "@/lib/supabase/server"
import { redirect } from "next/navigation"
import { Card, CardContent } from "@/components/ui/card"
import { HomeSectionList } from "@/components/home-section-list"
import { getHomeSections } from "@/lib/home-sections"

export default async function AdminHomepageLayout() {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect("/auth/login")
  }

  const { sections, ready, missing } = await getHomeSections(supabase)

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-primary">Homepage Layout</h1>
        <p className="text-muted-foreground mt-1">
          Choose which sections appear on the homepage and in what order. Add a section from the dropdown, drag
          sections (or use the arrows) to reorder them, and click × to take one off. Changes save immediately. A
          section with no entries yet stays hidden on the site.
        </p>
      </div>

      {ready && missing.length > 0 && (
        <Card className="border-amber-300 bg-amber-50">
          <CardContent className="p-4 text-sm text-amber-900">
            {missing.map((section) => section.label).join(", ")} can&apos;t be saved yet. Run the
            <code className="mx-1">20270101000001_homepage_certifications_section.sql</code>
            migration in Supabase to enable it. Until then it shows at the end of the homepage.
          </CardContent>
        </Card>
      )}

      {ready ? (
        <HomeSectionList initialSections={sections} />
      ) : (
        <Card className="border-amber-300 bg-amber-50">
          <CardContent className="p-4 text-sm text-amber-900">
            The homepage layout can&apos;t be changed yet. Run the
            <code className="mx-1">20270101000000_homepage_sections.sql</code>
            migration in Supabase to enable it. Until then the homepage uses the default order.
          </CardContent>
        </Card>
      )}
    </div>
  )
}
