import { AxiosError, AxiosHeaders, type InternalAxiosRequestConfig } from 'axios'
import type { UserRole } from '@/constants/user'

import type { Customer } from '@/api/customer/schema'
import type {
  CreateLeadPayload,
  LeadDetail,
  LeadDirectoryRow,
  LeadEvent,
  LeadList,
  LeadListParams,
  LeadPerson,
  LeadRow,
  LeadSettings,
  LeadShift,
  LeadStage,
  LeadStatus,
  LeadTeamRow,
  LeadToday,
  LogContactPayload,
  UpdateLeadPayload
} from '@/api/lead/schema'
import { CUSTOMERS, REPS, type DemoLead, repName, seedLeads, seedSettings } from './seed'

/**
 * The demo's backend: everything lives in the browser (localStorage), and no
 * request leaves it. The rules follow the real API: a rep sees only their own
 * leads; Today is new, overdue, no next date, then due today.
 */

const STORAGE = 'leads-demo:v3'
const USER_STORAGE = 'leads-demo:user'
const OPEN: LeadStatus[] = ['new', 'working', 'quoted', 'deciding', 'waiting']
const STAGES: LeadStage[] = ['working', 'quoted', 'deciding', 'waiting']

const SOURCE_LABELS: Record<DemoLead['source'], string> = {
  website_quote: 'Website quote',
  website_unit_quote: 'Website quote (in-stock unit)',
  website_contact: 'Website contact form',
  website_rto: 'Website rent-to-own',
  shedpro: 'ShedPro',
  phone: 'Phone',
  walk_in: 'Walk-in',
  backfill: 'Open EBMS quote'
}

type Settings = ReturnType<typeof seedSettings> & {
  workers?: Record<number, string>
  /** user id → end of their shift (clock_source 'app'). */
  shifts?: Record<number, string>
}
interface State {
  leads: DemoLead[]
  settings: Settings
  nextId: number
}

const fresh = (): State => {
  const leads = seedLeads()
  return { leads, settings: seedSettings(), nextId: leads.length + 1 }
}

const load = (): State => {
  try {
    const raw = localStorage.getItem(STORAGE)
    if (raw) return JSON.parse(raw) as State
  } catch {
    // A broken copy is replaced below.
  }
  return fresh()
}

let state = load()
const save = () => localStorage.setItem(STORAGE, JSON.stringify(state))

/** Back to the demo data as it was first shown. */
export const resetDemo = () => {
  state = fresh()
  save()
}

// --- The signed-in user -----------------------------------------------------

export interface DemoUser {
  id: number
  first_name: string
  last_name: string
  role: UserRole
  leads_enabled: boolean
  leads_admin: boolean
}

export const DEMO_USERS: DemoUser[] = [
  { ...REPS[0], leads_enabled: true, leads_admin: true },
  { ...REPS[1], leads_enabled: true, leads_admin: false }
]

const listeners = new Set<() => void>()
export const currentUserId = () => Number(localStorage.getItem(USER_STORAGE)) || DEMO_USERS[0]!.id
export const setCurrentUser = (id: number) => {
  localStorage.setItem(USER_STORAGE, String(id))
  listeners.forEach(l => l())
}
export const onUserChange = (l: () => void) => {
  listeners.add(l)
  return () => listeners.delete(l)
}
const me = () => DEMO_USERS.find(u => u.id === currentUserId()) ?? DEMO_USERS[0]!

// --- Helpers ----------------------------------------------------------------

/** Answers a little later, like a server would, so loading states show. */
const reply = <T>(value: T, ms = 180): Promise<T> =>
  new Promise(resolve => setTimeout(() => resolve(structuredClone(value)), ms))

/** An error shaped like the real API's, so the pages handle it the same way. */
const refuse = (status: number, data: object): Promise<never> => {
  const config = { headers: new AxiosHeaders() } as InternalAxiosRequestConfig
  return new Promise((_, reject) =>
    setTimeout(
      () =>
        reject(
          new AxiosError('Request failed', String(status), config, null, {
            status,
            statusText: '',
            headers: {},
            config,
            data
          })
        ),
      150
    )
  )
}

const person = (id: number | null): LeadPerson | null => (id ? { id, name: repName(id) } : null)

const displayName = (l: DemoLead) =>
  `${l.first_name} ${l.last_name}`.trim() || l.company || l.email || l.phone || 'No name'

const dayWindow = () => {
  const start = new Date()
  start.setHours(0, 0, 0, 0)
  const end = new Date(start)
  end.setDate(end.getDate() + 1)
  return [start.getTime(), end.getTime()] as const
}

const t = (iso: string | null) => (iso ? new Date(iso).getTime() : null)

const bucket = (l: DemoLead): LeadRow['bucket'] => {
  const [start, end] = dayWindow()
  if (!OPEN.includes(l.status)) return 'closed'
  if (l.status === 'new' && !l.last_contact_at) return 'new'
  const next = t(l.next_contact_at)
  if (next === null) return 'no_next'
  if (next < start) return 'overdue'
  if (next < end) return 'today'
  return 'later'
}

const row = (l: DemoLead): LeadRow => ({
  id: l.id,
  display_name: displayName(l),
  first_name: l.first_name,
  last_name: l.last_name,
  company: l.company,
  email: l.email,
  phone: l.phone,
  town: l.town,
  state: l.state,
  source: l.source,
  source_label: SOURCE_LABELS[l.source],
  building_of_interest: l.building_of_interest,
  owner: person(l.owner_id),
  status: l.status,
  next_contact_at: l.next_contact_at,
  next_contact_has_time: l.next_contact_has_time,
  last_contact_at: l.last_contact_at,
  created_at: l.created_at,
  closed_at: l.closed_at,
  lost_reason: l.lost_reason,
  value: l.value ?? null,
  pooled: l.pooled ?? false,
  bucket: bucket(l)
})

const samePerson = (a: DemoLead, b: Pick<DemoLead, 'email' | 'phone'>) => {
  const digits = (p: string) => p.replace(/\D/g, '')
  return (
    (!!b.email && a.email.toLowerCase() === b.email.toLowerCase()) ||
    (digits(b.phone).length >= 7 && digits(a.phone) === digits(b.phone))
  )
}

const detail = (l: DemoLead): LeadDetail => ({
  ...row(l),
  street: l.street,
  zip: l.zip,
  message: l.message,
  standing_note: l.standing_note,
  arcust_autoid: l.arcust_autoid,
  customer_id: l.customer_id,
  customer_salesman: l.customer_salesman ?? '',
  customer_choices: l.arcust_autoid ? [] : (l.customer_choices ?? []),
  events: [...l.events].sort((a, b) => b.at.localeCompare(a.at) || b.id - a.id),
  proposals: l.proposals,
  submissions: [],
  previous_leads: state.leads
    .filter(o => o.id !== l.id && !OPEN.includes(o.status) && samePerson(o, l))
    .map(o => ({
      id: o.id,
      status: o.status,
      created_at: o.created_at,
      closed_at: o.closed_at,
      owner: person(o.owner_id)
    })),
  lost_reasons: state.settings.lost_reasons
})

/** A rep sees only their own leads; a manager sees all of them. */
const visible = () => {
  const user = me()
  return user.leads_admin ? state.leads : state.leads.filter(l => l.owner_id === user.id)
}

const find = (id: number) => visible().find(l => l.id === id)
const notFound = () => refuse(404, { detail: 'Not found.' })
const adminOnly = () => refuse(403, { detail: 'Only a sales manager or admin can do that.' })

let eventSeq = 10_000
const addEvent = (
  l: DemoLead,
  kind: LeadEvent['kind'],
  data: Record<string, unknown> = {},
  note = ''
) => {
  l.events.push({
    id: eventSeq++,
    kind,
    at: new Date().toISOString(),
    actor: person(me().id),
    note,
    data
  })
}

// --- The API ----------------------------------------------------------------

export const demoApi = {
  list: (filters: LeadListParams): Promise<LeadList> => {
    let leads = visible()
    if (filters.scope === 'mine') leads = leads.filter(l => l.owner_id === me().id)
    const status = filters.status ?? 'open'
    if (status === 'open') leads = leads.filter(l => OPEN.includes(l.status))
    else if (status === 'closed') leads = leads.filter(l => !OPEN.includes(l.status))
    else if (status !== 'all') leads = leads.filter(l => l.status === status)
    if (filters.owner === 'none') leads = leads.filter(l => l.owner_id === null)
    else if (typeof filters.owner === 'number')
      leads = leads.filter(l => l.owner_id === filters.owner)
    const q = (filters.q ?? '').trim().toLowerCase()
    if (q) {
      const digits = q.replace(/\D/g, '')
      leads = leads.filter(
        l =>
          [l.first_name, l.last_name, l.company, l.email, l.town].some(v =>
            v.toLowerCase().includes(q)
          ) ||
          (digits.length >= 3 && l.phone.replace(/\D/g, '').includes(digits))
      )
    }
    // Soonest next contact first; none last; then newest.
    leads = [...leads].sort(
      (a, b) =>
        (t(a.next_contact_at) ?? Infinity) - (t(b.next_contact_at) ?? Infinity) ||
        b.created_at.localeCompare(a.created_at) ||
        b.id - a.id
    )
    const limit = filters.limit ?? 50
    const page = filters.page ?? 1
    return reply({
      count: leads.length,
      results: leads.slice((page - 1) * limit, page * limit).map(row)
    })
  },

  today: (): Promise<LeadToday> => {
    const [start, end] = dayWindow()
    const order = { new: 0, overdue: 1, no_next: 2, today: 3 } as Record<string, number>
    const mine = state.leads.filter(l => l.owner_id === me().id)
    const open = mine.filter(l => OPEN.includes(l.status))
    const remaining = open
      .filter(l => bucket(l)! in order)
      .sort(
        (a, b) =>
          order[bucket(a)!]! - order[bucket(b)!]! ||
          (t(a.next_contact_at) ?? t(a.created_at)!) - (t(b.next_contact_at) ?? t(b.created_at)!)
      )
    const tomorrow = open
      .filter(l => {
        const next = t(l.next_contact_at)
        return bucket(l) === 'later' && next !== null && next < end + 86_400_000
      })
      .sort((a, b) => t(a.next_contact_at)! - t(b.next_contact_at)!)
    const ids = new Set(remaining.map(l => l.id))
    const done = mine
      .filter(l => !ids.has(l.id) && (t(l.last_contact_at) ?? 0) >= start)
      .sort((a, b) => b.last_contact_at!.localeCompare(a.last_contact_at!))
    return reply({
      date: new Date(start).toISOString().slice(0, 10),
      remaining: remaining.map(row),
      done: done.map(row),
      tomorrow: tomorrow.map(row)
    })
  },

  team: (): Promise<LeadTeamRow[]> => {
    if (!me().leads_admin) return adminOnly()
    const [start, end] = dayWindow()
    const owners = [
      ...new Set(state.leads.filter(l => OPEN.includes(l.status)).map(l => l.owner_id))
    ]
    const team = owners.map(owner => {
      const open = state.leads.filter(l => l.owner_id === owner && OPEN.includes(l.status))
      const contacted = open.filter(l => !(l.status === 'new' && !l.last_contact_at))
      return {
        owner: person(owner),
        open: open.length,
        new: open.length - contacted.length,
        overdue: contacted.filter(l => (t(l.next_contact_at) ?? Infinity) < start).length,
        due_today: contacted.filter(l => {
          const n = t(l.next_contact_at)
          return n !== null && n >= start && n < end
        }).length,
        no_next: contacted.filter(l => !l.next_contact_at).length,
        done_today: state.leads.filter(
          l => l.owner_id === owner && (t(l.last_contact_at) ?? 0) >= start
        ).length,
        pooled: open.filter(l => l.pooled).length,
        stages: stagesOf(owner)
      }
    })
    team.sort(
      (a, b) =>
        Number(a.owner === null) - Number(b.owner === null) ||
        (a.owner?.name ?? '').localeCompare(b.owner?.name ?? '')
    )
    return reply(team)
  },

  get: (id: number): Promise<LeadDetail> => {
    const l = find(id)
    return l ? reply(detail(l)) : notFound()
  },

  create: (p: CreateLeadPayload): Promise<LeadDetail> => {
    const dup = state.leads.find(
      l => OPEN.includes(l.status) && samePerson(l, { email: p.email ?? '', phone: p.phone ?? '' })
    )
    if (dup) {
      const mayOpen = me().leads_admin || dup.owner_id === me().id
      return refuse(409, {
        detail: 'This person already has an open lead.',
        lead: {
          owner: repName(dup.owner_id) || null,
          ...(mayOpen ? { id: dup.id, display_name: displayName(dup) } : {})
        }
      })
    }
    const now = new Date().toISOString()
    const l: DemoLead = {
      id: state.nextId++,
      first_name: p.first_name,
      last_name: p.last_name,
      company: p.company ?? '',
      email: p.email ?? '',
      phone: p.phone ?? '',
      street: p.street ?? '',
      town: p.town ?? '',
      state: p.state ?? '',
      zip: p.zip ?? '',
      source: p.source,
      building_of_interest: null,
      owner_id: me().id,
      status: 'new',
      next_contact_at: null,
      next_contact_has_time: false,
      last_contact_at: null,
      created_at: now,
      closed_at: null,
      lost_reason: '',
      message: p.contact_kind ? '' : p.note,
      standing_note: '',
      arcust_autoid: p.arcust_autoid ?? '',
      customer_id: p.customer_id ?? '',
      customer_salesman: CUSTOMERS.find(c => c.autoid === p.arcust_autoid)?.salesman ?? '',
      value: null,
      proposals: [],
      events: []
    }
    addEvent(l, 'arrived', { source: p.source })
    addEvent(l, 'assigned', { to: person(me().id), why: 'typed_by' })
    if (p.contact_kind) {
      l.status = 'working'
      l.last_contact_at = now
      l.next_contact_at = p.next_contact_at
      l.next_contact_has_time = p.next_contact_has_time
      addEvent(
        l,
        'contact_logged',
        {
          contact: p.contact_kind,
          outcome: 'working',
          next_contact_at: p.next_contact_at,
          next_contact_has_time: p.next_contact_has_time
        },
        p.note
      )
    }
    state.leads.push(l)
    save()
    return reply(detail(l))
  },

  update: (id: number, p: UpdateLeadPayload): Promise<LeadDetail> => {
    const l = find(id)
    if (!l) return notFound()
    const { standing_note, status, value, ...rest } = p
    if (status !== undefined && status !== l.status) {
      if (!STAGES.includes(status)) return refuse(400, { detail: 'Pick one of the stages.' })
      if (!OPEN.includes(l.status))
        return refuse(400, { detail: 'This lead is closed. Reopen it first.' })
      addEvent(l, 'status_changed', { from: l.status, to: status })
      l.status = status
    }
    if (value !== undefined) {
      const clean = value.replace(/[$,\s]/g, '')
      if (clean && !/^\d+(\.\d{1,2})?$/.test(clean))
        return refuse(400, { detail: "The value isn't a sum of money." })
      l.value = clean ? Number(clean).toFixed(2) : null
    }
    if (standing_note !== undefined && standing_note !== l.standing_note) {
      l.standing_note = standing_note
      addEvent(l, 'standing_note_changed')
    }
    const changed = Object.entries(rest).filter(
      ([k, v]) => v !== undefined && l[k as keyof DemoLead] !== v
    )
    if (changed.length) {
      Object.assign(l, Object.fromEntries(changed))
      addEvent(l, 'details_changed', { fields: changed.map(([k]) => k) })
    }
    save()
    return reply(detail(l))
  },

  logContact: (id: number, p: LogContactPayload): Promise<LeadDetail> => {
    const l = find(id)
    if (!l) return notFound()
    if (!OPEN.includes(l.status))
      return refuse(400, { detail: 'This lead is closed. Reopen it first.' })
    const reasons = state.settings.lost_reasons
    if (p.outcome === 'lost' && !p.lost_reason)
      return refuse(400, { detail: 'Pick why it was lost.' })
    if (p.outcome === 'lost' && reasons.length && !reasons.includes(p.lost_reason!))
      return refuse(400, { detail: 'Pick one of the company’s lost reasons.' })
    if (p.outcome === 'working' && !p.next_contact_at && !p.note.trim())
      return refuse(400, { detail: 'Set the next date, or say why there is none.' })

    const now = new Date().toISOString()
    const old = l.status
    const entry: Record<string, unknown> = { contact: p.kind, outcome: p.outcome }
    if (p.outcome === 'working') {
      l.next_contact_at = p.next_contact_at
      l.next_contact_has_time = p.next_contact_has_time
      entry['next_contact_at'] = p.next_contact_at
      entry['next_contact_has_time'] = p.next_contact_has_time
      if (l.status === 'new') l.status = 'working'
    } else {
      l.status = p.outcome
      l.closed_at = now
      l.next_contact_at = null
      l.next_contact_has_time = false
      if (p.outcome === 'lost') {
        l.lost_reason = p.lost_reason!
        entry['lost_reason'] = l.lost_reason
      }
    }
    l.last_contact_at = now
    addEvent(l, 'contact_logged', entry, p.note)
    if (l.status !== old) addEvent(l, 'status_changed', { from: old, to: l.status })
    save()
    return reply(detail(l))
  },

  pickCustomer: (
    id: number,
    choice: { arcust_autoid: string } | { none: true }
  ): Promise<LeadDetail> => {
    const l = find(id)
    if (!l) return notFound()
    const found = l.arcust_autoid ? [] : (l.customer_choices ?? [])
    if (!found.length) return refuse(400, { detail: "There's no customer to pick for this lead." })
    if ('none' in choice) {
      addEvent(l, 'customer_not_created', { reason: 'none_of_them' })
      l.customer_choices = []
    } else {
      const c = found.find(x => x.autoid === choice.arcust_autoid)
      if (!c) return refuse(400, { detail: 'Pick one of the customers listed.' })
      l.arcust_autoid = c.autoid
      l.customer_id = c.id
      l.customer_salesman = c.salesman
      l.customer_choices = []
      addEvent(l, 'customer_linked', { how: 'picked', customer_id: c.id, name: c.name })
    }
    save()
    return reply(detail(l))
  },

  shift: (): Promise<LeadShift> => reply(shiftOf(me().id)),

  setShift: (on: boolean): Promise<LeadShift> => {
    if (state.settings.clock_source !== 'app')
      return refuse(400, { detail: "This project doesn't take shifts in ebms.app." })
    state.settings.shifts ??= {}
    if (on) {
      const midnight = new Date()
      midnight.setHours(24, 0, 0, 0)
      state.settings.shifts[me().id] = midnight.toISOString()
    } else delete state.settings.shifts[me().id]
    save()
    return reply(shiftOf(me().id))
  },

  reopen: (id: number): Promise<LeadDetail> => {
    const l = find(id)
    if (!l) return notFound()
    const other = state.leads.find(
      o => o.id !== l.id && OPEN.includes(o.status) && samePerson(o, l)
    )
    if (other) {
      return refuse(409, {
        detail: 'This person already has an open lead.',
        lead: {
          owner: repName(other.owner_id) || null,
          id: other.id,
          display_name: displayName(other)
        }
      })
    }
    const old = l.status
    l.status = l.proposals.length ? 'quoted' : 'working'
    l.closed_at = null
    l.lost_reason = ''
    addEvent(l, 'status_changed', { from: old, to: l.status })
    save()
    return reply(detail(l))
  },

  reassign: (ids: number[], ownerId: number | null): Promise<{ moved: number }> => {
    if (!me().leads_admin) return adminOnly()
    let moved = 0
    for (const l of state.leads.filter(x => ids.includes(x.id))) {
      if (l.owner_id === ownerId) continue
      addEvent(l, 'reassigned', { from: person(l.owner_id), to: person(ownerId) })
      l.owner_id = ownerId
      moved++
    }
    save()
    return reply({ moved })
  },

  directory: (search: string): Promise<LeadDirectoryRow[]> => {
    const q = search.trim().toLowerCase()
    if (q.length < 2) return reply([])
    const digits = q.replace(/\D/g, '')
    const mine = new Set(visible().map(l => l.id))
    const hit = (values: string[], phone: string) =>
      values.some(v => v.toLowerCase().includes(q)) ||
      (digits.length >= 7 && phone.replace(/\D/g, '').endsWith(digits))
    const address = (...parts: (string | undefined)[]) => {
      const [street, town, st, zip] = parts
      const place = [st, zip].filter(Boolean).join(' ')
      return [street, town, place].filter(Boolean).join(', ')
    }
    const seen = new Set<string>()
    const leads = state.leads
      .filter(l => hit([l.first_name, l.last_name, l.company, l.email, l.customer_id], l.phone))
      .sort(
        (a, b) => Number(!OPEN.includes(a.status)) - Number(!OPEN.includes(b.status)) || b.id - a.id
      )
      .filter(l => {
        const key = l.arcust_autoid || `${displayName(l)}|${l.town}`.toLowerCase()
        if (seen.has(key)) return false
        seen.add(key)
        return true
      })
      .map(l => ({
        key: `lead-${l.id}`,
        name: displayName(l),
        address: address(l.street, l.town, l.state, l.zip),
        rep: repName(l.owner_id),
        open: OPEN.includes(l.status),
        lead_id: mine.has(l.id) ? l.id : null
      }))
    const customers = CUSTOMERS.filter(
      c =>
        !seen.has(c.autoid) &&
        hit([c.id, c.l_name, c.f_name ?? '', c.contact_3 ?? ''], c.contact_1 ?? '')
    ).map(c => ({
      key: `customer-${c.autoid}`,
      name: `${c.f_name ?? ''} ${c.l_name}`.trim(),
      address: address(c.address1, c.city, c.state, c.zip),
      rep:
        repName(
          REPS.find(r => (r.salesmen as readonly string[]).includes(c.salesman ?? ''))?.id ?? null
        ) ||
        (c.salesman ?? ''),
      open: false,
      lead_id: null
    }))
    return reply([...leads, ...customers].slice(0, 25))
  },

  owners: (): Promise<LeadPerson[]> => reply(REPS.map(r => person(r.id)!)),

  settings: (): Promise<LeadSettings> => {
    if (!me().leads_admin) return adminOnly()
    return reply(settingsPayload())
  },

  saveSettings: (p: {
    assignment_mode?: LeadSettings['assignment_mode']
    lost_reasons?: string[]
    ebms_write_back?: boolean
    ebms_customers?: boolean
    clock_source?: LeadSettings['clock_source']
    customer_rep_away?: LeadSettings['customer_rep_away']
    users?: { id: number; in_rotation?: boolean; aliases?: string[]; ebms_worker?: string }[]
    inbound_senders?: string[]
    rotate_inbound_address?: boolean
  }): Promise<LeadSettings> => {
    if (!me().leads_admin) return adminOnly()
    const s = state.settings
    if (p.lost_reasons?.some(r => r.length > 50))
      return refuse(400, { detail: 'A lost reason can be at most 50 characters (EBMS’s limit).' })
    if (p.assignment_mode) s.assignment_mode = p.assignment_mode
    if (p.lost_reasons) s.lost_reasons = p.lost_reasons
    if (p.clock_source !== undefined) s.clock_source = p.clock_source
    if (p.customer_rep_away) s.customer_rep_away = p.customer_rep_away
    if (p.ebms_write_back !== undefined) s.ebms_write_back = p.ebms_write_back
    if (p.ebms_customers !== undefined) s.ebms_customers = p.ebms_customers
    if (p.inbound_senders) s.inbound.senders = p.inbound_senders
    if (p.rotate_inbound_address)
      s.inbound.address = `leads-${Math.random().toString(36).slice(2, 8)}@in.example.com`
    if (p.users) {
      s.rotation = p.users.filter(u => u.in_rotation).map(u => u.id)
      s.workers ??= {}
      for (const u of p.users) {
        s.aliases[u.id] = u.aliases ?? []
        if (u.ebms_worker !== undefined) s.workers[u.id] = u.ebms_worker.trim().toUpperCase()
      }
    }
    save()
    return reply(settingsPayload())
  }
}

const shiftOf = (userId: number): LeadShift => {
  const until = state.settings.shifts?.[userId] ?? null
  const on = !!until && until > new Date().toISOString()
  return { clock_source: state.settings.clock_source ?? '', on_shift: on, until: on ? until : null }
}

const settingsPayload = (): LeadSettings => {
  const s = state.settings
  return {
    assignment_mode: s.assignment_mode,
    lost_reasons: s.lost_reasons,
    ebms_write_back: s.ebms_write_back,
    ebms_customers: s.ebms_customers ?? false,
    clock_source: s.clock_source ?? '',
    customer_rep_away: s.customer_rep_away ?? 'keep',
    inbound: s.inbound,
    users: REPS.map((r, i) => ({
      id: r.id,
      name: repName(r.id),
      role: r.role,
      in_rotation: s.rotation.includes(r.id),
      position: i,
      aliases: s.aliases[r.id] ?? [],
      salesmen: [...r.salesmen],
      ebms_worker: s.workers?.[r.id] ?? ''
    }))
  }
}

/** Count and $ per stage for one owner: open stages, and Sold in 30 days. */
const stagesOf = (owner: number | null): LeadTeamRow['stages'] => {
  const since = Date.now() - 30 * 86_400_000
  const out: NonNullable<LeadTeamRow['stages']> = {}
  for (const l of state.leads) {
    if (l.owner_id !== owner) continue
    const sold = l.status === 'won' && (t(l.closed_at) ?? 0) >= since
    if (!OPEN.includes(l.status) && !sold) continue
    const key = l.status as keyof typeof out
    const cur = out[key] ?? { count: 0, value: '0.00' }
    out[key] = {
      count: cur.count + 1,
      value: (Number(cur.value) + Number(l.value ?? 0)).toFixed(2)
    }
  }
  return out
}

export const searchCustomers = (search: string, limit: number) => {
  const q = search.toLowerCase()
  const results = CUSTOMERS.filter(c =>
    [c.id, c.l_name, c.f_name ?? ''].some(v => v.toLowerCase().includes(q))
  ).slice(0, limit)
  return reply<{ count: number; results: Customer[] }>({ count: results.length, results })
}
