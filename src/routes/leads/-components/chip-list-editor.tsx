import { DragDropProvider } from '@dnd-kit/react'
import { useSortable } from '@dnd-kit/react/sortable'
import { GripVertical, Plus, X } from 'lucide-react'
import { type ReactNode, type Ref, useRef, useState } from 'react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { SORTABLE_PLUGINS, useSortableList } from '@/hooks/use-sortable-list'
import { cn } from '@/lib/utils'

/**
 * A short list of strings as chips: type one and press Enter to add it, ×
 * to remove it, and, when `sortable`, drag to reorder. Text is kept as typed
 * unless `normalize` says otherwise. A value already on the list, in any
 * case, is not added twice.
 */
export const ChipListEditor = ({
  id,
  label,
  value,
  onChange,
  placeholder,
  emptyText,
  sortable = false,
  normalize = s => s,
  invalid
}: {
  id: string
  /** The list's name, for screen readers: "Lost reasons", "Senders". */
  label: string
  value: string[]
  onChange: (next: string[]) => void
  placeholder?: string
  emptyText: string
  sortable?: boolean
  normalize?: (typed: string) => string
  /** Why the typed text can't be added, or null when it can. */
  invalid?: (typed: string) => string | null
}) => {
  const [text, setText] = useState('')
  const input = useRef<HTMLInputElement>(null)
  const typed = normalize(text.trim())
  const taken = typed !== '' && value.some(v => v.toLowerCase() === typed.toLowerCase())
  const problem = !typed
    ? null
    : taken
      ? 'That one is already on the list.'
      : (invalid?.(typed) ?? null)

  const add = () => {
    if (!typed || problem) return
    onChange([...value, typed])
    setText('')
  }
  const remove = (item: string) => {
    onChange(value.filter(v => v !== item))
    // The chip (and its button) is gone: keep focus in the editor.
    input.current?.focus()
  }

  return (
    <div className='mt-2 flex flex-col gap-2'>
      {value.length === 0 ? (
        <p className='text-[13px] text-text-tertiary'>{emptyText}</p>
      ) : sortable ? (
        <SortableChips label={label} value={value} onChange={onChange} onRemove={remove} />
      ) : (
        <ul className='flex flex-wrap gap-1.5' aria-label={label}>
          {value.map(item => (
            <Chip key={item} item={item} onRemove={() => remove(item)} />
          ))}
        </ul>
      )}
      <div className='flex max-w-md items-center gap-2'>
        <Input
          id={id}
          ref={input}
          value={text}
          placeholder={placeholder}
          aria-invalid={problem ? true : undefined}
          aria-describedby={problem ? `${id}-problem` : undefined}
          onChange={e => setText(e.target.value)}
          // Typed and then went straight to Save: keep it rather than lose it.
          onBlur={add}
          onKeyDown={e => {
            if (e.key === 'Enter') {
              e.preventDefault()
              add()
            }
          }}
        />
        <Button variant='outline' disabled={!typed || !!problem} onClick={add}>
          <Plus />
          Add
        </Button>
      </div>
      <p id={`${id}-problem`} role='status' className='text-[12px] text-critical empty:hidden'>
        {problem}
      </p>
    </div>
  )
}

const SortableChips = ({
  label,
  value,
  onChange,
  onRemove
}: {
  label: string
  value: string[]
  onChange: (next: string[]) => void
  onRemove: (item: string) => void
}) => {
  const { local, handleDragEnd } = useSortableList(value, onChange)
  return (
    <DragDropProvider plugins={SORTABLE_PLUGINS} onDragEnd={handleDragEnd}>
      <ul className='flex flex-wrap gap-1.5' aria-label={label}>
        {local.map((item, index) => (
          <SortableChip key={item} item={item} index={index} onRemove={() => onRemove(item)} />
        ))}
      </ul>
    </DragDropProvider>
  )
}

const SortableChip = ({
  item,
  index,
  onRemove
}: {
  item: string
  index: number
  onRemove: () => void
}) => {
  const { ref, handleRef, isDragging } = useSortable({ id: item, index })
  return (
    <Chip item={item} onRemove={onRemove} itemRef={ref} dragging={isDragging}>
      <button
        type='button'
        ref={handleRef}
        className='flex h-full cursor-grab touch-none items-center pr-0.5 pl-1 text-text-tertiary transition-colors duration-80 hover:text-foreground'
        aria-label={`Drag to reorder ${item}`}
      >
        <GripVertical className='size-3.5' strokeWidth={1.5} />
      </button>
    </Chip>
  )
}

const Chip = ({
  item,
  onRemove,
  itemRef,
  dragging,
  children
}: {
  item: string
  onRemove: () => void
  itemRef?: Ref<HTMLLIElement>
  dragging?: boolean
  children?: ReactNode
}) => (
  <li
    ref={itemRef}
    className={cn(
      'flex min-h-7 max-w-full items-stretch rounded-md border border-border bg-background text-[13px]',
      !children && 'ps-1.5',
      dragging && 'opacity-60'
    )}
  >
    {children}
    <span className='min-w-0 self-center px-1 py-1 wrap-break-word'>{item}</span>
    <button
      type='button'
      className='flex shrink-0 items-center rounded-e-md ps-1 pe-1.5 text-text-tertiary transition-colors duration-80 hover:bg-bg-hover hover:text-foreground'
      aria-label={`Remove ${item}`}
      onClick={onRemove}
    >
      <X className='size-3.5' strokeWidth={1.5} />
    </button>
  </li>
)
