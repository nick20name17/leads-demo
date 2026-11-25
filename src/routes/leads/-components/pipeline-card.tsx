import { useState } from 'react'

import type { LeadDetail, LeadStage } from '@/api/lead/schema'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select'

import { STAGES, STATUS_META, formatMoney, isOpenStatus } from './lead-format'
import { useUpdateLead } from './lead-panels'

/** "6080.00" → "6080": what the rep typed, without the trailing cents. */
const plain = (value: string | null) => (value ? String(Number(value)) : '')

/**
 * Where the deal stands and what it's worth (the client's pipeline, #2043):
 * Contact made → Proposal sent → Negotiations / decisions → Waiting till.
 * Sold and Lost are closed from Log contact, with the outcome.
 */
export const PipelineCard = ({
  lead,
  projectId
}: {
  lead: LeadDetail
  projectId: number | null
}) => {
  const [value, setValue] = useState<string | null>(null)
  const update = useUpdateLead(lead, projectId, () => setValue(null))
  const open = isOpenStatus(lead.status)
  const editing = value !== null && value !== plain(lead.value)

  if (!open) {
    return lead.value ? (
      <section className='rounded-lg border border-border p-4'>
        <h2 className='text-[13px] font-semibold'>Value</h2>
        <p className='mt-1 text-[13px] tabular-nums'>{formatMoney(lead.value)}</p>
      </section>
    ) : null
  }

  return (
    <section className='rounded-lg border border-border p-4'>
      <h2 className='text-[13px] font-semibold'>Pipeline</h2>
      <div className='mt-2 flex flex-col gap-3'>
        <div className='flex flex-col gap-1.5'>
          <Label htmlFor={`stage-${lead.id}`} className='text-[12px] text-text-secondary'>
            Stage
          </Label>
          <Select
            value={lead.status === 'new' ? undefined : lead.status}
            disabled={update.isPending}
            onValueChange={status => update.mutate({ status: status as LeadStage })}
          >
            <SelectTrigger id={`stage-${lead.id}`} size='sm' className='w-full'>
              <SelectValue placeholder='New: not contacted yet' />
            </SelectTrigger>
            <SelectContent>
              {STAGES.map(stage => (
                <SelectItem key={stage} value={stage}>
                  {STATUS_META[stage].label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <form
          className='flex flex-col gap-1.5'
          onSubmit={e => {
            e.preventDefault()
            if (editing) update.mutate({ value: value ?? '' })
          }}
        >
          <Label htmlFor={`value-${lead.id}`} className='text-[12px] text-text-secondary'>
            Value
          </Label>
          <div className='flex gap-2'>
            <div className='relative flex-1'>
              <span
                aria-hidden
                className='pointer-events-none absolute start-2.5 top-1/2 -translate-y-1/2 text-[13px] text-text-tertiary'
              >
                $
              </span>
              <Input
                id={`value-${lead.id}`}
                inputMode='decimal'
                autoComplete='off'
                placeholder='0'
                className='ps-6 tabular-nums'
                value={value ?? plain(lead.value)}
                onChange={e => setValue(e.target.value)}
              />
            </div>
            {editing && (
              <Button type='submit' size='sm' className='h-9' disabled={update.isPending}>
                Save
              </Button>
            )}
          </div>
        </form>
      </div>
    </section>
  )
}
