import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate } from '@tanstack/react-router'
import { isAxiosError } from 'axios'
import { Search, X } from 'lucide-react'
import { useDeferredValue, useState } from 'react'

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

type Form = Omit<CreateLeadPayload, 'next_contact_at' | 'next_contact_has_time'>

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
        <Search className='pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-text-tertiary' />
        <Input
          value={text}
          placeholder='Existing EBMS customer? Search by name or ID'
          aria-label='Search EBMS customers'
          className='pl-8'
          onChange={e => setText(e.target.value)}
        />
      </div>
      {search.length >= 2 && (
        <div className='mt-1 max-h-48 overflow-y-auto rounded-md border border-border'>
          {results.length === 0 ? (
            <div className='px-3 py-2 text-[12.5px] text-text-tertiary'>
              {isFetching ? 'Searching…' : 'No customer found. Type the person in below.'}
            </div>
          ) : (
            results.map(c => (
              <button
                key={c.autoid}
                type='button'
                className='flex w-full items-baseline gap-2 px-3 py-1.5 text-left text-[13px] hover:bg-bg-hover'
                onClick={() => {
                  onPick(c)
                  setText('')
                }}
              >
                <span className='font-medium'>
                  {[c.f_name, c.l_name].filter(Boolean).join(' ')}
                </span>
                <span className='text-[12px] text-text-tertiary'>
                  {[c.id, c.city].filter(Boolean).join(' · ')}
                </span>
              </button>
            ))
          )}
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
  const set = (patch: Partial<Form>) => setForm(prev => ({ ...prev, ...patch }))

  const reset = () => {
    setForm(EMPTY)
    setNext(EMPTY_NEXT)
    setDuplicate(null)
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
  const canSave = hasName && nextIsValid(next) && !create.isPending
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
                  'h-8 rounded-md border px-3 text-[13px] transition-[color,background-color,border-color,scale] duration-80 active:scale-96',
                  form.source === value
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-border hover:bg-bg-hover'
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
            <CustomerSearch projectId={projectId} onPick={c => set(fromCustomer(c))} />
          )}

          <div className='grid grid-cols-2 gap-2'>
            <Input
              aria-label='First name'
              placeholder='First name'
              value={form.first_name}
              onChange={e => set({ first_name: e.target.value })}
            />
            <Input
              aria-label='Last name'
              placeholder='Last name'
              value={form.last_name}
              onChange={e => set({ last_name: e.target.value })}
            />
            <Input
              aria-label='Phone'
              placeholder='Phone'
              type='tel'
              value={form.phone}
              onChange={e => set({ phone: e.target.value })}
            />
            <Input
              aria-label='Email'
              placeholder='Email'
              type='email'
              value={form.email}
              onChange={e => set({ email: e.target.value })}
            />
            <Input
              aria-label='Town'
              placeholder='Town'
              value={form.town}
              onChange={e => set({ town: e.target.value })}
            />
            <Input
              aria-label='State'
              placeholder='State'
              value={form.state}
              onChange={e => set({ state: e.target.value })}
            />
          </div>

          <div>
            <Label htmlFor='new-lead-note' className='text-[12.5px]'>
              What did they want?
            </Label>
            <Textarea
              id='new-lead-note'
              rows={3}
              className='mt-1'
              placeholder='e.g. Wants a price on a 12x16, ready in spring.'
              value={form.note}
              onChange={e => set({ note: e.target.value })}
            />
          </div>

          <div>
            <Label id='new-lead-next' className='text-[12.5px]'>
              Next contact <span className='text-red-600'>*</span>
            </Label>
            <div className='mt-1'>
              <NextContactPicker id='new-lead-next' value={next} onChange={setNext} />
            </div>
          </div>

          {duplicate && (
            <div
              role='alert'
              className='rounded-md border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-[13px]'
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
          {errorText && (
            <div role='alert' className='text-[13px] text-red-600'>
              {errorText}
            </div>
          )}
        </DialogBody>
        <DialogFooter>
          <Button variant='outline' onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button disabled={!canSave} onClick={() => create.mutate()}>
            Save lead
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
