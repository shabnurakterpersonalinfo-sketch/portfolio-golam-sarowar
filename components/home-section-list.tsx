"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { ArrowDown, ArrowUp, Eye, EyeOff, GripVertical } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { useToast } from "@/hooks/use-toast"
import { saveHomeSections, type HomeSectionSetting } from "@/lib/home-sections"

// Homepage sections in page order. Drag a row (or use the arrows) to move it; the
// eye button shows or hides it. Every change is saved straight away.
export function HomeSectionList({ initialSections }: { initialSections: HomeSectionSetting[] }) {
  const router = useRouter()
  const { toast } = useToast()
  const [sections, setSections] = useState(initialSections)
  const [dragIndex, setDragIndex] = useState<number | null>(null)
  const [overIndex, setOverIndex] = useState<number | null>(null)
  const [saving, setSaving] = useState(false)

  const persist = async (next: HomeSectionSetting[], message: { title: string; description: string }) => {
    const previous = sections
    setSections(next)
    setSaving(true)
    try {
      await saveHomeSections(createClient(), next)
      toast(message)
      router.refresh()
    } catch (err: any) {
      setSections(previous)
      toast({ title: "Error", description: "Couldn't save the homepage layout. " + err.message, variant: "destructive" })
    } finally {
      setSaving(false)
    }
  }

  const move = (from: number, to: number) => {
    if (to < 0 || to >= sections.length || from === to) return
    const next = [...sections]
    const [moved] = next.splice(from, 1)
    next.splice(to, 0, moved)
    persist(next, { title: "Order saved", description: `"${moved.label}" is now section ${to + 1} on the homepage.` })
  }

  const toggle = (index: number) => {
    const section = sections[index]
    const next = sections.map((s, i) => (i === index ? { ...s, isVisible: !s.isVisible } : s))
    persist(next, {
      title: section.isVisible ? "Section hidden" : "Section shown",
      description: section.label,
    })
  }

  return (
    <div className="space-y-3">
      {sections.map((section, index) => (
        <Card
          key={section.key}
          draggable={!saving}
          onDragStart={(e) => {
            setDragIndex(index)
            e.dataTransfer.effectAllowed = "move"
          }}
          onDragOver={(e) => {
            e.preventDefault()
            if (overIndex !== index) setOverIndex(index)
          }}
          onDrop={(e) => {
            e.preventDefault()
            if (dragIndex !== null) move(dragIndex, index)
            setDragIndex(null)
            setOverIndex(null)
          }}
          onDragEnd={() => {
            setDragIndex(null)
            setOverIndex(null)
          }}
          className={`py-0 border-l-4 border-primary transition-all ${dragIndex === index ? "opacity-40" : ""} ${
            overIndex === index && dragIndex !== null && dragIndex !== index ? "ring-2 ring-primary/40" : ""
          } ${section.isVisible ? "" : "bg-muted/40"}`}
        >
          <CardContent className="p-4 sm:p-5">
            <div className="flex items-center gap-3">
              <span className="cursor-grab active:cursor-grabbing text-muted-foreground" aria-hidden="true">
                <GripVertical className="h-5 w-5" />
              </span>
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary-light text-sm font-bold text-primary">
                {index + 1}
              </span>
              <div className="min-w-0 flex-1">
                <h3
                  className={`font-bold flex items-center gap-2 ${section.isVisible ? "text-foreground" : "text-muted-foreground"}`}
                >
                  <span className="truncate">{section.label}</span>
                  {!section.isVisible && (
                    <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
                      Hidden
                    </span>
                  )}
                </h3>
                <p className="text-sm text-muted-foreground truncate">{section.description}</p>
              </div>
              <div className="flex items-center gap-1">
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => move(index, index - 1)}
                  disabled={saving || index === 0}
                  aria-label="Move up"
                >
                  <ArrowUp className="h-4 w-4" />
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => move(index, index + 1)}
                  disabled={saving || index === sections.length - 1}
                  aria-label="Move down"
                >
                  <ArrowDown className="h-4 w-4" />
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => toggle(index)}
                  disabled={saving}
                  aria-label={section.isVisible ? "Hide on homepage" : "Show on homepage"}
                  title={section.isVisible ? "Hide on homepage" : "Show on homepage"}
                >
                  {section.isVisible ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
