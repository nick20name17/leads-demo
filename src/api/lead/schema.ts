/**
 * Leads (a small CRM for follow-up), /api/crm/ — not /api/leads/, which is the
 * marketing landing page's form.
 *
 * Times are ISO strings with an offset. "Today" is the user's own day: every
 * read sends the browser's time zone (`tz`).
 */
export type LeadStatus = 'new' | 'working' | 'quoted' | 'deciding' | 'waiting' | 'won' | 'lost'
/** The pipeline a rep moves an open lead through (the client's own names). */
export type LeadStage = 'working' | 'quoted' | 'deciding' | 'waiting'
export type LeadBucket = 'new' | 'overdue' | 'no_next' | 'today' | 'later' | 'closed'
export type LeadSource =
  | 'website_quote'
  | 'website_unit_quote'
  | 'website_contact'
  | 'website_rto'
  | 'shedpro'
  | 'phone'
  | 'walk_in'
  | 'backfill'
export type ContactKind = 'call' | 'voicemail' | 'text' | 'email' | 'visit' | 'other'
export type ContactOutcome = 'working' | 'won' | 'lost'

export interface LeadPerson {
  id: number
  name: string
}

export interface LeadRow {
  id: number
  display_name: string
  first_name: string
  last_name: string
  company: string
  email: string
  phone: string
  town: string
  state: string
  source: LeadSource
  source_label: string
  building_of_interest: Record<string, unknown> | null
  owner: LeadPerson | null
  status: LeadStatus
  next_contact_at: string | null
  next_contact_has_time: boolean
  last_contact_at: string | null
  created_at: string
  closed_at: string | null
  lost_reason: string
  /** The deal's value in dollars, as a decimal string; null = not set. */
  value: string | null
  /** Arrived while no rep was clocked in: waits for the first one. */
  pooled: boolean
  bucket?: LeadBucket
}

export type LeadEventKind =
  | 'arrived'
  | 'assigned'
  | 'reassigned'
  | 'auto_reply_sent'
  | 'contact_logged'
  | 'submission_attached'
  | 'proposal_linked'
  | 'status_changed'
  | 'standing_note_changed'
  | 'details_changed'
  | 'ebms_write_failed'
  | 'customer_linked'
  | 'customer_created'
  | 'customer_not_created'

export interface LeadEvent {
  id: number
  kind: LeadEventKind
  at: string
  actor: LeadPerson | null
  note: string
  data: Record<string, unknown>
}

export interface LeadCustomerChoice {
  autoid: string
  id: string
  name: string
  salesman: string
}

export interface LeadDetail extends LeadRow {
  street: string
  zip: string
  message: string
  standing_note: string
  arcust_autoid: string
  customer_id: string
  /** The linked EBMS customer's SALESMAN code. */
  customer_salesman: string
  /** More than one EBMS customer matched: the rep picks one, or none of them. */
  customer_choices: LeadCustomerChoice[]
  events: LeadEvent[]
  proposals: { arqt_autoid: string; quote: string; quoted_on: string | null }[]
  submissions: LeadSubmissionRow[]
  previous_leads: {
    id: number
    status: LeadStatus
    created_at: string
    closed_at: string | null
    owner: LeadPerson | null
  }[]
  /** The company's own lost reasons; empty = the rep types one. */
  lost_reasons: string[]
}

export interface LeadList {
  count: number
  results: LeadRow[]
}

export interface LeadToday {
  date: string
  remaining: LeadRow[]
  done: LeadRow[]
  tomorrow: LeadRow[]
}

export interface LeadTeamRow {
  owner: LeadPerson | null
  open: number
  new: number
  overdue: number
  due_today: number
  no_next: number
  done_today: number
  /** Leads waiting in the pool (the row with no owner). */
  pooled?: number
  /** Count and $ per pipeline stage; `won` = sold in the last 30 days. */
  stages?: Partial<Record<LeadStage | 'new' | 'won', { count: number; value: string }>>
}

/** One "who has this customer" result: name, address and rep, nothing else.
 * `lead_id` only when the lead is the user's own (or they see every lead). */
export interface LeadDirectoryRow {
  key: string
  name: string
  address: string
  rep: string
  open: boolean
  lead_id: number | null
}

export interface LeadSettingsUser {
  id: number
  name: string
  role: string
  in_rotation: boolean
  position: number
  aliases: string[]
  /** The user's EBMS SALESMAN codes (set on the user), shown for reference. */
  salesmen: string[]
  /** The rep's EBMS worker id (PYEMP.ID), to read their clock-in. */
  ebms_worker: string
}

export interface LeadSubmissionRow {
  id: number
  channel: string
  received_at: string
  parse_status: 'ok' | 'needs_review' | 'rejected'
  /** What the parser couldn't read or check (a ShedPro email). */
  issues: string[]
  flags: string[]
  request_number: number | null
  /** ShedPro request numbers skipped between the last email and this one. */
  missing_requests: number[]
}

/** One email in the project's lead inbox (Setup). */
export interface LeadInboxEmail {
  id: number
  received_at: string
  parse_status: LeadSubmissionRow['parse_status']
  lead_id: number | null
  from: string
  subject: string
  request_number: number | null
  issues: string[]
  /** Why it was not taken as a lead; empty when it was. */
  rejected: string
  missing_requests: number[]
}

export interface LeadInbound {
  /** Where ShedPro's "New Request" emails go for this project. */
  address: string
  /** The only From addresses accepted; anything else is kept, never a lead. */
  senders: string[]
  recent: LeadInboxEmail[]
}

export interface LeadSettings {
  assignment_mode: 'rotation' | 'manual'
  lost_reasons: string[]
  /** Next dates and Lost reasons are written to the EBMS proposals. Superadmin-only switch. */
  ebms_write_back: boolean
  /** Every new lead becomes an EBMS customer (writes ARCUST). Superadmin-only switch. */
  ebms_customers: boolean
  /** '' = no clock-ins: every rep in the rotation takes leads. 'app' = reps press On shift. */
  clock_source: '' | 'ebms' | 'app'
  /** An existing customer's rep who is clocked out: keeps the lead, or it goes round. */
  customer_rep_away: 'keep' | 'rotation'
  users: LeadSettingsUser[]
  inbound: LeadInbound
}

/** The user's own "On shift" (clock_source 'app'). Ends at their midnight. */
export interface LeadShift {
  clock_source: LeadSettings['clock_source']
  on_shift: boolean
  until: string | null
}

export interface LeadListParams {
  scope?: 'mine'
  status?: 'open' | 'closed' | 'all' | LeadStatus
  owner?: number | 'none'
  q?: string
  page?: number
  limit?: number
}

export interface NextContact {
  next_contact_at: string | null
  next_contact_has_time: boolean
}

export interface CreateLeadPayload extends NextContact {
  source: 'phone' | 'walk_in'
  first_name: string
  last_name: string
  company?: string
  email?: string
  phone?: string
  street?: string
  town?: string
  state?: string
  zip?: string
  note: string
  contact_kind?: ContactKind
  arcust_autoid?: string
  customer_id?: string
  value?: string
}

export interface LogContactPayload extends NextContact {
  kind: ContactKind
  note: string
  outcome: ContactOutcome
  lost_reason?: string
}

export type UpdateLeadPayload = Partial<
  Pick<
    LeadDetail,
    | 'first_name'
    | 'last_name'
    | 'company'
    | 'email'
    | 'phone'
    | 'street'
    | 'town'
    | 'state'
    | 'zip'
    | 'standing_note'
  >
> & {
  status?: LeadStage
  /** Dollars; '' clears it. */
  value?: string
}

/** A 409 on create/reopen/edit: the person already has an open lead. `id`
 * only when the caller may open it. */
export interface DuplicateLeadResponse {
  detail: string
  lead: { owner: string | null; id?: number; display_name?: string }
}
