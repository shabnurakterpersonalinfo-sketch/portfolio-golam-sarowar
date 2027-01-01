// Remove "use client" directive - this is now a Server Component
import { createClient } from "@/lib/supabase/server"
import { Navbar } from "@/components/navbar"
import { Footer } from "@/components/footer"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ContactForm } from "@/components/contact-form"
import { ScrollButton } from "@/components/scroll-button"
import { DownloadCVButton } from "@/components/download-cv-button"
import {
  Download,
  Mail,
  School,
  Briefcase,
  Calendar,
  MapPin,
  BookOpen,
  Users,  
  ExternalLink,
  Award,
  Laptop,
  Languages,
  Heart,
  Building2,
  Phone,
  Facebook,
  Twitter,
  FileText,
  Quote,
  Mic,
  BadgeCheck,
  Image as ImageIcon,
} from "lucide-react"
import {
  LinkedinIcon,
  OrcidIcon,
  GithubIcon,
  ResearchGateIcon,
  GoogleScholarIcon,
  YoutubeIcon,
} from "@/components/icons/brand-icons"
import Image from "next/image"
import Link from "next/link"
import { ConferencePublicationSummary } from "@/components/conference-publication-summary"
import { LinkPreview } from "@/components/link-preview"
import { GalleryTeaser } from "@/components/gallery-teaser"
import { HeroSlider } from "@/components/hero-slider"
import { ExperienceCard } from "@/components/experience-card"
import { EntryLogo, EntryOrgLink } from "@/components/entry-logo"
import { EntryMedia } from "@/components/entry-media"
import { parseEntryMedia } from "@/lib/entry-media"
import { HeroSummarySlide } from "@/components/hero-summary-slide"
import { getHomeSections, type HomeSectionKey } from "@/lib/home-sections"
import { Fragment } from "react"
import {
  HERO_SLIDE_TYPES,
  INTRODUCTION_LABEL,
  INTRODUCTION_SLIDE,
  getHeroSlideItems,
  heroSlideIntervalMs,
  type HeroSlideItem,
} from "@/lib/hero-slides"

const heroSlideIcons: Record<string, React.ComponentType<{ className?: string }>> = {
  experiences: Briefcase,
  education: School,
  publications: BookOpen,
  awards: Award,
  scholarly_activities: Mic,
  certifications: BadgeCheck,
  volunteering: Heart,
  gallery: ImageIcon,
}

type HeroSlideView =
  | { kind: "intro"; id: string; heading: string }
  | {
      kind: "section"
      id: string
      slideType: string
      eyebrow: string
      heading: string
      subheading: string
      href: string
      items: HeroSlideItem[]
    }

const categoryIcons = {
  Interpersonal: Users,
  Technical: Laptop,
  Languages: Languages,
}

// Flag images mapping - using flagcdn.com CDN for high-quality flag images
const languageFlags: Record<string, string> = {
  Bengali: "https://flagcdn.com/w320/bd.png",
  Bangla: "https://flagcdn.com/w320/bd.png",
  English: "https://flagcdn.com/w320/gb.png",
  Hindi: "https://flagcdn.com/w320/in.png",
  Urdu: "https://flagcdn.com/w320/pk.png",
  Arabic: "https://flagcdn.com/w320/sa.png",
  Spanish: "https://flagcdn.com/w320/es.png",
  French: "https://flagcdn.com/w320/fr.png",
  German: "https://flagcdn.com/w320/de.png",
  Chinese: "https://flagcdn.com/w320/cn.png",
  Japanese: "https://flagcdn.com/w320/jp.png",
}

// Force dynamic rendering to prevent caching in production
export const dynamic = 'force-dynamic'
export const revalidate = 0

export default async function Home() {
  const supabase = await createClient()

  const { data: profile } = await supabase.from("profiles").select("*").single()
  const { data: education } = await supabase.from("education").select("*").order("display_order", { ascending: true })
  const { data: experiences } = await supabase
    .from("experiences")
    .select("*")
    .order("display_order", { ascending: true })
  const { data: publications } = await supabase
    .from("publications")
    .select("*")
    .order("display_order", { ascending: true })
  const { data: awards } = await supabase.from("awards").select("*").order("display_order", { ascending: true })
  const { data: skills } = await supabase.from("skills").select("*").order("display_order", { ascending: true })
  const { data: volunteering } = await supabase
    .from("volunteering")
    .select("*")
    .order("display_order", { ascending: true })
  const { data: scholarlyActivities } = await supabase
    .from("scholarly_activities")
    .select("*")
    .order("display_order", { ascending: true })
  const { data: certifications } = await supabase
    .from("certifications")
    .select("*")
    .order("display_order", { ascending: true })
  const { data: galleryItems } = await supabase
    .from("gallery_items")
    .select("*")
    .order("display_order", { ascending: true })

  const { sections: homeSections } = await getHomeSections(supabase)

  const { data: heroSlideRows } = await supabase
    .from("hero_slides")
    .select("*")
    .order("display_order", { ascending: true })
    .order("created_at", { ascending: true })

  // The Introduction is a row too (so it can be moved or hidden); if the round-2
  // migration hasn't run yet there is no such row, so it is shown first.
  const orderedSlideRows: any[] = heroSlideRows || []
  if (!orderedSlideRows.some((row) => row.slide_type === INTRODUCTION_SLIDE)) {
    orderedSlideRows.unshift({ id: INTRODUCTION_SLIDE, slide_type: INTRODUCTION_SLIDE, is_active: true })
  }

  const heroSlides = (
    await Promise.all(
      orderedSlideRows
        .filter((row) => row.is_active)
        .map(async (row: any) => {
          if (row.slide_type === INTRODUCTION_SLIDE) {
            return { kind: "intro", id: row.id as string, heading: INTRODUCTION_LABEL } as HeroSlideView
          }
          const config = HERO_SLIDE_TYPES[row.slide_type]
          if (!config) return null
          const itemIds = row.selection_mode === "selected" ? row.item_ids : null
          const items = await getHeroSlideItems(supabase, row.slide_type, row.item_limit || 3, itemIds)
          if (items.length === 0) return null
          return {
            kind: "section",
            id: row.id as string,
            slideType: row.slide_type as string,
            eyebrow: config.label,
            heading: (row.heading as string) || config.defaultHeading,
            subheading: (row.subheading as string) || config.defaultSubheading,
            href: config.href,
            items,
          } as HeroSlideView
        }),
    )
  ).filter((slide): slide is HeroSlideView => slide !== null)

  // Never leave the hero empty: if every slide is hidden, show the Introduction.
  if (heroSlides.length === 0) {
    heroSlides.push({ kind: "intro", id: INTRODUCTION_SLIDE, heading: INTRODUCTION_LABEL })
  }

  const researchExperiences = experiences?.filter((exp: any) => exp.category === "Research") || []
  const industryExperiences = experiences?.filter((exp: any) => exp.category === "Industry") || []

  const academicPublications = publications?.filter((pub: any) => pub.category === "Academic Publication") || []
  const nonAcademicPublications = publications?.filter((pub: any) => pub.category === "Non-Academic Publication") || []
  const conferencePublications = publications?.filter((pub: any) => pub.category === "Conference Publication") || []
  const workInProgress = publications?.filter((pub: any) => pub.category === "Work in Progress") || []

  const groupedSkills = skills?.reduce(
    (acc: any, skill: any) => {
      if (!acc[skill.category]) {
        acc[skill.category] = []
      }
      acc[skill.category].push(skill)
      return acc
    },
    {} as Record<string, typeof skills>,
  )

  const maxItemsToShow = 3

  // For each tabbed section, only keep tabs that actually have content, ordered so a
  // tab with data always comes before an empty one (an empty tab is never shown at
  // all — there's nothing to click into). The first surviving tab becomes the
  // default/active one. If every tab in a section is empty, the section itself is
  // hidden further down (see the `.length > 0` guards around each <section>).
  const gridColsClass: Record<number, string> = {
    1: "grid-cols-1",
    2: "grid-cols-2",
    3: "grid-cols-3",
    4: "grid-cols-4",
  }

  const experienceTabs = [
    { key: "research", label: "Research", items: researchExperiences },
    { key: "industry", label: "Industry", items: industryExperiences },
  ].filter((tab) => tab.items.length > 0)

  const publicationTabs = [
    { key: "academic", label: "Academic", items: academicPublications },
    { key: "conference", label: "Conference", items: conferencePublications },
    { key: "non-academic", label: "Non-Academic", items: nonAcademicPublications },
    { key: "work-in-progress", label: "In Progress", items: workInProgress },
  ].filter((tab) => tab.items.length > 0)

  const skillTabs = [
    { key: "technical", label: "Technical", items: groupedSkills?.Technical || [] },
    { key: "interpersonal", label: "Interpersonal", items: groupedSkills?.Interpersonal || [] },
    { key: "languages", label: "Languages", items: groupedSkills?.Languages || [] },
  ].filter((tab) => tab.items.length > 0)

  const introSlide = (
    <div className="h-full flex items-center px-4 sm:px-6 lg:px-8 pt-12 pb-24 sm:pt-16 md:pt-20 lg:pt-24">
      <div className="mx-auto max-w-7xl w-full">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 md:gap-12 lg:gap-16 items-center">
          <div className="order-2 lg:order-1 space-y-4 sm:space-y-6 text-center lg:text-left animate-slide-from-left">
            <div>
              <p className="text-sm sm:text-base text-muted-foreground mb-2">Welcome to my portfolio</p>
              <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold text-primary mb-3 sm:mb-4 leading-tight">
                {profile?.full_name || "Mohammad Golam Sarowar"}
              </h1>
              <p className="text-lg sm:text-xl md:text-2xl text-foreground/80 mb-4 sm:mb-6">
                {profile?.title || "Network Engineer & Researcher"}
              </p>
              <p className="text-sm sm:text-base md:text-lg text-muted-foreground max-w-xl mx-auto lg:mx-0">
                {profile?.bio ||
                  "Network Engineer and Researcher specializing in Core IP Networks, Distributed Systems, IoT, AI/ML, and Federated Learning for secure, reliable digital infrastructure."}
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 justify-center lg:justify-start">
              <ScrollButton targetId="contact">
                <Button
                  size="lg"
                  className="bg-primary hover:bg-primary-dark text-white w-full sm:w-auto px-6 py-2.5 sm:px-8 sm:py-3 text-sm sm:text-base"
                >
                  <Mail className="h-4 w-4 sm:h-5 sm:w-5 mr-2" />
                  Get in Touch
                </Button>
              </ScrollButton>
              <DownloadCVButton cvUrl={profile?.cv_url} />
            </div>
          </div>

          <div className="order-1 lg:order-2 flex justify-center animate-slide-from-right">
            <div className="relative w-48 h-48 sm:w-56 sm:h-56 md:w-64 md:h-64 lg:w-80 lg:h-80 group">
              <div className="absolute inset-0 bg-primary/10 rounded-full blur-2xl group-hover:bg-primary/20 transition-all duration-500"></div>
              <div className="relative w-full h-full rounded-full overflow-hidden border-4 sm:border-8 border-primary shadow-2xl transition-all duration-500 hover:scale-105 hover:shadow-primary/50">
                <Image
                  src={profile?.profile_image || "/placeholder.svg?height=400&width=400"}
                  alt={profile?.full_name || "Mohammad Golam Sarowar"}
                  fill
                  className="object-cover transition-transform duration-500 group-hover:scale-110"
                  priority
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )

  // Every homepage section, keyed so the admin's Homepage Layout page can order and
  // hide them. Each block keeps its own "has content" guard.
  const homeSectionBlocks: Record<HomeSectionKey, React.ReactNode> = {
    hero: (
      <>
          <section
            id="home"
            className="relative bg-gradient-to-br from-white via-primary-light/30 to-white"
          >
            <HeroSlider
              labels={heroSlides.map((slide) => slide.heading)}
              intervalMs={heroSlideIntervalMs(profile)}
            >
              {heroSlides.map((slide) =>
                slide.kind === "intro" ? (
                  <div key={slide.id} className="h-full">
                    {introSlide}
                  </div>
                ) : (
                  <HeroSummarySlide
                    key={slide.id}
                    eyebrow={slide.eyebrow}
                    heading={slide.heading}
                    subheading={slide.subheading}
                    href={slide.href}
                    items={slide.items}
                    fallbackIcon={heroSlideIcons[slide.slideType] || Award}
                  />
                ),
              )}
            </HeroSlider>
          </section>
      </>
    ),
    education: (
      <>
          <section id="education" className="py-20 md:py-24 scroll-mt-20">
            <div className="container mx-auto px-6 max-w-7xl">
              <div className="text-center mb-16">
                <h2 className="text-4xl md:text-5xl font-bold text-primary mb-4">Education</h2>
                <div className="w-20 h-1.5 bg-primary mx-auto rounded-full mb-6"></div>
                <p className="text-lg text-muted-foreground max-w-2xl mx-auto">Academic journey and qualifications</p>
              </div>

              <div className="max-w-4xl mx-auto space-y-6">
                {education?.map((edu: any) => {
                  const media = parseEntryMedia(edu.media)
                  return (
                    <Card
                      key={edu.id}
                      className="border-l-4 border-primary hover:shadow-xl transition-all duration-300 hover:-translate-y-1"
                    >
                      <CardContent className="p-6 sm:p-8">
                        <div className="flex flex-col sm:flex-row gap-4 sm:gap-5">
                          <EntryLogo src={edu.logo_url} alt={edu.institution} fallbackIcon={School} />
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-col md:flex-row md:justify-between md:items-start gap-3 mb-3">
                              <h3 className="text-xl sm:text-2xl font-bold text-primary">{edu.degree}</h3>
                              <span className="text-sm font-semibold bg-primary text-white px-4 py-1.5 rounded-full whitespace-nowrap self-start">
                                {edu.status}
                              </span>
                            </div>
                            <div className="space-y-3">
                              <div className="flex items-center gap-2 text-foreground/80">
                                <EntryOrgLink
                                  name={[edu.institution, edu.location].filter(Boolean).join(", ")}
                                  url={edu.website_url}
                                  className="font-semibold text-base sm:text-lg"
                                />
                                {edu.website_url && <ExternalLink className="h-4 w-4 text-primary opacity-70" />}
                              </div>
                              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-base text-muted-foreground">
                                <span className="font-medium">
                                  {edu.start_date} - {edu.end_date}
                                </span>
                                {edu.cgpa && <span className="font-bold text-primary text-lg">{edu.cgpa}</span>}
                              </div>
                              {edu.achievements && (
                                <div className="mt-5 pt-5 border-t border-border">
                                  <p className="text-sm font-bold text-foreground mb-2">Core Courses:</p>
                                  <p className="text-base text-muted-foreground leading-relaxed">{edu.achievements}</p>
                                </div>
                              )}
                              {media.length > 0 && (
                                <div className="mt-5 pt-5 border-t border-border">
                                  <EntryMedia items={media} entryTitle={`${edu.degree}, ${edu.institution}`} />
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  )
                })}
              </div>
            </div>
          </section>
      </>
    ),
    experiences: (
      <>
          {experienceTabs.length > 0 && (
          <section id="experiences" className="py-20 md:py-24 scroll-mt-20">
            <div className="container mx-auto px-6 max-w-7xl">
              <div className="text-center mb-16">
                <h2 className="text-4xl md:text-5xl font-bold text-primary mb-4">Professional Experience</h2>
                <div className="w-20 h-1.5 bg-primary mx-auto rounded-full mb-6"></div>
                <p className="text-lg text-muted-foreground max-w-3xl mx-auto leading-relaxed">
                  A comprehensive overview of my academic, teaching, industry, and service experiences that have shaped my
                  professional development and research expertise.
                </p>
              </div>

              <Tabs defaultValue={experienceTabs[0].key} className="max-w-5xl mx-auto">
                <TabsList
                  className={`grid w-full max-w-md mx-auto ${gridColsClass[experienceTabs.length] || "grid-cols-1"} mb-12 h-auto p-1 bg-white shadow-sm`}
                >
                  {experienceTabs.map((tab) => (
                    <TabsTrigger
                      key={tab.key}
                      value={tab.key}
                      className="data-[state=active]:bg-primary data-[state=active]:text-white py-3 text-base font-semibold"
                    >
                      {tab.label}
                    </TabsTrigger>
                  ))}
                </TabsList>

                {researchExperiences.length > 0 && (
                <TabsContent value="research" className="space-y-6">
                  {researchExperiences.slice(0, maxItemsToShow).map((exp: any) => (
                    <ExperienceCard key={exp.id} exp={exp} />
                  ))}
                  {researchExperiences.length > maxItemsToShow && (
                    <div className="flex justify-center pt-4">
                      <Button asChild size="lg" className="bg-primary hover:bg-primary-dark font-semibold">
                        <Link href="/experiences">
                          View All Experiences ({researchExperiences.length}) <ExternalLink className="ml-2 h-5 w-5" />
                        </Link>
                      </Button>
                    </div>
                  )}
                </TabsContent>
                )}

                {industryExperiences.length > 0 && (
                <TabsContent value="industry" className="space-y-6">
                  {industryExperiences.slice(0, maxItemsToShow).map((exp: any) => (
                    <ExperienceCard key={exp.id} exp={exp} />
                  ))}
                  {industryExperiences.length > maxItemsToShow && (
                    <div className="flex justify-center pt-8">
                      <Button asChild size="lg" className="bg-primary hover:bg-primary-dark font-semibold">
                        <Link href="/experiences">
                          View All Experiences ({industryExperiences.length}) <ExternalLink className="ml-2 h-5 w-5" />
                        </Link>
                      </Button>
                    </div>
                  )}
                </TabsContent>
                )}
              </Tabs>
            </div>
          </section>
          )}
      </>
    ),
    scholarly_activities: (
      <>
          {scholarlyActivities && scholarlyActivities.length > 0 && (
          <section id="scholarly-activities" className="py-20 md:py-24 scroll-mt-20">
            <div className="container mx-auto px-6 max-w-7xl">
              <div className="text-center mb-16">
                <h2 className="text-4xl md:text-5xl font-bold text-primary mb-4">Scholarly Activities</h2>
                <div className="w-20 h-1.5 bg-primary mx-auto rounded-full mb-6"></div>
                <p className="text-lg text-muted-foreground max-w-3xl mx-auto leading-relaxed">
                  Conference presentations, workshops, and academic engagements showcasing research dissemination and
                  professional development.
                </p>
              </div>

              <div className="max-w-4xl mx-auto space-y-6">
                {scholarlyActivities?.slice(0, maxItemsToShow).map((activity: any) => (
                  <Card
                    key={activity.id}
                    className="border-l-4 border-primary hover:shadow-xl transition-all duration-300 hover:-translate-y-1"
                  >
                    <CardContent className="p-8">
                      <div className="flex flex-col md:flex-row md:justify-between md:items-start gap-4 mb-3">
                        <h3 className="text-xl font-bold text-foreground flex-1 leading-snug">{activity.title}</h3>
                        <span className="text-xs font-semibold bg-primary text-white px-4 py-1.5 rounded-full whitespace-nowrap self-start">
                          {activity.type}
                        </span>
                      </div>
                      {activity.organization && (
                        <p className="text-base text-muted-foreground mb-3">
                          <span className="font-semibold text-foreground">Organization:</span> {activity.organization}
                        </p>
                      )}
                      <div className="flex items-center gap-2 text-base text-muted-foreground mb-4">
                        <Calendar className="h-5 w-5" />
                        <span className="font-medium">{activity.date}</span>
                      </div>
                      {activity.description && (
                        <p className="text-base text-muted-foreground leading-relaxed">{activity.description}</p>
                      )}
                    </CardContent>
                  </Card>
                ))}
                {scholarlyActivities && scholarlyActivities.length > maxItemsToShow && (
                  <div className="flex justify-center pt-8">
                    <Button asChild size="lg" className="bg-primary hover:bg-primary-dark font-semibold">
                      <Link href="/scholarly-activities">
                        View All Activities ({scholarlyActivities.length}) <ExternalLink className="ml-2 h-5 w-5" />
                      </Link>
                    </Button>
                  </div>
                )}
              </div>
            </div>
          </section>
          )}
      </>
    ),
    publications: (
      <>
          {publicationTabs.length > 0 && (
          <section id="publications" className="py-20 md:py-24 scroll-mt-20">
            <div className="container mx-auto px-6 max-w-7xl">
              <div className="text-center mb-16">
                <h2 className="text-4xl md:text-5xl font-bold text-primary mb-4">Publications</h2>
                <div className="w-20 h-1.5 bg-primary mx-auto rounded-full mb-6"></div>
                <p className="text-lg text-muted-foreground max-w-3xl mx-auto leading-relaxed">
                  A collection of my academic contributions, including peer-reviewed articles, conference presentations,
                  and ongoing research projects.
                </p>
              </div>

              <Tabs defaultValue={publicationTabs[0].key} className="max-w-5xl mx-auto">
                <TabsList
                  className={`grid w-full max-w-3xl mx-auto ${gridColsClass[publicationTabs.length] || "grid-cols-1"} mb-12 h-auto p-1 bg-white shadow-sm`}
                >
                  {publicationTabs.map((tab) => (
                    <TabsTrigger
                      key={tab.key}
                      value={tab.key}
                      className="data-[state=active]:bg-primary data-[state=active]:text-white py-3 text-xs md:text-sm font-semibold"
                    >
                      {tab.label}
                    </TabsTrigger>
                  ))}
                </TabsList>

                {academicPublications.length > 0 && (
                <TabsContent value="academic" className="space-y-6">
                  <div className="grid gap-6">
                    {academicPublications.slice(0, maxItemsToShow).map((pub: any) => (
                      <Card
                        key={pub.id}
                        className="border-l-4 border-primary hover:shadow-lg transition-all duration-300 hover:-translate-y-1"
                      >
                        <CardContent className="p-6">
                          <div className="flex flex-col md:flex-row md:justify-between md:items-start gap-4 mb-4">
                            <h4 className="text-xl font-bold text-foreground flex-1 leading-snug">{pub.title}</h4>
                            {pub.status && (
                              <span
                                className={`text-xs font-semibold px-3 py-1 rounded-full whitespace-nowrap ${
                                  pub.status === "Published" ? "bg-primary text-white" : "bg-yellow-100 text-yellow-800"
                                }`}
                              >
                                {pub.status}
                              </span>
                            )}
                          </div>

                          <div className="space-y-2 text-sm text-muted-foreground mb-4">
                            {pub.authors && (
                              <div className="flex items-center gap-2">
                                <Users className="h-4 w-4 flex-shrink-0 text-primary" />
                                <span>{pub.authors}</span>
                              </div>
                            )}
                            {pub.journal && (
                              <div className="flex items-center gap-2">
                                <BookOpen className="h-4 w-4 flex-shrink-0 text-primary" />
                                <span className="font-medium">{pub.journal}</span>
                              </div>
                            )}
                            <div className="flex items-center gap-4">
                              {pub.publication_date && (
                                <div className="flex items-center gap-2">
                                  <Calendar className="h-4 w-4 flex-shrink-0 text-primary" />
                                  <span>{pub.publication_date}</span>
                                </div>
                              )}
                              {pub.citation_count !== null && pub.citation_count !== undefined && (
                                <div className="flex items-center gap-2">
                                  <Quote className="h-4 w-4 flex-shrink-0 text-primary" />
                                  <span className="font-semibold">
                                    <span className="text-primary">{pub.citation_count}</span> citations
                                  </span>
                                </div>
                              )}
                            </div>
                          </div>

                          {pub.abstract && (
                            <p className="text-sm text-muted-foreground mb-4 leading-relaxed line-clamp-2">{pub.abstract}</p>
                          )}

                          {pub.keywords && pub.keywords.length > 0 && (
                            <div className="mb-4 pt-4 border-t">
                              <div className="flex flex-wrap gap-2">
                                {pub.keywords.map((keyword: any, idx: number) => (
                                  <span key={idx} className="text-xs bg-primary/10 text-primary px-2 py-1 rounded">
                                    {keyword}
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}

                          {pub.academic_pdf && (
                            <Button
                              asChild
                              variant="outline"
                              size="sm"
                              className="border-primary text-primary hover:bg-primary hover:text-white"
                            >
                              <a href={pub.academic_pdf} target="_blank" rel="noopener noreferrer">
                                <FileText className="mr-2 h-4 w-4" />
                                View PDF
                                <ExternalLink className="ml-2 h-4 w-4" />
                              </a>
                            </Button>
                          )}
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                  {academicPublications.length > maxItemsToShow && (
                    <div className="flex justify-center pt-8">
                      <Button asChild size="lg" className="bg-primary hover:bg-primary-dark font-semibold">
                        <Link href="/publications">
                          View All Publications ({academicPublications.length}) <ExternalLink className="ml-2 h-5 w-5" />
                        </Link>
                      </Button>
                    </div>
                  )}
                </TabsContent>
                )}

                {conferencePublications.length > 0 && (
                <TabsContent value="conference" className="space-y-6">
                  <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {conferencePublications.slice(0, maxItemsToShow).map((pub: any) => (
                      <ConferencePublicationSummary key={pub.id} publication={pub} />
                    ))}
                  </div>
                  {conferencePublications.length > maxItemsToShow && (
                    <div className="flex justify-center pt-8">
                      <Button asChild size="lg" className="bg-primary hover:bg-primary-dark font-semibold">
                        <Link href="/publications">
                          View All Conference Publications ({conferencePublications.length}){" "}
                          <ExternalLink className="ml-2 h-5 w-5" />
                        </Link>
                      </Button>
                    </div>
                  )}
                </TabsContent>
                )}

                {nonAcademicPublications.length > 0 && (
                <TabsContent value="non-academic" className="space-y-6">
                  <div className="grid gap-6">
                    {nonAcademicPublications.slice(0, maxItemsToShow).map((pub: any) => (
                      <Card
                        key={pub.id}
                        className="border-l-4 border-primary hover:shadow-lg transition-all duration-300 hover:-translate-y-1"
                      >
                        <CardContent className="p-6">
                          <h4 className="text-xl font-bold text-foreground mb-4 leading-snug">{pub.title}</h4>
                          <div className="flex flex-wrap gap-4 text-sm text-muted-foreground mb-4">
                            {pub.journal && <span className="font-medium">{pub.journal}</span>}
                            {pub.publication_date && (
                              <span className="flex items-center gap-2">
                                <Calendar className="h-4 w-4" />
                                {pub.publication_date}
                              </span>
                            )}
                          </div>
                          {pub.url && (
                            <LinkPreview url={pub.url} title={pub.title} profileImage={profile?.profile_image} />
                          )}
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                  {nonAcademicPublications.length > maxItemsToShow && (
                    <div className="flex justify-center pt-8">
                      <Button asChild size="lg" className="bg-primary hover:bg-primary-dark font-semibold">
                        <Link href="/publications">
                          View All Publications ({nonAcademicPublications.length}){" "}
                          <ExternalLink className="ml-2 h-5 w-5" />
                        </Link>
                      </Button>
                    </div>
                  )}
                </TabsContent>
                )}

                {workInProgress.length > 0 && (
                <TabsContent value="work-in-progress" className="space-y-6">
                  {workInProgress.slice(0, maxItemsToShow).map((pub: any) => (
                    <Card
                      key={pub.id}
                      className="border-l-4 border-yellow-500 hover:shadow-xl transition-all duration-300 hover:-translate-y-1"
                    >
                      <CardContent className="p-8">
                        <div className="flex flex-col md:flex-row md:justify-between md:items-start gap-4 mb-4">
                          <h4 className="text-xl font-bold text-foreground flex-1 leading-snug">{pub.title}</h4>
                          {pub.status && (
                            <span
                              className={`text-xs font-semibold px-4 py-1.5 rounded-full whitespace-nowrap self-start ${
                                pub.status === "Under Review"
                                  ? "bg-blue-100 text-blue-800"
                                  : pub.status === "Revision Phase"
                                  ? "bg-purple-100 text-purple-800"
                                  : "bg-yellow-100 text-yellow-800"
                              }`}
                            >
                              {pub.status}
                            </span>
                          )}
                        </div>

                        {pub.authors && (
                          <div className="flex items-center gap-2 text-base text-muted-foreground mb-4">
                            <Users className="h-5 w-5 flex-shrink-0 text-primary" />
                            <span>{pub.authors}</span>
                          </div>
                        )}

                        {pub.abstract && (
                          <div className="mb-4">
                            <p className="text-base text-muted-foreground leading-relaxed whitespace-pre-line">
                              {pub.abstract}
                            </p>
                          </div>
                        )}

                        {pub.keywords && pub.keywords.length > 0 && (
                          <div className="pt-4 border-t border-border">
                            <p className="text-sm font-bold text-foreground mb-2">Keywords:</p>
                            <div className="flex flex-wrap gap-2">
                              {pub.keywords.map((keyword: any, idx: number) => (
                                <span key={idx} className="text-xs bg-yellow-100 text-yellow-800 px-3 py-1 rounded-full">
                                  {keyword}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  ))}
                  {workInProgress.length > maxItemsToShow && (
                    <div className="flex justify-center pt-8">
                      <Button asChild size="lg" className="bg-primary hover:bg-primary-dark font-semibold">
                        <Link href="/publications">
                          View All Publications ({workInProgress.length}) <ExternalLink className="ml-2 h-5 w-5" />
                        </Link>
                      </Button>
                    </div>
                  )}
                </TabsContent>
                )}
              </Tabs>
            </div>
          </section>
          )}
      </>
    ),
    awards: (
      <>
          {awards && awards.length > 0 && (
          <section id="awards" className="py-20 md:py-24 scroll-mt-20">
            <div className="container mx-auto px-6 max-w-7xl">
              <div className="text-center mb-16">
                <h2 className="text-4xl md:text-5xl font-bold text-primary mb-4">Honors & Awards</h2>
                <div className="w-20 h-1.5 bg-primary mx-auto rounded-full mb-6"></div>
                <p className="text-lg text-muted-foreground max-w-3xl mx-auto leading-relaxed">
                  Recognition and achievements demonstrating academic excellence and outstanding contributions.
                </p>
              </div>

              <div className="max-w-6xl mx-auto">
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
                  {awards?.slice(0, 6).map((award: any) => (
                    <Card
                      key={award.id}
                      className="border-t-4 border-primary hover:shadow-2xl transition-all duration-300 hover:-translate-y-2 overflow-hidden"
                    >
                      <CardContent className="p-0">
                        {/* Award Image */}
                        <div className="relative w-full h-56 bg-gradient-to-br from-gray-50 to-gray-100">
                          {award.image ? (
                            <Image
                              src={award.image}
                              alt={award.title}
                              fill
                              className="object-contain p-4"
                            />
                          ) : (
                            <div className="flex items-center justify-center h-full">
                              <Award className="h-20 w-20 text-gray-300" />
                            </div>
                          )}
                        </div>

                        {/* Award Details */}
                        <div className="p-6">
                          <div className="flex flex-col items-center text-center">
                            <h3 className="text-lg font-bold text-foreground mb-2 leading-snug">{award.title}</h3>
                            <p className="text-base font-semibold text-primary mb-3">{award.issuer}</p>
                            {award.date && (
                              <p className="text-sm text-muted-foreground mb-3">{award.date}</p>
                            )}
                            {award.description && (
                              <p className="text-sm text-muted-foreground leading-relaxed">{award.description}</p>
                            )}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
                {awards && awards.length > 6 && (
                  <div className="flex justify-center pt-12">
                    <Button asChild size="lg" className="bg-primary hover:bg-primary-dark font-semibold">
                      <Link href="/awards">
                        View All Awards ({awards.length}) <ExternalLink className="ml-2 h-5 w-5" />
                      </Link>
                    </Button>
                  </div>
                )}
              </div>
            </div>
          </section>
          )}
      </>
    ),
    certifications: (
      <>
          {certifications && certifications.length > 0 && (
          <section id="certifications" className="py-20 md:py-24 scroll-mt-20">
            <div className="container mx-auto px-6 max-w-7xl">
              <div className="text-center mb-16">
                <h2 className="text-4xl md:text-5xl font-bold text-primary mb-4">Certifications & Training</h2>
                <div className="w-20 h-1.5 bg-primary mx-auto rounded-full mb-6"></div>
                <p className="text-lg text-muted-foreground max-w-3xl mx-auto leading-relaxed">
                  Professional certifications and courses completed along the way.
                </p>
              </div>

              <div className="max-w-6xl mx-auto">
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
                  {certifications.slice(0, 6).map((cert: any) => (
                    <Card
                      key={cert.id}
                      className="border-t-4 border-primary hover:shadow-2xl transition-all duration-300 hover:-translate-y-2 overflow-hidden"
                    >
                      <CardContent className="p-0">
                        <div className="relative w-full h-56 bg-gradient-to-br from-gray-50 to-gray-100">
                          {cert.image ? (
                            <Image
                              src={cert.image}
                              alt={cert.name}
                              fill
                              className="object-contain p-4"
                              sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                            />
                          ) : (
                            <div className="flex items-center justify-center h-full">
                              <BadgeCheck className="h-20 w-20 text-gray-300" />
                            </div>
                          )}
                        </div>

                        <div className="p-6">
                          <div className="flex flex-col items-center text-center">
                            <h3 className="text-lg font-bold text-foreground mb-2 leading-snug">{cert.name}</h3>
                            <p className="text-base font-semibold text-primary mb-3">{cert.issuer}</p>
                            {cert.issue_date && <p className="text-sm text-muted-foreground mb-3">{cert.issue_date}</p>}
                            {cert.credential_url && (
                              <Button
                                asChild
                                variant="outline"
                                className="border-primary text-primary hover:bg-primary hover:text-white"
                              >
                                <a href={cert.credential_url} target="_blank" rel="noopener noreferrer">
                                  <ExternalLink className="h-4 w-4 mr-2" />
                                  Check the Certificate
                                </a>
                              </Button>
                            )}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
                {certifications.length > 6 && (
                  <div className="flex justify-center pt-12">
                    <Button asChild size="lg" className="bg-primary hover:bg-primary-dark font-semibold">
                      <Link href="/skills">
                        View All Certifications ({certifications.length}) <ExternalLink className="ml-2 h-5 w-5" />
                      </Link>
                    </Button>
                  </div>
                )}
              </div>
            </div>
          </section>
          )}
      </>
    ),
    skills: (
      <>
          {skillTabs.length > 0 && (
          <section id="skills" className="py-20 md:py-24 scroll-mt-20">
            <div className="container mx-auto px-6 max-w-7xl">
              <div className="text-center mb-16">
                <h2 className="text-4xl md:text-5xl font-bold text-primary mb-4">Skills & Expertise</h2>
                <div className="w-20 h-1.5 bg-primary mx-auto rounded-full mb-6"></div>
                <p className="text-lg text-muted-foreground max-w-3xl mx-auto leading-relaxed">
                  Technical proficiencies and interpersonal competencies developed through academic training and practical
                  experience.
                </p>
              </div>

              <div className="max-w-6xl mx-auto space-y-8">
                <Tabs defaultValue={skillTabs[0].key} className="w-full">
                  <TabsList
                    className={`grid w-full max-w-2xl mx-auto ${gridColsClass[skillTabs.length] || "grid-cols-1"} mb-12 h-auto p-1 bg-white shadow-sm`}
                  >
                    {skillTabs.map((tab) => (
                      <TabsTrigger
                        key={tab.key}
                        value={tab.key}
                        className="data-[state=active]:bg-primary data-[state=active]:text-white py-3 text-base font-semibold"
                      >
                        {tab.label}
                      </TabsTrigger>
                    ))}
                  </TabsList>

                  {(groupedSkills?.Technical?.length ?? 0) > 0 && (
                  <TabsContent value="technical">
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                      {groupedSkills?.Technical?.slice(0, 8).map((skill: any) => (
                        <Card
                          key={skill.id}
                          className="border-l-4 border-primary hover:shadow-xl transition-all duration-300 hover:-translate-y-1 bg-white"
                        >
                          <CardContent className="p-6">
                            <div className="flex flex-col items-center text-center gap-3">
                              <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                                <Laptop className="h-6 w-6 text-primary" />
                              </div>
                              <h4 className="font-bold text-foreground text-base">{skill.name}</h4>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  </TabsContent>
                  )}

                  {(groupedSkills?.Interpersonal?.length ?? 0) > 0 && (
                  <TabsContent value="interpersonal">
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                      {groupedSkills?.Interpersonal?.slice(0, 8).map((skill: any) => (
                        <Card
                          key={skill.id}
                          className="border-l-4 border-primary hover:shadow-xl transition-all duration-300 hover:-translate-y-1 bg-white"
                        >
                          <CardContent className="p-6">
                            <div className="flex flex-col items-center text-center gap-3">
                              <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                                <Users className="h-6 w-6 text-primary" />
                              </div>
                              <h4 className="font-bold text-foreground text-base">{skill.name}</h4>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  </TabsContent>
                  )}

                  {(groupedSkills?.Languages?.length ?? 0) > 0 && (
                  <TabsContent value="languages">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-4xl mx-auto">
                      {groupedSkills?.Languages?.map((skill: any) => {
                        const flagUrl = languageFlags[skill.name] || null
                        const proficiency = skill.proficiency || skill.description || "Basic"
                        const isHighProficiency =
                          proficiency.toLowerCase().includes("high") ||
                          proficiency.toLowerCase().includes("proficient") ||
                          proficiency.toLowerCase().includes("fluent") ||
                          proficiency.toLowerCase().includes("expert")
                        const isNative = proficiency.toLowerCase().includes("native")

                        return (
                          <Card
                            key={skill.id}
                            className={`hover:shadow-xl transition-all duration-300 hover:-translate-y-1 overflow-hidden border rounded-xl ${
                              isHighProficiency || isNative ? "bg-[#d4f1e8] border-[#036445]/20" : "bg-white border-gray-200"
                            }`}
                          >
                            <CardContent className="p-6">
                              <div className="flex flex-col items-center text-center gap-4">
                                {flagUrl ? (
                                  <div className="relative w-32 h-24 flex items-center justify-center">
                                    <Image
                                      src={flagUrl}
                                      alt={`${skill.name} flag`}
                                      width={128}
                                      height={96}
                                      className="object-contain rounded shadow-sm"
                                      unoptimized
                                    />
                                  </div>
                                ) : (
                                  <div className="w-32 h-24 flex items-center justify-center text-6xl">
                                    🌐
                                  </div>
                                )}
                                <div className="space-y-1">
                                  <h4 className="font-bold text-primary text-xl tracking-tight">{skill.name}</h4>
                                  <p
                                    className={`text-sm ${
                                      isHighProficiency || isNative
                                        ? "text-primary/80 font-medium"
                                        : "text-muted-foreground"
                                    }`}
                                  >
                                    {isNative 
                                      ? "Native" 
                                      : isHighProficiency 
                                        ? `${proficiency.charAt(0).toUpperCase() + proficiency.slice(1).toLowerCase()}`
                                        : proficiency.charAt(0).toUpperCase() + proficiency.slice(1).toLowerCase()
                                    }
                                  </p>
                                </div>
                              </div>
                            </CardContent>
                          </Card>
                        )
                      })}
                    </div>
                  </TabsContent>
                  )}
                </Tabs>

                <div className="flex justify-center pt-8">
                  <Button asChild size="lg" className="bg-primary hover:bg-primary-dark font-semibold">
                    <Link href="/skills">
                      View All Skills & Courses <ExternalLink className="ml-2 h-5 w-5" />
                    </Link>
                  </Button>
                </div>
              </div>
            </div>
          </section>
          )}
      </>
    ),
    volunteering: (
      <>
          {volunteering && volunteering.length > 0 && (
          <section id="volunteering" className="py-20 md:py-24 scroll-mt-20">
            <div className="container mx-auto px-6 max-w-7xl">
              <div className="text-center mb-16">
                <h2 className="text-4xl md:text-5xl font-bold text-primary mb-4">Community Service</h2>
                <div className="w-20 h-1.5 bg-primary mx-auto rounded-full mb-6"></div>
                <p className="text-lg text-muted-foreground max-w-3xl mx-auto leading-relaxed">
                  Community service and volunteer activities demonstrating commitment to social responsibility and
                  community engagement.
                </p>
              </div>

              <div className="max-w-4xl mx-auto space-y-6">
                {volunteering?.slice(0, maxItemsToShow).map((activity: any) => (
                  <Card
                    key={activity.id}
                    className="border-l-4 border-primary hover:shadow-xl transition-all duration-300 hover:-translate-y-1"
                  >
                    <CardContent className="p-8">
                      <div className="flex items-start gap-6">
                        <div className="p-4 bg-primary/10 rounded-xl flex-shrink-0">
                          <Heart className="h-8 w-8 text-primary" />
                        </div>
                        <div className="flex-1">
                          <h3 className="text-2xl font-bold text-foreground mb-3">{activity.role}</h3>
                          <div className="flex items-center gap-3 text-primary font-semibold text-lg mb-3">
                            <Building2 className="h-5 w-5" />
                            <span>{activity.organization}</span>
                          </div>
                          <div className="flex items-center gap-3 text-base text-muted-foreground mb-4">
                            <Calendar className="h-5 w-5" />
                            <span className="font-medium">
                              {activity.start_date} - {activity.end_date}
                            </span>
                          </div>
                          {activity.description && (
                            <p className="text-base text-muted-foreground leading-relaxed">{activity.description}</p>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
                {volunteering && volunteering.length > maxItemsToShow && (
                  <div className="flex justify-center pt-8">
                    <Button asChild size="lg" className="bg-primary hover:bg-primary-dark font-semibold">
                      <Link href="/volunteering">
                        View All Volunteering ({volunteering.length}) <ExternalLink className="ml-2 h-5 w-5" />
                      </Link>
                    </Button>
                  </div>
                )}
              </div>
            </div>
          </section>
          )}
      </>
    ),
    gallery: (
      <>
          {galleryItems && galleryItems.length > 0 && (
          <section id="gallery" className="py-20 md:py-24 scroll-mt-20">
            <div className="container mx-auto px-6 max-w-7xl">
              <div className="text-center mb-16">
                <h2 className="text-4xl md:text-5xl font-bold text-primary mb-4">Gallery</h2>
                <div className="w-20 h-1.5 bg-primary mx-auto rounded-full mb-6"></div>
                <p className="text-lg text-muted-foreground max-w-3xl mx-auto leading-relaxed">
                  Moments from the journey — a running story of milestones, events, and behind-the-scenes highlights.
                </p>
              </div>

              <GalleryTeaser items={galleryItems.slice(0, 6)} />
            </div>
          </section>
          )}
      </>
    ),
    contact: (
      <>
          <section id="contact" className="py-20 md:py-24 scroll-mt-20">
            <div className="container mx-auto px-6 max-w-7xl">
              <div className="text-center mb-16">
                <h2 className="text-4xl md:text-5xl font-bold text-primary mb-4">Get in Touch</h2>
                <div className="w-20 h-1.5 bg-primary mx-auto rounded-full mb-6"></div>
                <p className="text-lg text-muted-foreground max-w-3xl mx-auto leading-relaxed">
                  I welcome opportunities for collaboration, academic discussions, and professional networking. Feel free
                  to reach out for research inquiries, speaking opportunities, or academic consultation.
                </p>
              </div>

              <div className="max-w-6xl mx-auto grid lg:grid-cols-2 gap-12">
                {/* Contact Information */}
                <div className="space-y-6">
                  <Card className="border-2 border-primary/20 shadow-lg">
                    <CardContent className="p-8">
                      <h3 className="text-2xl font-bold text-primary mb-8">Contact Information</h3>
                      <div className="space-y-6">
                        <div className="flex items-start gap-4">
                          <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                            <Mail className="h-6 w-6 text-primary" />
                          </div>
                          <div>
                            <p className="font-semibold text-foreground mb-1">Email</p>
                            <a
                              href={`mailto:${profile?.email || "mohammad.sarowar06@gmail.com"}`}
                              className="text-primary hover:underline"
                            >
                              {profile?.email || "mohammad.sarowar06@gmail.com"}
                            </a>
                          </div>
                        </div>

                        <div className="flex items-start gap-4">
                          <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                            <Phone className="h-6 w-6 text-primary" />
                          </div>
                          <div>
                            <p className="font-semibold text-foreground mb-1">Phone</p>
                            <p className="text-muted-foreground">{profile?.phone || "+880 1234-567890"}</p>
                          </div>
                        </div>

                        <div className="flex items-start gap-4">
                          <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                            <School className="h-6 w-6 text-primary" />
                          </div>
                          <div>
                            <p className="font-semibold text-foreground mb-1">Organization</p>
                            <p className="text-muted-foreground">Digi Jadoo Broadband Ltd.</p>
                          </div>
                        </div>
                      </div>

                      <div className="mt-8 pt-8 border-t border-border">
                        <h4 className="font-bold text-foreground mb-4">Connect with me</h4>
                        <div className="flex gap-4">
                          {profile?.linkedin_url && (
                            <Button
                              asChild
                              variant="outline"
                              size="icon"
                              className="border-2 border-primary hover:bg-primary hover:text-white bg-transparent"
                            >
                              <a href={profile.linkedin_url} target="_blank" rel="noopener noreferrer">
                                <LinkedinIcon className="h-5 w-5" />
                              </a>
                            </Button>
                          )}
                          {profile?.facebook_url && (
                            <Button
                              asChild
                              variant="outline"
                              size="icon"
                              className="border-2 border-primary hover:bg-primary hover:text-white bg-transparent"
                            >
                              <a href={profile.facebook_url} target="_blank" rel="noopener noreferrer">
                                <Facebook className="h-5 w-5" />
                              </a>
                            </Button>
                          )}
                          {profile?.github_url && (
                            <Button
                              asChild
                              variant="outline"
                              size="icon"
                              className="border-2 border-primary hover:bg-primary hover:text-white bg-transparent"
                            >
                              <a href={profile.github_url} target="_blank" rel="noopener noreferrer">
                                <GithubIcon className="h-5 w-5" />
                              </a>
                            </Button>
                          )}
                          {profile?.twitter_url && (
                            <Button
                              asChild
                              variant="outline"
                              size="icon"
                              className="border-2 border-primary hover:bg-primary hover:text-white bg-transparent"
                            >
                              <a href={profile.twitter_url} target="_blank" rel="noopener noreferrer">
                                <Twitter className="h-5 w-5" />
                              </a>
                            </Button>
                          )}
                          {profile?.orcid_url && (
                            <Button
                              asChild
                              variant="outline"
                              size="icon"
                              className="border-2 border-primary hover:bg-primary hover:text-white bg-transparent"
                            >
                              <a href={profile.orcid_url} target="_blank" rel="noopener noreferrer">
                                <OrcidIcon className="h-5 w-5" />
                              </a>
                            </Button>
                          )}
                          {profile?.researchgate_url && (
                            <Button
                              asChild
                              variant="outline"
                              size="icon"
                              className="border-2 border-primary hover:bg-primary hover:text-white bg-transparent"
                            >
                              <a href={profile.researchgate_url} target="_blank" rel="noopener noreferrer">
                                <ResearchGateIcon className="h-5 w-5" />
                              </a>
                            </Button>
                          )}
                          {profile?.googlescholar_url && (
                            <Button
                              asChild
                              variant="outline"
                              size="icon"
                              className="border-2 border-primary hover:bg-primary hover:text-white bg-transparent"
                            >
                              <a href={profile.googlescholar_url} target="_blank" rel="noopener noreferrer">
                                <GoogleScholarIcon className="h-5 w-5" />
                              </a>
                            </Button>
                          )}
                          {profile?.youtube_url && (
                            <Button
                              asChild
                              variant="outline"
                              size="icon"
                              className="border-2 border-primary hover:bg-primary hover:text-white bg-transparent"
                            >
                              <a href={profile.youtube_url} target="_blank" rel="noopener noreferrer">
                                <YoutubeIcon className="h-5 w-5" />
                              </a>
                            </Button>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Contact Form */}
                <div>
                  <Card className="border-2 border-primary/20 shadow-lg">
                    <CardContent className="p-8">
                      <h3 className="text-2xl font-bold text-primary mb-6">Send a Message</h3>
                      <ContactForm />
                    </CardContent>
                  </Card>
                </div>
              </div>
            </div>
          </section>
      </>
    ),
  }

  // Sections that have something to show, so empty ones never take a background slot.
  const homeSectionHasContent: Record<HomeSectionKey, boolean> = {
    hero: true,
    education: true,
    experiences: experienceTabs.length > 0,
    scholarly_activities: !!scholarlyActivities && scholarlyActivities.length > 0,
    publications: publicationTabs.length > 0,
    awards: !!awards && awards.length > 0,
    skills: skillTabs.length > 0,
    certifications: !!certifications && certifications.length > 0,
    volunteering: !!volunteering && volunteering.length > 0,
    gallery: !!galleryItems && galleryItems.length > 0,
    contact: true,
  }
  const visibleHomeSections = homeSections
    .filter((section) => section.isVisible && homeSectionHasContent[section.key])
    .map((section) => section.key)
  const shadedHomeSections = new Set(
    visibleHomeSections.filter((key) => key !== "hero").filter((_, index) => index % 2 === 1),
  )

  return (
    <div className="min-h-screen bg-white">
      <Navbar />
      <main className="overflow-x-hidden">
        {/* Content sections alternate white and light grey in whatever order they are
            placed; the hero keeps its own background. */}
        {visibleHomeSections.map((key) =>
          key === "hero" ? (
            <Fragment key={key}>{homeSectionBlocks.hero}</Fragment>
          ) : (
            <div key={key} className={shadedHomeSections.has(key) ? "bg-muted/30" : "bg-white"}>
              {homeSectionBlocks[key]}
            </div>
          ),
        )}
      </main>

      <Footer />
    </div>
  )
}
