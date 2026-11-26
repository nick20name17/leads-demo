import type {
  ContactKind,
  LeadBucket,
  LeadEvent,
  LeadRow,
  LeadStage,
  LeadStatus
} from '@/api/lead/schema'

export const STATUS_META: Record<LeadStatus, { label: string; chip: string }> = {
  new: { label: 'New', chip: 'bg-blue-500/12 text-blue-600 dark:text-blue-400' },
  working: { label: 'Contact made', chip: 'bg-warning/6 text-warning' },
  quoted: {
    label: 'Proposal sent',
    chip: 'bg-violet-500/12 text-violet-600 dark:text-violet-400'
  },
  deciding: {
    label: 'Negotiations / decisions',
    chip: 'bg-orange-500/12 text-orange-700 dark:text-orange-400'
  },
  waiting: { label: 'Waiting till', chip: 'bg-sky-500/12 text-sky-700 dark:text-sky-400' },
  won: { label: 'Sold', chip: 'bg-success/8 text-success' },
  lost: { label: 'Lost', chip: 'bg-bg-active text-text-secondary' }
}

/** Example values shown in empty contact fields (the label sits above). */
export const FIELD_EXAMPLES = {
  first_name: 'John',
  last_name: 'Smith',
  company: 'Smith Farms',
  phone: '(315) 555-0100',
  email: 'name@example.com',
  street: '12 Main St',
  town: 'Springfield',
  state: 'NY',
  zip: '13201'
} as const

export const OPEN_STATUSES: LeadStatus[] = ['new', 'working', 'quoted', 'deciding', 'waiting']

/** The pipeline a rep moves an open lead through, in order. */
export const STAGES: LeadStage[] = ['working', 'quoted', 'deciding', 'waiting']

export const isOpenStatus = (status: LeadStatus) => OPEN_STATUSES.includes(status)

const USD = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0
})

/** "$6,080" from the API's decimal string; '' for none. */
export const formatMoney = (value: string | null | undefined) => {
  if (value === null || value === undefined || value === '') return ''
  const n = Number(value)
  return Number.isFinite(n) ? USD.format(n) : ''
}

export const CONTACT_KINDS: { value: ContactKind; label: string }[] = [
  { value: 'call', label: 'Call' },
  { value: 'voicemail', label: 'Voicemail' },
  { value: 'text', label: 'Text' },
  { value: 'email', label: 'Email' },
  { value: 'visit', label: 'Visit' },
  { value: 'other', label: 'Other' }
]

const KIND_LABEL = Object.fromEntries(CONTACT_KINDS.map(k => [k.value, k.label])) as Record<
  ContactKind,
  string
>

const dayStart = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate())

/** Whole days from today to `iso` in the user's own day (negative = past). */
export const daysFromToday = (iso: string, now = new Date()) =>
  Math.round((dayStart(new Date(iso)).getTime() - dayStart(now).getTime()) / 86_400_000)

export const formatDay = (iso: string, now = new Date()) => {
  const d = new Date(iso)
  const days = daysFromToday(iso, now)
  if (days === 0) return 'Today'
  if (days === 1) return 'Tomorrow'
  if (days === -1) return 'Yesterday'
  return d.toLocaleDateString('en-US', {
    weekday: Math.abs(days) < 7 ? 'short' : undefined,
    month: 'short',
    day: 'numeric',
    year: d.getFullYear() === now.getFullYear() ? undefined : 'numeric'
  })
}

export const formatTime = (iso: string) =>
  new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })

/** "Thu, Nov 26, 10:00 AM" or "Thu, Nov 26" for a day picked without a time. */
export const formatNext = (lead: Pick<LeadRow, 'next_contact_at' | 'next_contact_has_time'>) => {
  if (!lead.next_contact_at) return 'No next date'
  const day = formatDay(lead.next_contact_at)
  return lead.next_contact_has_time ? `${day}, ${formatTime(lead.next_contact_at)}` : day
}

/** The line Today shows on the right of a row. */
export const whenLabel = (lead: LeadRow): { text: string; tone: 'blue' | 'red' | 'muted' } => {
  const bucket: LeadBucket | undefined = lead.bucket
  if (bucket === 'new') return { text: 'New', tone: 'blue' }
  if (bucket === 'overdue' && lead.next_contact_at) {
    const n = -daysFromToday(lead.next_contact_at)
    return { text: n <= 0 ? 'Overdue' : `${n} day${n === 1 ? '' : 's'} overdue`, tone: 'red' }
  }
  if (bucket === 'no_next') return { text: 'No next date', tone: 'muted' }
  if (bucket === 'today') {
    return {
      text:
        lead.next_contact_has_time && lead.next_contact_at
          ? formatTime(lead.next_contact_at)
          : 'Any time',
      tone: 'muted'
    }
  }
  return { text: formatNext(lead), tone: 'muted' }
}

export const contactLine = (lead: Pick<LeadRow, 'phone' | 'email' | 'town' | 'state'>) =>
  [lead.phone, lead.email, [lead.town, lead.state].filter(Boolean).join(', ')]
    .filter(Boolean)
    .join(' · ')

/** "tel:" with digits only, so a phone dials from the list (L-19). */
export const telHref = (phone: string) => `tel:${phone.replace(/[^\d+]/g, '')}`

const str = (v: unknown) => (typeof v === 'string' ? v : '')
const who = (v: unknown) =>
  v && typeof v === 'object' && 'name' in v
    ? str((v as { name: unknown }).name) || 'Unassigned'
    : 'Unassigned'

/** The website form behind a website lead's events. */
const WEBSITE_FORM: Record<string, string> = {
  website_quote: 'Product quote',
  website_unit_quote: 'Quote on an in-stock unit',
  website_contact: 'Contact form',
  website_rto: 'Rent-to-own application'
}

/** One history line, in words. */
export const describeEvent = (event: LeadEvent): string => {
  const d = event.data as Partial<
    Record<
      | 'source'
      | 'why'
      | 'named'
      | 'to'
      | 'from'
      | 'salesman'
      | 'contact'
      | 'lost_reason'
      | 'next_contact_at'
      | 'next_contact_has_time'
      | 'quote'
      | 'arqt_autoid'
      | 'request_number'
      | 'quotes'
      | 'from_pool'
      | 'how'
      | 'customer_id'
      | 'name'
      | 'reason'
      | 'customers',
      unknown
    >
  >
  const web = WEBSITE_FORM[str(d.source)]
  switch (event.kind) {
    case 'arrived':
      if (d.source === 'backfill') return 'Added from an open EBMS quote'
      if (web) return `${web} came in from the website`
      return d.source === 'shedpro' ? 'ShedPro request came in' : 'Lead came in'
    case 'assigned':
      if (d.from_pool) return `Assigned to ${who(d.to)} when they clocked in`
      if (d.why === 'typed_by') return `Taken by ${who(d.to)}`
      if (d.why === 'named')
        return d.named
          ? `Assigned to ${who(d.to)}: the customer picked "${str(d.named)}" on the form`
          : `Assigned to ${who(d.to)}, the rep the customer named`
      if (d.why === 'rotation') return `Assigned to ${who(d.to)} by rotation`
      if (d.why === 'salesman') return `Assigned to ${who(d.to)} (salesman ${str(d.salesman)})`
      if (d.why === 'customer_rep') return `Assigned to ${who(d.to)}, the customer's rep`
      if (d.why === 'pool') return 'Waiting for a rep to clock in'
      return d.salesman ? `Unassigned: no user has salesman ${str(d.salesman)}` : 'Unassigned'
    case 'reassigned':
      return `Reassigned from ${who(d.from)} to ${who(d.to)}`
    case 'contact_logged': {
      const kind = KIND_LABEL[str(d.contact) as ContactKind] ?? 'Contact'
      if (d.lost_reason) return `${kind} · closed Lost: ${str(d.lost_reason)}`
      const next = str(d.next_contact_at)
      return next
        ? `${kind} · next ${formatNext({ next_contact_at: next, next_contact_has_time: d.next_contact_has_time === true })}`
        : kind
    }
    case 'status_changed':
      return `Status: ${STATUS_META[str(d.from) as LeadStatus]?.label ?? str(d.from)} → ${
        STATUS_META[str(d.to) as LeadStatus]?.label ?? str(d.to)
      }`
    case 'standing_note_changed':
      return 'Standing note changed'
    case 'details_changed':
      return 'Contact details changed'
    case 'ebms_write_failed': {
      const quotes = Array.isArray(d.quotes) ? d.quotes.map(String) : []
      return `EBMS not updated: proposal ${quotes.join(', ')}. Change it in EBMS.`
    }
    case 'proposal_linked':
      return `Proposal ${str(d.quote) || str(d.arqt_autoid)} linked`
    case 'submission_attached':
      if (d.request_number)
        return `Another ShedPro request (#${str(d.request_number)}) from this person`
      return web
        ? `Another website form (${web.toLowerCase()}) from this person`
        : 'Another enquiry from this person'
    case 'customer_linked':
      return `Matched EBMS customer ${str(d.customer_id)}${d.name ? ` (${str(d.name)})` : ''} ${
        d.how === 'picked' ? 'by hand' : d.how === 'email' ? 'by email' : 'by phone'
      }`
    case 'customer_created':
      return `New EBMS customer ${str(d.customer_id)} created`
    case 'customer_not_created': {
      if (d.reason === 'ambiguous') {
        const found = Array.isArray(d.customers)
          ? d.customers.map(c => who(c)).filter(n => n !== 'Unassigned')
          : []
        return `Not linked to EBMS: more than one customer has this phone or email${
          found.length ? ` (${found.join(', ')})` : ''
        }. Pick one on this lead.`
      }
      if (d.reason === 'none_of_them') return 'None of the EBMS customers found is this person'
      if (d.reason === 'no_name') return 'No EBMS customer created: the lead has no name'
      return 'No EBMS customer created: EBMS refused it. Add the customer in EBMS.'
    }
    case 'auto_reply_sent':
      return 'Auto-reply sent'
    default:
      return event.kind
  }
}
