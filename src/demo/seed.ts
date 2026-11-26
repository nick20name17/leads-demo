import type { LeadEvent, LeadSettings, LeadSource, LeadStatus } from '@/api/lead/schema'
import type { Customer } from '@/api/customer/schema'

/**
 * Made-up data for the demo: no real company, person or address. Times are
 * built relative to "now" when the demo first loads, so Today always has
 * something new, overdue and due.
 */

export interface DemoLead {
  id: number
  first_name: string
  last_name: string
  company: string
  email: string
  phone: string
  street: string
  town: string
  state: string
  zip: string
  source: LeadSource
  building_of_interest: Record<string, unknown> | null
  owner_id: number | null
  status: LeadStatus
  next_contact_at: string | null
  next_contact_has_time: boolean
  last_contact_at: string | null
  created_at: string
  closed_at: string | null
  lost_reason: string
  message: string
  standing_note: string
  arcust_autoid: string
  customer_id: string
  customer_salesman?: string
  /** Dollars as a decimal string, or null. */
  value?: string | null
  pooled?: boolean
  /** Two EBMS customers matched (Q21): the rep picks one, or none. */
  customer_choices?: { autoid: string; id: string; name: string; salesman: string }[]
  proposals: { arqt_autoid: string; quote: string; quoted_on: string | null }[]
  events: LeadEvent[]
}

export const REPS = [
  { id: 1, first_name: 'Alex', last_name: 'Morgan', role: 'manager', salesmen: ['ALEX'] },
  { id: 2, first_name: 'Sam', last_name: 'Carter', role: 'sale', salesmen: ['SAM'] },
  { id: 3, first_name: 'Maya', last_name: 'Lopez', role: 'sale', salesmen: ['MAYA'] },
  { id: 4, first_name: 'Owen', last_name: 'Brooks', role: 'sale', salesmen: ['OWEN'] }
] as const

export const repName = (id: number | null) => {
  const r = REPS.find(x => x.id === id)
  return r ? `${r.first_name} ${r.last_name}` : ''
}

const DAY = 86_400_000

/** `days` from today at `hour`:`min` local time. */
const at = (days: number, hour = 10, min = 0) => {
  const d = new Date()
  d.setHours(hour, min, 0, 0)
  return new Date(d.getTime() + days * DAY).toISOString()
}
/** A day picked without a time is stored at local midnight. */
const day = (days: number) => at(days, 0, 0)

let eventId = 1
const ev = (
  kind: LeadEvent['kind'],
  when: string,
  data: Record<string, unknown> = {},
  actor: number | null = null,
  note = ''
): LeadEvent => ({
  id: eventId++,
  kind,
  at: when,
  actor: actor ? { id: actor, name: repName(actor) } : null,
  note,
  data
})
const person = (id: number | null) => (id ? { id, name: repName(id) } : null)

type Seed = Partial<DemoLead> &
  Pick<DemoLead, 'first_name' | 'last_name' | 'source' | 'owner_id' | 'status'> & {
    arrived: string
    why?: 'rotation' | 'named' | 'typed_by' | 'salesman'
    named?: string
    contacts?: { at: string; kind: string; note: string; next?: string; hasTime?: boolean }[]
  }

const base = (id: number, s: Seed): DemoLead => {
  const events: LeadEvent[] = [ev('arrived', s.arrived, { source: s.source })]
  events.push(
    ev(
      'assigned',
      s.arrived,
      s.owner_id
        ? {
            to: person(s.owner_id),
            why: s.why ?? 'rotation',
            ...(s.named ? { named: s.named } : {})
          }
        : { to: null, why: 'unassigned' }
    )
  )
  let status: LeadStatus = s.proposals?.length ? 'quoted' : 'new'
  for (const c of s.contacts ?? []) {
    events.push(
      ev(
        'contact_logged',
        c.at,
        {
          contact: c.kind,
          outcome: 'working',
          next_contact_at: c.next ?? null,
          next_contact_has_time: !!c.hasTime
        },
        s.owner_id,
        c.note
      )
    )
    if (status === 'new') {
      events.push(ev('status_changed', c.at, { from: 'new', to: 'working' }, s.owner_id))
      status = 'working'
    }
  }
  const last = s.contacts?.at(-1)
  return {
    id,
    company: '',
    email: '',
    phone: '',
    street: '',
    town: '',
    state: '',
    zip: '',
    building_of_interest: null,
    next_contact_at: last?.next ?? null,
    next_contact_has_time: !!last?.hasTime,
    last_contact_at: last?.at ?? null,
    created_at: s.arrived,
    closed_at: null,
    lost_reason: '',
    message: '',
    standing_note: '',
    arcust_autoid: '',
    customer_id: '',
    proposals: [],
    ...s,
    events: events.sort((a, b) => b.at.localeCompare(a.at))
  }
}

export const seedLeads = (): DemoLead[] => {
  eventId = 1
  const seeds: Seed[] = [
    {
      first_name: 'Jordan',
      last_name: 'Ellis',
      email: 'jordan.ellis@example.com',
      phone: '(555) 201-4410',
      town: 'Maple Falls',
      state: 'NY',
      source: 'website_quote',
      owner_id: 1,
      why: 'named',
      named: 'Alex',
      status: 'new',
      arrived: at(0, 8, 42),
      message: 'Looking for a 12x16 with a loft. Can you deliver before winter?',
      building_of_interest: { product_id: 'Garden Shed 12x16', color: 'Barn Red', unit: 'Loft' }
    },
    {
      first_name: 'Priya',
      last_name: 'Nair',
      email: 'priya.nair@example.com',
      phone: '(555) 388-1207',
      town: 'Cedar Hill',
      state: 'VT',
      source: 'shedpro',
      owner_id: 1,
      status: 'new',
      arrived: at(-1, 16, 5),
      message: 'Designed a 10x14 cabin in the 3D builder.',
      building_of_interest: { product_id: 'Cabin 10x14', size_style: 'Lofted barn' }
    },
    {
      first_name: 'Marcus',
      last_name: 'Webb',
      phone: '(555) 640-9932',
      email: 'mwebb@example.com',
      town: 'Riverton',
      state: 'NY',
      source: 'phone',
      owner_id: 1,
      why: 'typed_by',
      status: 'working',
      arrived: at(-9, 11),
      contacts: [
        {
          at: at(-9, 11, 10),
          kind: 'call',
          note: 'Wants a quote for a 2-car garage.',
          next: day(-5)
        },
        { at: at(-5, 14), kind: 'voicemail', note: 'Left a message.', next: day(-2) }
      ]
    },
    {
      first_name: 'Elena',
      last_name: 'Fischer',
      email: 'elena.f@example.com',
      phone: '(555) 712-0045',
      town: 'Lakeview',
      state: 'PA',
      source: 'website_contact',
      owner_id: 1,
      status: 'working',
      arrived: at(-4, 9),
      message: 'How far do you deliver?',
      building_of_interest: { subject: 'Delivery', location: 'Lakeview' },
      contacts: [
        {
          at: at(-4, 9, 30),
          kind: 'email',
          note: 'Sent the delivery map. Calling back today.',
          next: at(0, 14, 30),
          hasTime: true
        }
      ]
    },
    {
      first_name: 'Tom',
      last_name: 'Reyes',
      company: 'Reyes Landscaping',
      email: 'office@reyes-landscaping.example',
      phone: '(555) 914-3388',
      town: 'Brookfield',
      state: 'CT',
      source: 'backfill',
      owner_id: 1,
      why: 'salesman',
      status: 'quoted',
      arrived: at(-20, 9),
      proposals: [{ arqt_autoid: 'DEMO0001', quote: '10482', quoted_on: day(-20).slice(0, 10) }],
      customer_id: 'REYES01',
      arcust_autoid: 'DEMOCUST01',
      standing_note: 'Only reachable after 4 pm.'
    },
    {
      first_name: 'Grace',
      last_name: 'Kim',
      email: 'grace.kim@example.com',
      phone: '(555) 233-7781',
      town: 'Fairport',
      state: 'NY',
      source: 'website_unit_quote',
      owner_id: 1,
      status: 'working',
      arrived: at(-6, 13),
      building_of_interest: { product_id: 'Lofted Barn 10x16', serial_number: 'DEMO-2231' },
      contacts: [
        { at: at(-6, 13, 20), kind: 'text', note: 'Asked about the in-stock unit.', next: day(1) }
      ]
    },
    {
      first_name: 'Daniel',
      last_name: 'Osei',
      email: 'd.osei@example.com',
      phone: '(555) 455-0193',
      town: 'Hamlin',
      state: 'NY',
      source: 'website_rto',
      owner_id: 2,
      why: 'named',
      named: 'Sam',
      status: 'new',
      arrived: at(0, 7, 15),
      building_of_interest: { building_type: 'Garage', size_style: '14x24 A-frame' }
    },
    {
      first_name: 'Hannah',
      last_name: 'Price',
      email: 'hprice@example.com',
      phone: '(555) 600-2741',
      town: 'Westbury',
      state: 'VT',
      source: 'walk_in',
      owner_id: 2,
      why: 'typed_by',
      status: 'working',
      arrived: at(-3, 15),
      contacts: [
        {
          at: at(-3, 15, 5),
          kind: 'visit',
          note: 'Walked the lot, liked the 12x20.',
          next: day(0)
        }
      ]
    },
    {
      first_name: 'Luis',
      last_name: 'Ortega',
      email: 'luis.ortega@example.com',
      phone: '(555) 818-6620',
      town: 'Millbrook',
      state: 'NY',
      source: 'shedpro',
      owner_id: 3,
      status: 'working',
      arrived: at(-12, 10),
      contacts: [
        {
          at: at(-12, 10, 40),
          kind: 'call',
          note: 'Comparing with another dealer.',
          next: day(-4)
        }
      ]
    },
    {
      first_name: 'Nora',
      last_name: 'Quinn',
      email: 'nora.q@example.com',
      phone: '(555) 377-9012',
      town: 'Ashford',
      state: 'CT',
      source: 'website_quote',
      owner_id: 3,
      status: 'new',
      arrived: at(-1, 19, 50),
      building_of_interest: { product_id: 'Greenhouse 8x12' }
    },
    {
      first_name: 'Ben',
      last_name: 'Turner',
      phone: '(555) 145-6620',
      town: 'Oakdale',
      state: 'PA',
      source: 'backfill',
      owner_id: 4,
      why: 'salesman',
      status: 'quoted',
      arrived: at(-30, 9),
      proposals: [{ arqt_autoid: 'DEMO0002', quote: '10377', quoted_on: day(-30).slice(0, 10) }]
    },
    {
      first_name: 'Chloe',
      last_name: 'Martin',
      email: 'chloe.martin@example.com',
      phone: '(555) 990-1123',
      town: 'Granville',
      state: 'NY',
      source: 'website_contact',
      owner_id: null,
      status: 'new',
      arrived: at(-2, 12),
      message: 'Do you build custom chicken coops?',
      building_of_interest: { subject: 'Custom build' }
    }
  ]
  const leads = seeds.map((s, i) => base(i + 1, s))

  // The pipeline (#2043): a stage and a $ value on some open leads.
  const pipeline: Record<number, [DemoLead['status'] | null, string]> = {
    3: [null, '4800'],
    4: ['deciding', '6080'],
    5: [null, '9250'],
    6: ['waiting', '3200'],
    8: ['quoted', '5400'],
    9: ['deciding', '12400'],
    11: [null, '7300']
  }
  for (const l of leads) {
    const [stage, value] = pipeline[l.id] ?? [null, '']
    if (value) l.value = value
    if (stage && stage !== l.status) {
      l.events.unshift(ev('status_changed', at(-1, 15), { from: l.status, to: stage }, l.owner_id))
      l.status = stage
    }
  }

  // Q21: two EBMS customers have Jordan's phone, so the rep picks one.
  const jordan = leads[0]!
  jordan.customer_choices = [
    { autoid: 'DEMOCUST11', id: 'ELLIS01', name: 'Jordan Ellis', salesman: 'ALEX' },
    { autoid: 'DEMOCUST12', id: 'ELLIS02', name: 'Jordan & Kim Ellis', salesman: 'MAYA' }
  ]
  jordan.events.unshift(
    ev('customer_not_created', at(0, 8, 43), {
      reason: 'ambiguous',
      customers: jordan.customer_choices
    })
  )

  // Two closed leads, so the closed filters and "previous leads" have data.
  const won = base(seeds.length + 1, {
    first_name: 'Ivy',
    last_name: 'Bennett',
    email: 'ivy.b@example.com',
    phone: '(555) 302-5566',
    town: 'Lakeview',
    state: 'PA',
    source: 'website_quote',
    owner_id: 1,
    status: 'working',
    arrived: at(-25, 10),
    contacts: [{ at: at(-25, 10, 30), kind: 'call', note: 'Ready to order.', next: day(-20) }]
  })
  won.status = 'won'
  won.value = '8900'
  won.closed_at = at(-18, 15)
  won.next_contact_at = null
  won.events.unshift(ev('status_changed', won.closed_at, { from: 'working', to: 'won' }, 1))

  const lost = base(seeds.length + 2, {
    first_name: 'Ryan',
    last_name: 'Cole',
    email: 'ryan.cole@example.com',
    phone: '(555) 704-8810',
    town: 'Brookfield',
    state: 'CT',
    source: 'phone',
    owner_id: 2,
    status: 'working',
    arrived: at(-40, 9),
    contacts: [{ at: at(-40, 9, 15), kind: 'call', note: 'Price check.', next: day(-33) }]
  })
  lost.status = 'lost'
  lost.lost_reason = '2. No reply'
  lost.closed_at = at(-30, 11)
  lost.next_contact_at = null
  lost.events.unshift(
    ev('status_changed', lost.closed_at, { from: 'working', to: 'lost' }, 2),
    ev(
      'contact_logged',
      lost.closed_at,
      { contact: 'call', outcome: 'lost', lost_reason: '2. No reply' },
      2,
      'Three tries, no answer.'
    )
  )
  return [...leads, won, lost]
}

export const seedSettings = (): Omit<LeadSettings, 'users'> & {
  rotation: number[]
  aliases: Record<number, string[]>
} => ({
  assignment_mode: 'rotation',
  lost_reasons: [
    '1. Changed mind',
    '2. No reply',
    '3. Chose another option',
    "4. Can't afford it",
    '5. Bought elsewhere',
    '6. Just looking'
  ],
  ebms_write_back: false,
  ebms_customers: false,
  clock_source: '',
  customer_rep_away: 'keep',
  rotation: [1, 2, 3, 4],
  aliases: { 1: ['Alex'], 2: ['Sam'], 3: ['Maya'], 4: ['Owen'] },
  inbound: {
    address: 'leads-7f3k2q@in.example.com',
    senders: ['requests@shedbuilder.example'],
    recent: [
      {
        id: 1,
        received_at: at(-1, 16, 5),
        parse_status: 'ok',
        lead_id: 2,
        from: 'requests@shedbuilder.example',
        subject: 'New Request #1042',
        request_number: 1042,
        issues: [],
        rejected: '',
        missing_requests: []
      },
      {
        id: 2,
        received_at: at(-3, 8, 12),
        parse_status: 'rejected',
        lead_id: null,
        from: 'newsletter@example.com',
        subject: 'Our autumn deals',
        request_number: null,
        issues: [],
        rejected: 'Not from an accepted sender.',
        missing_requests: []
      }
    ]
  }
})

export const CUSTOMERS: Customer[] = [
  {
    id: 'REYES01',
    autoid: 'DEMOCUST01',
    l_name: 'Reyes Landscaping',
    contact_1: '(555) 914-3388',
    contact_3: 'office@reyes-landscaping.example',
    address1: '14 Mill Rd',
    salesman: 'SAM',
    city: 'Brookfield',
    state: 'CT',
    zip: '06804'
  },
  {
    id: 'HARPER01',
    autoid: 'DEMOCUST02',
    f_name: 'Lena',
    l_name: 'Harper',
    contact_1: '(555) 220-7719',
    contact_3: 'lena.harper@example.com',
    address1: '7 Orchard Ln',
    salesman: 'MAYA',
    city: 'Fairport',
    state: 'NY',
    zip: '14450'
  },
  {
    id: 'WALSH01',
    autoid: 'DEMOCUST03',
    f_name: 'Peter',
    l_name: 'Walsh',
    contact_1: '(555) 516-4402',
    address1: '221 County Rte 9',
    salesman: 'OWEN',
    city: 'Ashford',
    state: 'CT',
    zip: '06278'
  }
]
