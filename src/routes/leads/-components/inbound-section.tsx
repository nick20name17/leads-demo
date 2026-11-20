import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { Copy, RefreshCw } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'

import { LEAD_QUERY_KEYS } from '@/api/lead/query'
import type { LeadInboxEmail, LeadInbound } from '@/api/lead/schema'
import { leadService } from '@/api/lead/service'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { getErrorMessage } from '@/helpers/error'
import { cn } from '@/lib/utils'

import { ChipListEditor } from './chip-list-editor'
import { formatDay, formatTime } from './lead-format'

const STATUS: Record<LeadInboxEmail['parse_status'], { label: string; chip: string }> = {
  ok: { label: 'Lead', chip: 'bg-success/8 text-success' },
  needs_review: { label: 'Check it', chip: 'bg-warning/6 text-warning' },
  rejected: { label: 'Refused', chip: 'bg-critical/8 text-critical' }
}

const inboxNote = (e: LeadInboxEmail) => {
  if (e.rejected) return e.rejected
  const notes = [...e.issues]
  if (e.missing_requests.length) notes.push(`Missing request #${e.missing_requests.join(', #')}`)
  return notes.join(' · ')
}

/**
 * The project's private inbox for ShedPro's "New Request" emails: the address
 * to give ShedPro, who may send to it, and the last emails it got.
 */
export const InboundSection = ({
  inbound,
  projectId
}: {
  inbound: LeadInbound
  projectId: number | null
}) => {
  const queryClient = useQueryClient()
  const [senders, setSenders] = useState<string[]>(() => inbound.senders)
  const save = useMutation({
    mutationFn: (payload: { inbound_senders?: string[]; rotate_inbound_address?: boolean }) =>
      leadService.saveSettings(payload, projectId),
    onSuccess: (saved, payload) => {
      queryClient.setQueryData(LEAD_QUERY_KEYS.settings(projectId), saved)
      toast.success(
        payload.rotate_inbound_address ? 'New address made. Give it to ShedPro.' : 'Senders saved'
      )
    },
    onError: error => toast.error(getErrorMessage(error))
  })

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(inbound.address)
      toast.success('Address copied')
    } catch {
      toast.error("Couldn't copy. Select the address and copy it.")
    }
  }
  const rotate = () => {
    if (
      window.confirm(
        'Make a new address? The old one stops working at once, so ShedPro must get the new one.'
      )
    ) {
      save.mutate({ rotate_inbound_address: true })
    }
  }

  return (
    <section className='border-t border-border pt-6'>
      <h2 className='text-[14px] font-semibold'>ShedPro emails</h2>
      <p className='mt-0.5 max-w-prose text-[13px] text-pretty text-text-tertiary'>
        Have ShedPro send its "New Request" emails to this address too. Each one becomes a lead, or
        joins the person's open lead.
      </p>
      <div className='mt-2 flex flex-wrap items-center gap-2'>
        <code className='flex min-h-7 max-w-full min-w-0 items-center rounded-md border border-border bg-bg-hover px-2.5 py-1 text-[13px] break-all select-all'>
          {inbound.address}
        </code>
        <Button size='sm' variant='outline' onClick={copy}>
          <Copy />
          Copy
        </Button>
        <Button size='sm' variant='ghost' disabled={save.isPending} onClick={rotate}>
          <RefreshCw />
          New address
        </Button>
      </div>

      <Label htmlFor='inbound-senders' className='mt-4 block text-[13px] font-medium'>
        Accept emails only from
      </Label>
      <p className='mt-0.5 max-w-prose text-[13px] text-pretty text-text-tertiary'>
        The From address ShedPro's emails come from. Emails from anyone else are kept here but never
        become leads.
      </p>
      <ChipListEditor
        id='inbound-senders'
        label='Senders'
        value={senders}
        onChange={setSenders}
        placeholder='no-reply@yourcompany.com'
        emptyText='None yet, so no email becomes a lead.'
        normalize={s => s.toLowerCase()}
        invalid={s => (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s) ? null : 'Type a full email address.')}
      />
      <Button
        size='sm'
        className='mt-2'
        disabled={save.isPending}
        onClick={() =>
          save.mutate({
            inbound_senders: senders
          })
        }
      >
        Save senders
      </Button>

      <h3 className='mt-5 text-[13px] font-medium'>Last emails</h3>
      {inbound.recent.length === 0 ? (
        <p className='mt-1 text-[13px] text-text-tertiary'>None yet.</p>
      ) : (
        <ul className='mt-2 overflow-hidden rounded-lg border border-border'>
          {inbound.recent.map(e => (
            <li
              key={e.id}
              className='flex flex-wrap items-baseline gap-x-3 gap-y-0.5 border-b border-border px-3.5 py-2 text-[13px] last:border-b-0'
            >
              <span
                className={cn(
                  'shrink-0 rounded px-1.5 py-0.5 text-[11px] font-medium',
                  STATUS[e.parse_status].chip
                )}
              >
                {STATUS[e.parse_status].label}
              </span>
              <span className='min-w-32 flex-1 basis-40 wrap-break-word'>
                {e.request_number ? `#${e.request_number} · ` : ''}
                {e.subject || e.from}
              </span>
              <span className='text-[12px] text-text-tertiary'>
                {formatDay(e.received_at)}, {formatTime(e.received_at)}
              </span>
              {e.lead_id && (
                <Link
                  to='/leads/$leadId'
                  params={{ leadId: String(e.lead_id) }}
                  className='text-[12.5px] font-medium underline'
                >
                  Open lead
                </Link>
              )}
              {inboxNote(e) && (
                <span className='w-full text-[12px] text-text-secondary'>{inboxNote(e)}</span>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
