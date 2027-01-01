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

  const { sections, ready } = await getHomeSections(supabase)

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-primary">Homepage Layout</h1>
        <p className="text-muted-foreground mt-1">
          Drag sections to set the order they appear on the homepage, or use the arrows. The eye button shows or
          hides a section. Changes save immediately. A section with no entries yet stays hidden on the site.
        </p>
      </div>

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
