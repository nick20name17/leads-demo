import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate } from '@tanstack/react-router'
import { isAxiosError } from 'axios'
import { Search, X } from 'lucide-react'
import { useDeferredValue, useRef, useState } from 'react'

import { getCustomersQuery } from '@/api/customer/query'
import type { Customer } from '@/api/customer/schema'
import { LEAD_QUERY_KEYS } from '@/api/lead/query'
import type { CreateLeadPayload, DuplicateLeadResponse } from '@/api/lead/schema'
import { leadService } from '@/api/lead/service'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { getErrorMessage } from '@/helpers/error'
import { cn } from '@/lib/utils'

import {
  EMPTY_NEXT,
  NextContactPicker,
  type NextValue,
  nextIsValid,
  toNextContact
} from './next-contact-picker'
import { FIELD_EXAMPLES } from './lead-format'

type Form = Omit<CreateLeadPayload, 'next_contact_at' | 'next_contact_has_time'>

/** The contact fields, each with a visible label (a placeholder vanishes on typing). */
const NAME_FIELDS: [
  'first_name' | 'last_name' | 'phone' | 'email' | 'town' | 'state',
  string,
  string,
  string
][] = [
  ['first_name', 'First name', 'given-name', 'text'],
  ['last_name', 'Last name', 'family-name', 'text'],
  ['phone', 'Phone', 'tel', 'tel'],
  ['email', 'Email', 'email', 'email'],
  ['town', 'Town', 'address-level2', 'text'],
  ['state', 'State', 'address-level1', 'text']
]

const EMPTY: Form = {
  source: 'phone',
  contact_kind: 'call',
  first_name: '',
  last_name: '',
  company: '',
  email: '',
  phone: '',
  street: '',
  town: '',
  state: '',
  zip: '',
  note: ''
}

/** Contact fields from an EBMS customer: CONTACT_1 is the phone, CONTACT_3
 * usually the email. */
const fromCustomer = (c: Customer): Partial<Form> => {
  const contacts = [c.contact_3, c.contact_1].filter(Boolean) as string[]
  const email = contacts.find(v => v.includes('@')) ?? ''
  const phone = contacts.find(v => !v.includes('@') && v.replace(/\D/g, '').length >= 7) ?? ''
  const first = c.f_name?.trim() ?? ''
  return {
    first_name: first,
    last_name: first ? c.l_name.trim() : '',
    company: first ? '' : c.l_name.trim(),
    email,
    phone,
    street: c.address1 ?? '',
    town: c.city ?? '',
    state: c.state ?? '',
    zip: c.zip ?? '',
    arcust_autoid: c.autoid,
    customer_id: c.id
  }
}

const CustomerSearch = ({
  projectId,
  onPick
}: {
  projectId: number | null
  onPick: (c: Customer) => void
}) => {
  const [text, setText] = useState('')
  const search = useDeferredValue(text.trim())
  const { data, isFetching } = useQuery({
    ...getCustomersQuery({
      search,
      limit: 8,
      ...(projectId != null ? { project_id: projectId } : {})
    }),
    enabled: search.length >= 2
  })
  const results = search.length >= 2 ? (data?.results ?? []) : []
  return (
    <div>
      {/* The icon centres on the input alone, not on the input plus results. */}
      <div className='relative'>
        <Search className='pointer-events-none absolute start-2.5 top-1/2 size-3.5 -translate-y-1/2 text-text-tertiary' />
        <Input
          value={text}
          placeholder='Existing EBMS customer? Search by name or ID'
          aria-label='Search EBMS customers'
          className='ps-8'
          onChange={e => setText(e.target.value)}
        />
      </div>
      {search.length >= 2 && (
        <div className='mt-1 max-h-48 overflow-y-auto rounded-md border border-border'>
          <p
            role='status'
            className={cn(
              'px-3 py-2 text-[12px] text-text-tertiary',
              results.length > 0 && 'sr-only'
            )}
          >
            {isFetching
              ? 'Searching…'
              : results.length
                ? `${results.length} customer${results.length === 1 ? '' : 's'} found`
                : 'No customer found. Type the person in below.'}
          </p>
          {results.map(c => (
            <button
              key={c.autoid}
              type='button'
              className='flex w-full items-baseline gap-2 px-3 py-1.5 text-start text-[13px] hover:bg-bg-hover'
              onClick={() => {
                onPick(c)
                setText('')
              }}
            >
              <span className='font-medium'>{[c.f_name, c.l_name].filter(Boolean).join(' ')}</span>
              <span className='text-[12px] text-text-tertiary'>
                {[c.id, c.city].filter(Boolean).join(' · ')}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

/**
 * "+ New lead": a phone call or a walk-in (L-10). Whoever types it owns it,
 * and the call is its first contact, so it needs a next date (L-01, Example
 * 4). Picking an existing EBMS customer avoids a duplicate customer later.
 */
export const NewLeadDialog = ({
  open,
  onOpenChange,
  projectId
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  projectId: number | null
}) => {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const [form, setForm] = useState<Form>(EMPTY)
  const [next, setNext] = useState<NextValue>(EMPTY_NEXT)
  const [duplicate, setDuplicate] = useState<DuplicateLeadResponse['lead'] | null>(null)
  const [tried, setTried] = useState(false)
  const firstName = useRef<HTMLInputElement>(null)
  const set = (patch: Partial<Form>) => setForm(prev => ({ ...prev, ...patch }))

  const reset = () => {
    setForm(EMPTY)
    setNext(EMPTY_NEXT)
    setDuplicate(null)
    setTried(false)
  }

  const create = useMutation({
    mutationFn: () => leadService.create({ ...form, ...toNextContact(next) }, projectId),
    onSuccess: async lead => {
      await queryClient.invalidateQueries({ queryKey: LEAD_QUERY_KEYS.all() })
      onOpenChange(false)
      reset()
      navigate({ to: '/leads/$leadId', params: { leadId: String(lead.id) } })
    },
    onError: error => {
      if (isAxiosError(error) && error.response?.status === 409) {
        setDuplicate((error.response.data as DuplicateLeadResponse).lead)
      }
    }
  })

  const hasName = !!(form.first_name.trim() || form.last_name.trim() || form.company?.trim())
  const missing = [
    ...(hasName ? [] : ['add a first name, last name or company']),
    ...(nextIsValid(next) ? [] : ['pick a next contact date'])
  ]
  // Save stays enabled: pressing it says what's missing instead of a dead button.
  const submit = () => {
    setTried(true)
    if (!hasName) firstName.current?.focus()
    if (missing.length === 0) create.mutate()
  }
  const errorText = create.isError && !duplicate ? getErrorMessage(create.error) : null

  return (
    <Dialog
      open={open}
      onOpenChange={value => {
        onOpenChange(value)
        if (!value) reset()
      }}
    >
      <DialogContent className='sm:max-w-lg'>
        <DialogHeader>
          <DialogTitle>New lead</DialogTitle>
          <DialogDescription>A phone call or a walk-in. You'll own it.</DialogDescription>
        </DialogHeader>
        <DialogBody className='flex flex-col gap-3'>
          <div className='flex gap-1'>
            {(
              [
                ['phone', 'Phone call'],
                ['walk_in', 'Walk-in']
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type='button'
                aria-pressed={form.source === value}
                className={cn(
                  'h-8 rounded-md border px-3 text-[13px] font-medium transition-[color,background-color,border-color,scale] duration-80 active:scale-96 sm:h-7',
                  form.source === value
                    ? 'border-text-tertiary bg-bg-active text-foreground'
                    : 'border-border text-text-secondary hover:bg-bg-hover'
                )}
                onClick={() =>
                  set({ source: value, contact_kind: value === 'walk_in' ? 'visit' : 'call' })
                }
              >
                {label}
              </button>
            ))}
          </div>

          {form.arcust_autoid ? (
            <div className='flex items-center justify-between gap-2 rounded-md border border-border bg-bg-hover px-3 py-2 text-[13px]'>
              <span>
                EBMS customer <b>{form.customer_id}</b>
              </span>
              <Button
                size='icon-sm'
                variant='ghost'
                aria-label='Not this customer'
                onClick={() =>
                  set({
                    ...EMPTY,
                    source: form.source,
                    contact_kind: form.contact_kind,
                    note: form.note,
                    arcust_autoid: undefined,
                    customer_id: undefined
                  })
                }
              >
                <X />
              </Button>
            </div>
          ) : (
            <CustomerSearch
              projectId={projectId}
              onPick={c => {
                set(fromCustomer(c))
                // The search box goes away; carry on in the form.
                requestAnimationFrame(() => firstName.current?.focus())
              }}
            />
          )}

          <div className='grid grid-cols-2 gap-2'>
            {NAME_FIELDS.map(([key, label, autoComplete, type]) => (
              <div
                key={key}
                className={cn(
                  'flex flex-col gap-1',
                  (key === 'email' || key === 'phone') && 'col-span-2'
                )}
              >
                <Label htmlFor={`new-lead-${key}`} className='text-[12px] text-text-secondary'>
                  {label}
                </Label>
                <Input
                  id={`new-lead-${key}`}
                  ref={key === 'first_name' ? firstName : undefined}
                  type={type}
                  autoComplete={autoComplete}
                  placeholder={FIELD_EXAMPLES[key]}
                  aria-invalid={tried && !hasName && (key === 'first_name' || key === 'last_name')}
                  aria-describedby={tried && missing.length ? 'new-lead-missing' : undefined}
                  value={form[key]}
                  onChange={e => set({ [key]: e.target.value })}
                />
              </div>
            ))}
          </div>

          <div>
            <Label htmlFor='new-lead-note' className='text-[12px] text-text-secondary'>
              What did they want?
            </Label>
            <Textarea
              id='new-lead-note'
              rows={3}
              className='mt-1'
              placeholder='e.g. Wants a price on a 12×16, ready in spring.'
              value={form.note}
              onChange={e => set({ note: e.target.value })}
            />
          </div>

          <div>
            <Label id='new-lead-next' className='text-[12px] text-text-secondary'>
              Next contact{' '}
              <span aria-hidden className='text-critical'>
                *
              </span>
              <span className='sr-only'>(required)</span>
            </Label>
            <div className='mt-1'>
              <NextContactPicker id='new-lead-next' value={next} onChange={setNext} />
            </div>
          </div>

          {duplicate && (
            <div
              role='alert'
              className='rounded-md border border-warning/40 bg-warning/8 px-3 py-2 text-[13px]'
            >
              This person already has an open lead
              {duplicate.owner ? ` with ${duplicate.owner}` : ''}.{' '}
              {duplicate.id ? (
                <Link
                  to='/leads/$leadId'
                  params={{ leadId: String(duplicate.id) }}
                  className='font-medium underline'
                  onClick={() => onOpenChange(false)}
                >
                  Open it
                </Link>
              ) : (
                'Ask your manager to hand it over.'
              )}
            </div>
          )}
          {tried && missing.length > 0 && (
            <div id='new-lead-missing' role='alert' className='text-[13px] text-critical'>
              To save: {missing.join(' and ')}.
            </div>
          )}
          {errorText && (
            <div role='alert' className='text-[13px] text-critical'>
              {errorText}
            </div>
          )}
        </DialogBody>
        <DialogFooter>
          <Button variant='outline' onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button disabled={create.isPending} onClick={submit}>
            Save lead
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
