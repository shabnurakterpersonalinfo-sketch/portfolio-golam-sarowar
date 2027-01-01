"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { ArrowDown, ArrowUp, GripVertical, LayoutList, Plus, X } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useToast } from "@/hooks/use-toast"
import { saveHomeSections, type HomeSectionSetting } from "@/lib/home-sections"

// The sections on the homepage, in page order. Sections not on the homepage are
// offered in the "Add a section" dropdown. Drag a row (or use the arrows) to move
// it, and × to take it off the homepage. Every change is saved straight away.
// Stored as homepage_sections rows: added = is_visible true.
export function HomeSectionList({ initialSections }: { initialSections: HomeSectionSetting[] }) {
  const router = useRouter()
  const { toast } = useToast()
  const [added, setAdded] = useState(initialSections.filter((s) => s.isVisible))
  const [available, setAvailable] = useState(initialSections.filter((s) => !s.isVisible))
  const [pick, setPick] = useState("")
  const [dragIndex, setDragIndex] = useState<number | null>(null)
  const [overIndex, setOverIndex] = useState<number | null>(null)
  const [saving, setSaving] = useState(false)

  const persist = async (
    nextAdded: HomeSectionSetting[],
    nextAvailable: HomeSectionSetting[],
    message: { title: string; description: string },
  ) => {
    const previous = { added, available }
    setAdded(nextAdded)
    setAvailable(nextAvailable)
    setSaving(true)
    try {
      await saveHomeSections(createClient(), [
        ...nextAdded.map((s) => ({ ...s, isVisible: true })),
        ...nextAvailable.map((s) => ({ ...s, isVisible: false })),
      ])
      toast(message)
      router.refresh()
    } catch (err: any) {
      setAdded(previous.added)
      setAvailable(previous.available)
      toast({ title: "Error", description: "Couldn't save the homepage layout. " + err.message, variant: "destructive" })
    } finally {
      setSaving(false)
    }
  }

  const move = (from: number, to: number) => {
    if (to < 0 || to >= added.length || from === to) return
    const next = [...added]
    const [moved] = next.splice(from, 1)
    next.splice(to, 0, moved)
    persist(next, available, {
      title: "Order saved",
      description: `"${moved.label}" is now section ${to + 1} on the homepage.`,
    })
  }

  const remove = (index: number) => {
    const section = added[index]
    persist(
      added.filter((_, i) => i !== index),
      [...available, section],
      { title: "Section removed", description: `"${section.label}" is no longer on the homepage.` },
    )
  }

  const add = (key: string) => {
    const section = available.find((s) => s.key === key)
    if (!section) return
    setPick("")
    persist(
      [...added, section],
      available.filter((s) => s.key !== key),
      { title: "Section added", description: `"${section.label}" is now at the bottom of the homepage. Drag it to move it.` },
    )
  }

  return (
    <div className="space-y-6">
      <Card className="py-0">
        <CardContent className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-6">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary-light text-primary">
              <Plus className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <Label htmlFor="add_home_section" className="font-bold">
                Add a section
              </Label>
              <p className="text-sm text-muted-foreground">
                {available.length > 0
                  ? "Pick a section to add it to the bottom of the homepage."
                  : "Every section is already on the homepage."}
              </p>
            </div>
          </div>
          <Select value={pick} onValueChange={add} disabled={saving || available.length === 0}>
            <SelectTrigger id="add_home_section" className="w-full sm:w-64">
              <SelectValue placeholder={available.length > 0 ? "Choose a section" : "Nothing left to add"} />
            </SelectTrigger>
            <SelectContent>
              {available.map((section) => (
                <SelectItem key={section.key} value={section.key}>
                  {section.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      {added.length === 0 ? (
        <Card>
          <CardContent className="p-12 text-center space-y-2">
            <LayoutList className="h-8 w-8 text-primary mx-auto" />
            <p className="text-muted-foreground">No sections on the homepage yet. Add one above.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {added.map((section, index) => (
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
              }`}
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
                    <h3 className="font-bold text-foreground truncate">{section.label}</h3>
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
                      disabled={saving || index === added.length - 1}
                      aria-label="Move down"
                    >
                      <ArrowDown className="h-4 w-4" />
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => remove(index)}
                      disabled={saving}
                      aria-label="Remove from homepage"
                      title="Remove from homepage"
                      className="text-destructive hover:text-destructive"
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
