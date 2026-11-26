import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowDown, ArrowUp } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'

import { LEAD_QUERY_KEYS, getLeadSettingsQuery } from '@/api/lead/query'
import type { LeadSettings, LeadSettingsUser } from '@/api/lead/schema'
import { leadService } from '@/api/lead/service'
import { PageEmpty } from '@/components/common/page-empty'
import { ILeads } from '@/components/ds'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { Switch } from '@/components/ui/switch'
import { isSuperAdmin } from '@/constants/user'
import { getErrorMessage } from '@/helpers/error'
import { cn } from '@/lib/utils'
import { useAuth } from '@/providers/auth'

import { ChipListEditor } from './chip-list-editor'
import { RetryButton } from './retry-button'
import { InboundSection } from './inbound-section'

const aliasMap = (settings: LeadSettings) =>
  Object.fromEntries(settings.users.map(u => [u.id, u.aliases.join(', ')]))

const splitAliases = (text: string) =>
  text
    .split(',')
    .map(s => s.trim())
    .filter(Boolean)

/**
 * The project's Leads setup (lead admins): how new website and ShedPro leads
 * are assigned, the rotation and each rep's aliases, and the company's own
 * lost reasons. Everything here is data, so nothing company-specific is code.
 */
export const SetupView = ({ projectId }: { projectId: number | null }) => {
  const { data, isLoading, isError, refetch, isFetching } = useQuery(
    getLeadSettingsQuery(projectId)
  )
  if (isLoading) return <Skeleton className='mt-4 h-64 w-full rounded-lg' />
  if (isError || !data) {
    return (
      <div role='alert'>
        <PageEmpty
          compact
          icon={ILeads}
          title="Couldn't load the setup"
          description='Check your connection, then try again.'
          action={<RetryButton onRetry={refetch} busy={isFetching} />}
        />
      </div>
    )
  }
  // The form is mounted once and keeps its own draft: saving the inbox (or a
  // background refetch) must not drop unsaved edits. Its own save resets it.
  return (
    <div className='flex max-w-3xl flex-col gap-6 pt-4 pb-10'>
      <SetupForm initial={data} projectId={projectId} />
      <InboundSection inbound={data.inbound} projectId={projectId} />
    </div>
  )
}

/** ARQT.REASON's length in EBMS: a Lost reason is written there. */
const REASON_LENGTH = 50

const SetupForm = ({ initial, projectId }: { initial: LeadSettings; projectId: number | null }) => {
  const queryClient = useQueryClient()
  const { user } = useAuth()
  const superadmin = !!user?.role && isSuperAdmin(user.role)
  const [draft, setDraft] = useState<LeadSettings>(initial)
  const [reasons, setReasons] = useState<string[]>(() => initial.lost_reasons)
  const [aliasText, setAliasText] = useState<Record<number, string>>(() => aliasMap(initial))
  const [moved, setMoved] = useState('')

  const save = useMutation({
    mutationFn: (settings: LeadSettings) =>
      leadService.saveSettings(
        {
          assignment_mode: settings.assignment_mode,
          lost_reasons: reasons,
          clock_source: settings.clock_source,
          customer_rep_away: settings.customer_rep_away,
          ...(superadmin && {
            ebms_write_back: settings.ebms_write_back,
            ebms_customers: settings.ebms_customers
          }),
          users: settings.users.map(u => ({
            id: u.id,
            in_rotation: u.in_rotation,
            aliases: splitAliases(aliasText[u.id] ?? ''),
            ebms_worker: u.ebms_worker
          }))
        },
        projectId
      ),
    onSuccess: async saved => {
      queryClient.setQueryData(LEAD_QUERY_KEYS.settings(projectId), saved)
      // Start again from what the server kept (trimmed aliases, order).
      setDraft(saved)
      setReasons(saved.lost_reasons)
      setAliasText(aliasMap(saved))
      toast.success('Leads setup saved')
      await queryClient.invalidateQueries({ queryKey: LEAD_QUERY_KEYS.owners(projectId) })
    },
    onError: error => toast.error(getErrorMessage(error))
  })

  const setUsers = (users: LeadSettingsUser[]) => setDraft({ ...draft, users })
  const move = (index: number, by: -1 | 1) => {
    const users = [...draft.users]
    const [user] = users.splice(index, 1)
    if (!user) return
    users.splice(index + by, 0, user)
    setUsers(users)
    setMoved(`${user.name} moved to position ${index + by + 1}`)
  }

  return (
    <div className='flex flex-col gap-6'>
      <section>
        <h2 className='text-[14px] font-semibold'>Assigning new leads</h2>
        <p className='mt-0.5 max-w-prose text-[13px] text-pretty text-text-tertiary'>
          For leads from the website and ShedPro. A lead whose customer named a rep goes to that
          rep, and an existing EBMS customer's lead goes to their rep. A lead someone types in
          belongs to whoever typed it.
        </p>
        <Choices
          value={draft.assignment_mode}
          options={[
            ['rotation', 'Round robin over the reps switched on below'],
            ['manual', 'By hand: new leads arrive unassigned']
          ]}
          onChange={assignment_mode => setDraft({ ...draft, assignment_mode })}
        />
      </section>

      <section>
        <h2 className='text-[14px] font-semibold'>Clock-ins</h2>
        <p className='mt-0.5 max-w-prose text-[13px] text-pretty text-text-tertiary'>
          With clock-ins, a new lead only goes to a rep who is clocked in. A lead that comes in
          while nobody is waits, unassigned, and goes to the first rep who clocks in.
        </p>
        <Choices
          value={draft.clock_source}
          options={[
            ['', 'Not used: every rep switched on takes leads'],
            ['ebms', 'EBMS time clock'],
            ['app', 'On shift in ebms.app: reps switch it on, it turns off at midnight']
          ]}
          onChange={clock_source => setDraft({ ...draft, clock_source })}
        />
        {draft.clock_source && (
          <>
            <p className='mt-3 max-w-prose text-[13px] text-pretty text-text-tertiary'>
              When an existing customer's rep is clocked out, their lead:
            </p>
            <Choices
              value={draft.customer_rep_away}
              options={[
                ['keep', 'Still goes to their rep, unless they have been out 3 days or more'],
                ['rotation', 'Goes to a rep who is clocked in']
              ]}
              onChange={customer_rep_away => setDraft({ ...draft, customer_rep_away })}
            />
          </>
        )}
      </section>

      <section>
        <h2 className='text-[14px] font-semibold'>Reps</h2>
        <p className='mt-0.5 max-w-prose text-[13px] text-pretty text-text-tertiary'>
          The rotation goes down this list in order. Aliases are the other names customers use for a
          rep ("Joe", a full name in ShedPro notes), comma-separated. EBMS salesman codes come from
          each user's profile.
          {draft.clock_source === 'ebms' &&
            ' The worker ID is the rep’s EBMS employee ID, for their clock-in.'}
        </p>
        <div className='mt-2 overflow-hidden rounded-lg border border-border'>
          {draft.users.length === 0 && (
            <div className='px-3.5 py-3 text-[13px] text-text-tertiary'>
              No sales, manager or admin users in this project yet.
            </div>
          )}
          {draft.users.map((u, i) => (
            <div
              key={u.id}
              className='flex flex-col gap-2 border-b border-border px-3.5 py-2.5 last:border-b-0 sm:flex-row sm:items-center'
            >
              <div className='flex min-w-0 flex-1 items-center gap-3'>
                <Switch
                  checked={u.in_rotation}
                  aria-label={`${u.name} in the rotation`}
                  onCheckedChange={checked =>
                    setUsers(
                      draft.users.map(x => (x.id === u.id ? { ...x, in_rotation: checked } : x))
                    )
                  }
                />
                <div className='min-w-0'>
                  <div className='text-[13px] font-medium wrap-break-word'>{u.name}</div>
                  <div className='text-[12px] wrap-break-word text-text-tertiary'>
                    {[u.role, u.salesmen.length ? `EBMS ${u.salesmen.join(', ')}` : null]
                      .filter(Boolean)
                      .join(' · ')}
                  </div>
                </div>
              </div>
              {draft.clock_source === 'ebms' && (
                <Input
                  value={u.ebms_worker}
                  placeholder='Worker ID'
                  aria-label={`EBMS worker ID for ${u.name}`}
                  className='uppercase placeholder:normal-case sm:w-28'
                  maxLength={16}
                  onChange={e =>
                    setUsers(
                      draft.users.map(x =>
                        x.id === u.id ? { ...x, ebms_worker: e.target.value } : x
                      )
                    )
                  }
                />
              )}
              <Input
                value={aliasText[u.id] ?? ''}
                placeholder='Aliases, e.g. Joe, Joseph Smith'
                aria-label={`Aliases for ${u.name}`}
                className='sm:w-64'
                onChange={e => setAliasText(prev => ({ ...prev, [u.id]: e.target.value }))}
              />
              <div className='flex gap-1'>
                <Button
                  size='icon-sm'
                  variant='ghost'
                  aria-label={`Move ${u.name} up`}
                  disabled={i === 0}
                  onClick={() => move(i, -1)}
                >
                  <ArrowUp />
                </Button>
                <Button
                  size='icon-sm'
                  variant='ghost'
                  aria-label={`Move ${u.name} down`}
                  disabled={i === draft.users.length - 1}
                  onClick={() => move(i, 1)}
                >
                  <ArrowDown />
                </Button>
              </div>
            </div>
          ))}
        </div>
        <p role='status' className='sr-only'>
          {moved}
        </p>
      </section>

      <section>
        <Label htmlFor='lost-reasons' className='text-[14px] font-semibold'>
          Lost reasons
        </Label>
        <p className='mt-0.5 max-w-prose text-[13px] text-pretty text-text-tertiary'>
          The company's own list, word for word and in its order: the same reasons its EBMS
          proposals use. Drag to reorder.
        </p>
        <ChipListEditor
          id='lost-reasons'
          label='Lost reasons'
          value={reasons}
          onChange={setReasons}
          sortable
          placeholder='Add a reason, e.g. 6. Just looking'
          emptyText='No reasons yet, so a rep types their own.'
          invalid={s =>
            s.length > REASON_LENGTH
              ? `At most ${REASON_LENGTH} characters: EBMS keeps no more on a proposal.`
              : null
          }
        />
      </section>

      {superadmin && (
        <section className='flex items-start gap-3'>
          <Switch
            id='ebms-customers'
            className='mt-0.5'
            checked={draft.ebms_customers}
            onCheckedChange={checked => setDraft({ ...draft, ebms_customers: checked })}
          />
          <div>
            <Label htmlFor='ebms-customers' className='text-[14px] font-semibold'>
              Make every new lead an EBMS customer
            </Label>
            <p className='mt-0.5 max-w-prose text-[13px] text-pretty text-text-tertiary'>
              A lead is always matched to an existing customer, by phone and then email. With this
              on, a lead that matches nobody becomes a new EBMS customer, with the lead's rep as its
              salesman. This writes to the company's live EBMS. Only superadmins see this.
            </p>
          </div>
        </section>
      )}

      {superadmin && (
        <section className='flex items-start gap-3'>
          <Switch
            id='ebms-write-back'
            className='mt-0.5'
            checked={draft.ebms_write_back}
            onCheckedChange={checked => setDraft({ ...draft, ebms_write_back: checked })}
          />
          <div>
            <Label htmlFor='ebms-write-back' className='text-[14px] font-semibold'>
              Write to EBMS
            </Label>
            <p className='mt-0.5 max-w-prose text-[13px] text-pretty text-text-tertiary'>
              A lead's next contact date goes to its open EBMS proposals as the contact date, and
              Lost closes them with the reason. This writes to the company's live EBMS. Only
              superadmins see this.
            </p>
          </div>
        </section>
      )}

      <div>
        <Button disabled={save.isPending} onClick={() => save.mutate(draft)}>
          Save setup
        </Button>
      </div>
    </div>
  )
}

/** A row of toggle buttons, one pressed. */
const Choices = <T extends string>({
  value,
  options,
  onChange
}: {
  value: T
  options: [T, string][]
  onChange: (value: T) => void
}) => (
  <div className='mt-2 flex flex-wrap gap-1'>
    {options.map(([option, label]) => (
      <button
        key={option}
        type='button'
        aria-pressed={value === option}
        className={cn(
          'min-h-8 rounded-md border px-3 py-1 text-start text-[13px] transition-[color,background-color,border-color,scale] duration-80 active:scale-96',
          value === option
            ? 'border-text-tertiary bg-bg-active text-foreground'
            : 'border-border text-text-secondary hover:bg-bg-hover'
        )}
        onClick={() => onChange(option)}
      >
        {label}
      </button>
    ))}
  </div>
)
