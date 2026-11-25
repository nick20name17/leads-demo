import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import { useState } from 'react'

import { PageEmpty } from '@/components/common/page-empty'
import { ILeads, PAGE_COLORS, PageHeaderIcon } from '@/components/ds'
import { Button } from '@/components/ui/button'
import { SidebarTrigger } from '@/components/ui/sidebar'
import { useProjectId } from '@/hooks/use-project-id'
import { asOptionalString } from '@/lib/search-params'
import { cn } from '@/lib/utils'
import { useAuth } from '@/providers/auth'

import { DirectoryView } from './-components/directory-view'
import { LeadsList } from './-components/leads-list'
import { NewLeadDialog } from './-components/new-lead-dialog'
import { SetupView } from './-components/setup-view'
import { TeamView } from './-components/team-view'
import { TodayView } from './-components/today-view'

type Tab = 'today' | 'mine' | 'find' | 'all' | 'team' | 'setup'
const ADMIN_TABS: Tab[] = ['all', 'team', 'setup']
const LABELS: Record<Tab, string> = {
  today: 'Today',
  mine: 'My leads',
  find: 'Find a customer',
  all: 'All leads',
  team: 'Team',
  setup: 'Setup'
}

/**
 * Leads: a small CRM for follow-up. A rep
 * works Today and My leads; a lead admin (manager and above) also sees every
 * lead, the team view and Setup. Reps see only their own leads.
 */
function LeadsPage() {
  const { user } = useAuth()
  const enabled = user?.leads_enabled === true
  const isAdmin = user?.leads_admin === true
  const [projectId] = useProjectId()
  const { tab: rawTab } = Route.useSearch()
  const navigate = useNavigate({ from: Route.fullPath })
  const [creating, setCreating] = useState(false)

  const tabs: Tab[] = isAdmin ? ['today', 'mine', ...ADMIN_TABS, 'find'] : ['today', 'mine', 'find']
  const tab: Tab = tabs.includes(rawTab as Tab) ? (rawTab as Tab) : 'today'

  return (
    <div className='@container flex h-full flex-col overflow-hidden'>
      <header className='flex h-12 shrink-0 items-center gap-2.5 border-b border-border px-3.5 @2xl:px-6'>
        <SidebarTrigger className='-ms-1' />
        <PageHeaderIcon icon={ILeads} color={PAGE_COLORS.leads} />
        <h1 className='text-[14px] font-semibold tracking-[-0.01em]'>Leads</h1>
        {enabled && (
          <Button size='sm' className='ms-auto' onClick={() => setCreating(true)}>
            <Plus />
            New lead
          </Button>
        )}
      </header>

      {!enabled ? (
        <PageEmpty
          icon={ILeads}
          title='Leads are not available'
          description="Leads aren't switched on for this project. Contact your administrator."
        />
      ) : (
        <>
          <nav
            className='flex shrink-0 flex-wrap gap-1 border-b border-border px-3.5 py-1.5 @2xl:px-6'
            aria-label='Leads views'
          >
            {tabs.map(t => (
              <button
                key={t}
                type='button'
                aria-current={tab === t ? 'page' : undefined}
                className={cn(
                  'flex h-8 shrink-0 items-center rounded-md px-2.5 text-[13px] font-medium transition-[color,background-color,border-color,scale] duration-80 active:scale-96 sm:h-7',
                  tab === t
                    ? 'bg-bg-active text-foreground'
                    : 'text-text-tertiary hover:bg-bg-hover hover:text-foreground'
                )}
                onClick={() =>
                  navigate({ search: { tab: t === 'today' ? undefined : t }, replace: true })
                }
              >
                {LABELS[t]}
              </button>
            ))}
          </nav>
          <div className='min-h-0 flex-1 overflow-auto px-3.5 @2xl:px-6'>
            <div className='mx-auto max-w-4xl'>
              {tab === 'today' && <TodayView projectId={projectId} />}
              {tab === 'mine' && (
                <LeadsList key='mine' projectId={projectId} scope='mine' isAdmin={isAdmin} />
              )}
              {tab === 'all' && (
                <LeadsList key='all' projectId={projectId} scope='all' isAdmin={isAdmin} />
              )}
              {tab === 'find' && <DirectoryView projectId={projectId} />}
              {tab === 'team' && <TeamView projectId={projectId} />}
              {tab === 'setup' && <SetupView projectId={projectId} />}
            </div>
          </div>
          <NewLeadDialog open={creating} onOpenChange={setCreating} projectId={projectId} />
        </>
      )}
    </div>
  )
}

export const Route = createFileRoute('/leads/')({
  validateSearch: (search: Record<string, unknown>): { tab?: string } => ({
    tab: asOptionalString(search['tab'])
  }),
  component: LeadsPage,
  head: () => ({
    meta: [{ title: 'Leads' }]
  })
})
