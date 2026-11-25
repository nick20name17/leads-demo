import { useMutation, useQueryClient } from '@tanstack/react-query'
import { ArrowRight, Clock, Trophy, XCircle } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'

import { LEAD_QUERY_KEYS } from '@/api/lead/query'
import type { ContactKind, ContactOutcome, LeadDetail } from '@/api/lead/schema'
import { leadService } from '@/api/lead/service'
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
import { Textarea } from '@/components/ui/textarea'
import { getErrorMessage } from '@/helpers/error'
import { cn } from '@/lib/utils'

import { CONTACT_KINDS } from './lead-format'
import {
  EMPTY_NEXT,
  NextContactPicker,
  type NextValue,
  nextIsValid,
  toNextContact
} from './next-contact-picker'

const OUTCOMES: { value: ContactOutcome; label: string; icon: typeof Clock; on: string }[] = [
  {
    value: 'working',
    label: 'Still working it',
    icon: Clock,
    on: 'border-text-tertiary bg-bg-active text-foreground'
  },
  { value: 'won', label: 'Sold', icon: Trophy, on: 'border-success bg-success text-white' },
  { value: 'lost', label: 'Lost', icon: XCircle, on: 'border-critical bg-critical text-white' }
]

/**
 * Log a contact (L-01, L-05, L-14). Save stays disabled until a next date is
 * picked, unless the lead is closed as Won or Lost; Lost needs a reason from
 * the company's list. "Save & next call" opens the next lead on Today.
 */
export const LogContactCard = ({
  lead,
  projectId,
  nextLeadId,
  onNext
}: {
  lead: LeadDetail
  projectId: number | null
  nextLeadId: number | null
  onNext: (id: number) => void
}) => {
  const queryClient = useQueryClient()
  const [kind, setKind] = useState<ContactKind>('call')
  const [note, setNote] = useState('')
  const [outcome, setOutcome] = useState<ContactOutcome>('working')
  const [next, setNext] = useState<NextValue>(EMPTY_NEXT)
  const [reason, setReason] = useState('')

  const closing = outcome !== 'working'
  const ok = closing ? outcome === 'won' || !!reason.trim() : nextIsValid(next)

  const save = useMutation({
    mutationFn: (_goNext: boolean) =>
      leadService.logContact(
        lead.id,
        {
          kind,
          note,
          outcome,
          ...(closing
            ? { next_contact_at: null, next_contact_has_time: false }
            : toNextContact(next)),
          ...(outcome === 'lost' ? { lost_reason: reason.trim() } : {})
        },
        projectId
      ),
    onSuccess: async (saved, goNext) => {
      queryClient.setQueryData(LEAD_QUERY_KEYS.detail(lead.id, projectId), saved)
      setNote('')
      setNext(EMPTY_NEXT)
      setOutcome('working')
      setReason('')
      toast.success(closing ? `Closed as ${outcome === 'won' ? 'Sold' : 'Lost'}` : 'Contact logged')
      await queryClient.invalidateQueries({ queryKey: LEAD_QUERY_KEYS.all() })
      if (goNext && nextLeadId != null) onNext(nextLeadId)
    },
    onError: error => toast.error(getErrorMessage(error))
  })

  return (
    <section className='rounded-lg border border-border p-4'>
      <h2 className='text-[13.5px] font-semibold'>Log a contact</h2>
      <div className='mt-2 flex flex-wrap gap-1'>
        {CONTACT_KINDS.map(k => (
          <button
            key={k.value}
            type='button'
            aria-pressed={kind === k.value}
            className={cn(
              'h-8 rounded-md px-2.5 text-[12.5px] font-medium transition-[color,background-color,border-color,scale] duration-80 active:scale-96 sm:h-7',
              kind === k.value
                ? 'bg-bg-active text-foreground'
                : 'text-text-tertiary hover:bg-bg-hover'
            )}
            onClick={() => setKind(k.value)}
          >
            {k.label}
          </button>
        ))}
      </div>
      <Textarea
        rows={3}
        className='mt-2'
        aria-label='What happened?'
        placeholder='What happened? e.g. Not ready until spring, wants a price on the 12×16 instead.'
        value={note}
        onChange={e => setNote(e.target.value)}
      />

      <div className='mt-3 text-[12.5px] font-medium text-text-secondary'>Outcome</div>
      <div className='mt-1 flex flex-wrap gap-1.5'>
        {OUTCOMES.map(o => (
          <button
            key={o.value}
            type='button'
            aria-pressed={outcome === o.value}
            className={cn(
              'flex h-8 items-center gap-1.5 rounded-md border px-2.5 text-[12.5px] font-medium transition-[color,background-color,border-color,scale] duration-80 active:scale-96 sm:h-7',
              outcome === o.value ? o.on : 'border-border text-text-secondary hover:bg-bg-hover'
            )}
            onClick={() => setOutcome(o.value)}
          >
            <o.icon className='size-3.5' strokeWidth={1.5} />
            {o.label}
          </button>
        ))}
      </div>

      {outcome === 'working' && (
        <div className='mt-3'>
          <Label id='log-next' className='text-[12px] text-text-secondary'>
            Next contact{' '}
            <span aria-hidden className='text-critical'>
              *
            </span>
            <span className='sr-only'>(required)</span>
          </Label>
          <div className='mt-1'>
            <NextContactPicker
              id='log-next'
              value={next}
              onChange={setNext}
              describedBy='log-next-hint'
            />
          </div>
          <p
            id='log-next-hint'
            role='status'
            className={cn(
              'mt-1.5 text-[12px]',
              next.date && !ok ? 'text-critical' : 'text-text-tertiary'
            )}
          >
            {next.date
              ? ok
                ? null
                : 'Pick today or later.'
              : 'Every contact needs a next date, so nobody falls through the cracks.'}
          </p>
        </div>
      )}
      {outcome === 'lost' && (
        <div className='mt-3'>
          <Label className='text-[12px] text-text-secondary'>
            Reason{' '}
            <span aria-hidden className='text-critical'>
              *
            </span>
            <span className='sr-only'>(required)</span>
          </Label>
          <div className='mt-1'>
            {lead.lost_reasons.length ? (
              <Select value={reason} onValueChange={setReason}>
                <SelectTrigger className='w-full sm:w-80' aria-label='Lost reason'>
                  <SelectValue placeholder='Pick the reason…' />
                </SelectTrigger>
                <SelectContent>
                  {lead.lost_reasons.map(r => (
                    <SelectItem key={r} value={r}>
                      {r}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : (
              <Input
                aria-label='Lost reason'
                placeholder='Why was it lost?'
                value={reason}
                onChange={e => setReason(e.target.value)}
              />
            )}
          </div>
          <p className='mt-1.5 text-[12px] text-text-tertiary'>
            Closes the lead. Anything more goes in the note.
          </p>
        </div>
      )}
      {outcome === 'won' && (
        <p className='mt-3 text-[12px] text-text-tertiary'>Closes the lead as Won.</p>
      )}

      <div className='mt-4 flex flex-wrap justify-end gap-2'>
        {nextLeadId != null ? (
          <>
            <Button
              variant='outline'
              disabled={!ok || save.isPending}
              onClick={() => save.mutate(false)}
            >
              Save
            </Button>
            <Button disabled={!ok || save.isPending} onClick={() => save.mutate(true)}>
              Save & next call
              <ArrowRight />
            </Button>
          </>
        ) : (
          <Button disabled={!ok || save.isPending} onClick={() => save.mutate(false)}>
            Save contact
          </Button>
        )}
      </div>
    </section>
  )
}
