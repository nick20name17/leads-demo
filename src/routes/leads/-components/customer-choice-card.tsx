import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'

import { LEAD_QUERY_KEYS } from '@/api/lead/query'
import type { LeadDetail } from '@/api/lead/schema'
import { leadService } from '@/api/lead/service'
import { Button } from '@/components/ui/button'
import { getErrorMessage } from '@/helpers/error'

/**
 * More than one EBMS customer has this phone or email (Q21): the rep says
 * which one this person is, or that it's none of them.
 */
export const CustomerChoiceCard = ({
  lead,
  projectId
}: {
  lead: LeadDetail
  projectId: number | null
}) => {
  const queryClient = useQueryClient()
  const pick = useMutation({
    mutationFn: (choice: { arcust_autoid: string } | { none: true }) =>
      leadService.pickCustomer(lead.id, choice, projectId),
    onSuccess: async saved => {
      queryClient.setQueryData(LEAD_QUERY_KEYS.detail(lead.id, projectId), saved)
      await queryClient.invalidateQueries({ queryKey: LEAD_QUERY_KEYS.all() })
    },
    onError: error => toast.error(getErrorMessage(error))
  })

  if (!lead.customer_choices?.length) return null
  return (
    <section className='rounded-lg border border-border p-4'>
      <h2 className='text-[13px] font-semibold'>Which EBMS customer is this?</h2>
      <p className='mt-1 text-[12.5px] text-text-tertiary'>
        More than one customer has this phone or email.
      </p>
      <ul className='mt-3 flex flex-col gap-2'>
        {lead.customer_choices.map(customer => (
          <li key={customer.autoid} className='flex items-center justify-between gap-3'>
            <div className='min-w-0 text-[13px]'>
              <div className='truncate font-medium' title={customer.name}>
                {customer.name || customer.id}
              </div>
              <div className='text-[12px] text-text-tertiary'>
                {customer.id}
                {customer.salesman ? ` · Rep ${customer.salesman}` : ''}
              </div>
            </div>
            <Button
              size='sm'
              variant='outline'
              disabled={pick.isPending}
              onClick={() => pick.mutate({ arcust_autoid: customer.autoid })}
            >
              This one
            </Button>
          </li>
        ))}
      </ul>
      <Button
        size='sm'
        variant='ghost'
        className='mt-2 w-full'
        disabled={pick.isPending}
        onClick={() => pick.mutate({ none: true })}
      >
        None of them
      </Button>
    </section>
  )
}
