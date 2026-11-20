import { defaultPreset } from '@dnd-kit/dom'
import { OptimisticSortingPlugin, SortableKeyboardPlugin } from '@dnd-kit/dom/sortable'
import type { DragDropEvents } from '@dnd-kit/react'
import { isSortable } from '@dnd-kit/react/sortable'
import { useState } from 'react'

import { arrayMove } from '@/helpers/array'

type DragEndEvent = Parameters<DragDropEvents['dragend']>[0]

// Extend — never replace — the default preset: passing only the sortable
// plugins to DragDropProvider drops the defaults and silently breaks
// drop-target detection (drag starts but onDragOver never fires).
export const SORTABLE_PLUGINS = [
  ...defaultPreset.plugins,
  SortableKeyboardPlugin,
  OptimisticSortingPlugin
]

/**
 * Mirrors `fields` locally so a drop updates the UI synchronously, ahead of
 * the parent's async optimistic cache update. Resyncs during render (not in an
 * effect) and keys by content, not reference — callers often pass a fresh
 * `.filter()` array each render, which would loop a reference-based check.
 *
 * If `onReorder` returns a promise and it rejects, the drop is undone: the
 * server order never changed, so no resync would ever put the list back.
 */
export const useSortableList = (
  fields: string[],
  onReorder: (next: string[]) => void | Promise<unknown>
) => {
  const key = fields.join(' ')
  const [local, setLocal] = useState(fields)
  const [prevKey, setPrevKey] = useState(key)
  if (key !== prevKey) {
    setPrevKey(key)
    setLocal(fields)
  }

  const handleDragEnd = (event: DragEndEvent) => {
    const { source, target } = event.operation
    if (event.canceled || !source) return
    const from = isSortable(source) ? source.initialIndex : local.indexOf(String(source.id))
    const to = isSortable(source)
      ? source.index
      : target != null
        ? local.indexOf(String(target.id))
        : -1
    if (from === -1 || to === -1 || from === to) return
    const next = arrayMove(local, from, to)
    setLocal(next)
    const result = onReorder(next)
    if (result instanceof Promise) {
      // Only if this drop is still what's shown — a resync or a later drop
      // since then owns the list now.
      result.catch(() => setLocal(current => (current === next ? fields : current)))
    }
  }

  return { local, handleDragEnd }
}
