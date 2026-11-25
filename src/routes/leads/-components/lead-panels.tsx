import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { ChevronRight, Mail, Pencil, Phone } from 'lucide-react'
import { isAxiosError } from 'axios'
import { useState } from 'react'
import { toast } from 'sonner'

import { LEAD_QUERY_KEYS } from '@/api/lead/query'
import type { DuplicateLeadResponse, LeadDetail, UpdateLeadPayload } from '@/api/lead/schema'
import { leadService } from '@/api/lead/service'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { getErrorMessage } from '@/helpers/error'
import { cn } from '@/lib/utils'

import {
  FIELD_EXAMPLES,
  STATUS_META,
  describeEvent,
  formatDay,
  formatTime,
  telHref
} from './lead-format'

const DETAIL_FIELDS = [
  ['first_name', 'First name'],
  ['last_name', 'Last name'],
  ['company', 'Company'],
  ['phone', 'Phone'],
  ['email', 'Email'],
  ['street', 'Street'],
  ['town', 'Town'],
  ['state', 'State'],
  ['zip', 'ZIP']
] as const

type DetailKey = (typeof DETAIL_FIELDS)[number][0]

/** Long values get the full row, so they aren't clipped inside the input. */
const WIDE = new Set<DetailKey>(['company', 'email', 'street'])
const AUTOCOMPLETE: Record<DetailKey, string> = {
  first_name: 'given-name',
  last_name: 'family-name',
  company: 'organization',
  phone: 'tel',
  email: 'email',
  street: 'street-address',
  town: 'address-level2',
  state: 'address-level1',
  zip: 'postal-code'
}

export const useUpdateLead = (lead: LeadDetail, projectId: number | null, done: () => void) => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: UpdateLeadPayload) => leadService.update(lead.id, payload, projectId),
    onSuccess: async saved => {
      queryClient.setQueryData(LEAD_QUERY_KEYS.detail(lead.id, projectId), saved)
      done()
      await queryClient.invalidateQueries({ queryKey: LEAD_QUERY_KEYS.all() })
    },
    onError: error => {
      if (isAxiosError(error) && error.response?.status === 409) {
        const dup = (error.response.data as Partial<DuplicateLeadResponse>).lead
        toast.error(
          `Another open lead already uses this phone or email${dup?.owner ? ` (${dup.owner})` : ''}. Change it, or open that lead from All leads.`
        )
        return
      }
      toast.error(getErrorMessage(error))
    }
  })
}

/** Who they are and how to reach them; editable in place. */
export const ContactCard = ({
  lead,
  projectId
}: {
  lead: LeadDetail
  projectId: number | null
}) => {
  const [editing, setEditing] = useState(false)
  const [form, setForm] = useState<Record<DetailKey, string>>({} as Record<DetailKey, string>)
  const update = useUpdateLead(lead, projectId, () => setEditing(false))

  const start = () => {
    setForm(
      Object.fromEntries(DETAIL_FIELDS.map(([k]) => [k, lead[k] ?? ''])) as Record<
        DetailKey,
        string
      >
    )
    setEditing(true)
  }
  const address = [lead.street, [lead.town, lead.state].filter(Boolean).join(', '), lead.zip]
    .filter(Boolean)
    .join(' ')

  return (
    <section className='rounded-lg border border-border p-4'>
      <div className='flex items-center justify-between gap-2'>
        <h2 className='text-[13px] font-semibold'>Contact</h2>
        {!editing && (
          <Button size='sm' variant='ghost' onClick={start}>
            <Pencil />
            Edit contact
          </Button>
        )}
      </div>
      {editing ? (
        <div className='mt-2'>
          <div className='grid grid-cols-2 gap-2'>
            {DETAIL_FIELDS.map(([key, label], i) => (
              <div key={key} className={cn('flex flex-col gap-1', WIDE.has(key) && 'col-span-2')}>
                <Label htmlFor={`lead-${key}`} className='text-[12px] text-text-secondary'>
                  {label}
                </Label>
                <Input
                  id={`lead-${key}`}
                  autoFocus={i === 0}
                  autoComplete={AUTOCOMPLETE[key]}
                  placeholder={FIELD_EXAMPLES[key]}
                  value={form[key]}
                  onChange={e => setForm(prev => ({ ...prev, [key]: e.target.value }))}
                />
              </div>
            ))}
          </div>
          <div className='mt-3 flex justify-end gap-2'>
            <Button variant='outline' size='sm' onClick={() => setEditing(false)}>
              Cancel
            </Button>
            <Button size='sm' disabled={update.isPending} onClick={() => update.mutate(form)}>
              Save
            </Button>
          </div>
        </div>
      ) : (
        <div className='mt-2 flex flex-col gap-1.5 text-[13px]'>
          {lead.phone && (
            <a href={telHref(lead.phone)} className='flex items-center gap-2 hover:underline'>
              <Phone className='size-3.5 text-text-tertiary' strokeWidth={1.5} />
              {lead.phone}
            </a>
          )}
          {lead.email && (
            <a
              href={`mailto:${lead.email}`}
              className='flex min-w-0 items-center gap-2 hover:underline'
            >
              <Mail className='size-3.5 shrink-0 text-text-tertiary' strokeWidth={1.5} />
              <span className='min-w-0 break-all'>{lead.email}</span>
            </a>
          )}
          {address && <div className='text-text-secondary'>{address}</div>}
          {lead.customer_id && (
            <div>
              EBMS customer <span className='font-medium'>{lead.customer_id}</span>
              {lead.customer_salesman && (
                <span className='text-text-tertiary'> · salesman {lead.customer_salesman}</span>
              )}
            </div>
          )}
          {!lead.phone && !lead.email && !address && (
            <div className='text-text-tertiary'>No contact details yet.</div>
          )}
        </div>
      )}
    </section>
  )
}

/** A note that stays on top of the lead: "Prefers texts", "Wife decides". */
export const StandingNote = ({
  lead,
  projectId
}: {
  lead: LeadDetail
  projectId: number | null
}) => {
  const [text, setText] = useState<string | null>(null)
  const update = useUpdateLead(lead, projectId, () => setText(null))
  const editing = text !== null
  return (
    <section className='rounded-lg border border-border p-4'>
      <div className='flex items-center justify-between gap-2'>
        <h2 className='text-[13px] font-semibold'>Standing note</h2>
        {!editing && (
          <Button size='sm' variant='ghost' onClick={() => setText(lead.standing_note)}>
            <Pencil />
            {lead.standing_note ? 'Edit' : 'Add'}
          </Button>
        )}
      </div>
      {editing ? (
        <>
          <Textarea
            rows={3}
            className='mt-2'
            aria-label='Standing note'
            placeholder='Anything to remember every time: best time to call, who decides…'
            value={text}
            onChange={e => setText(e.target.value)}
          />
          <div className='mt-2 flex justify-end gap-2'>
            <Button variant='outline' size='sm' onClick={() => setText(null)}>
              Cancel
            </Button>
            <Button
              size='sm'
              disabled={update.isPending}
              onClick={() => update.mutate({ standing_note: text })}
            >
              Save
            </Button>
          </div>
        </>
      ) : (
        <p
          className={cn(
            'mt-1 text-[13px] wrap-break-word whitespace-pre-wrap',
            lead.standing_note ? 'text-foreground' : 'text-text-tertiary'
          )}
        >
          {lead.standing_note || 'None.'}
        </p>
      )}
    </section>
  )
}

/** Labels for building-of-interest keys whose name doesn't read well as is. */
const BUILDING_LABEL: Record<string, string> = {
  product_id: 'Product',
  serial_number: 'Serial number',
  size_style: 'Size and style',
  shedpro_request: 'ShedPro request'
}

const buildingLines = (b: Record<string, unknown> | null): string[] =>
  b
    ? Object.entries(b)
        .filter(([, v]) => v != null && v !== '' && typeof v !== 'object')
        .map(([k, v]) => `${BUILDING_LABEL[k] ?? k.replace(/_/g, ' ')}: ${String(v)}`)
    : []

type DesignOption = { text?: string; price?: string }

const designOptions = (b: Record<string, unknown> | null): DesignOption[] =>
  Array.isArray(b?.['options']) ? (b['options'] as DesignOption[]) : []

/** ShedPro emails the parser couldn't fully read or check. */
const reviewNotes = (lead: LeadDetail): string[] =>
  lead.submissions.flatMap(s => [
    ...(s.parse_status === 'needs_review'
      ? s.issues.length
        ? s.issues
        : ['The ShedPro email could not be read in full. Check it against the email.']
      : []),
    ...(s.missing_requests.length
      ? [`ShedPro request #${s.missing_requests.join(', #')} never arrived.`]
      : [])
  ])

/** What the customer asked for, and the EBMS proposals made for them. */
export const AskedCard = ({ lead }: { lead: LeadDetail }) => {
  const building = buildingLines(lead.building_of_interest)
  const options = designOptions(lead.building_of_interest)
  const review = reviewNotes(lead)
  if (!lead.message && !building.length && !lead.proposals.length && !review.length) return null
  return (
    <section className='rounded-lg border border-border p-4'>
      <h2 className='text-[13px] font-semibold'>What they asked</h2>
      {review.length > 0 && (
        <ul role='status' className='-mx-4 mt-2 bg-warning/6 px-4 py-2 text-[12px] text-warning'>
          {review.map((note, i) => (
            <li key={i}>{note}</li>
          ))}
        </ul>
      )}
      {lead.message && (
        <p className='mt-1 text-[13px] wrap-break-word whitespace-pre-wrap'>{lead.message}</p>
      )}
      {building.length > 0 && (
        <ul className='mt-2 text-[12.5px] text-text-secondary'>
          {building.map(line => (
            <li key={line} className='first-letter:uppercase'>
              {line}
            </li>
          ))}
        </ul>
      )}
      {options.length > 0 && (
        <details className='group mt-2 text-[12.5px]'>
          <summary className='flex cursor-pointer list-none items-center gap-1 text-text-secondary transition-colors duration-80 hover:text-foreground [&::-webkit-details-marker]:hidden'>
            <ChevronRight className='size-3.5 transition-[rotate] duration-150 ease-out group-open:rotate-90' />
            {options.length} priced option{options.length === 1 ? '' : 's'}
          </summary>
          <ul className='mt-1 flex flex-col gap-0.5'>
            {options.map((o, i) => (
              <li key={i} className='flex justify-between gap-3'>
                <span className='min-w-0'>{o.text}</span>
                {o.price && <span className='shrink-0 tabular-nums'>{o.price}</span>}
              </li>
            ))}
          </ul>
        </details>
      )}
      {lead.proposals.length > 0 && (
        <div className='mt-3'>
          <div className='text-[12.5px] font-medium text-text-secondary'>Proposals</div>
          <ul className='mt-1 flex flex-col gap-1 text-[13px]'>
            {lead.proposals.map(p => (
              <li key={p.arqt_autoid}>
                <span className='font-medium'>Quote {p.quote || p.arqt_autoid}</span>
                {p.quoted_on && (
                  <span className='text-text-tertiary'> · {formatDay(p.quoted_on)}</span>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}

/** The append-only history, newest first, and this person's other leads. */
export const HistoryCard = ({ lead }: { lead: LeadDetail }) => (
  <section className='rounded-lg border border-border p-4'>
    <h2 className='text-[13px] font-semibold'>History</h2>
    <ol className='mt-2 flex flex-col gap-3'>
      {[...lead.events].reverse().map(e => (
        <li key={e.id} className='text-[13px]'>
          <div className='flex flex-wrap items-baseline gap-x-2'>
            <span className='font-medium'>{describeEvent(e)}</span>
            <span className='text-[12px] text-text-tertiary'>
              {formatDay(e.at)}, {formatTime(e.at)}
              {e.actor ? ` · ${e.actor.name}` : ''}
            </span>
          </div>
          {e.note && (
            <p className='mt-0.5 wrap-break-word whitespace-pre-wrap text-text-secondary'>
              {e.note}
            </p>
          )}
        </li>
      ))}
    </ol>
    {lead.previous_leads.length > 0 && (
      <div className='mt-4 border-t border-border pt-3'>
        <div className='text-[12.5px] font-medium text-text-secondary'>
          Other leads for this person
        </div>
        <ul className='mt-1 flex flex-col gap-1 text-[13px]'>
          {lead.previous_leads.map(p => (
            <li key={p.id}>
              <Link to='/leads/$leadId' params={{ leadId: String(p.id) }} className='underline'>
                {formatDay(p.created_at)}
              </Link>{' '}
              <span className={cn('rounded px-1.5 py-0.5 text-[11px]', STATUS_META[p.status].chip)}>
                {STATUS_META[p.status].label}
              </span>
              {p.owner && <span className='text-text-tertiary'> · {p.owner.name}</span>}
            </li>
          ))}
        </ul>
      </div>
    )}
  </section>
)
