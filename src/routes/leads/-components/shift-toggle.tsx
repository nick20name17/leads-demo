import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'

import { LEAD_QUERY_KEYS, getLeadShiftQuery } from '@/api/lead/query'
import { leadService } from '@/api/lead/service'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { getErrorMessage } from '@/helpers/error'

/**
 * "On shift" (Q19), when the project takes clock-ins in ebms.app: new leads
 * come to reps who are on shift. It turns off by itself at midnight.
 */
export const ShiftToggle = ({ projectId }: { projectId: number | null }) => {
  const queryClient = useQueryClient()
  const { data } = useQuery(getLeadShiftQuery(projectId))
  const set = useMutation({
    mutationFn: (on: boolean) => leadService.setShift(on, projectId),
    onSuccess: async saved => {
      queryClient.setQueryData(LEAD_QUERY_KEYS.shift(projectId), saved)
      if (saved.on_shift) await queryClient.invalidateQueries({ queryKey: LEAD_QUERY_KEYS.all() })
    },
    onError: error => toast.error(getErrorMessage(error))
  })

  if (data?.clock_source !== 'app') return null
  return (
    <div className='mt-4 flex items-center justify-between gap-3 rounded-lg border border-border px-4 py-3'>
      <div>
        <Label htmlFor='lead-shift' className='text-[13px] font-semibold'>
          On shift
        </Label>
        <p className='text-[12.5px] text-text-tertiary'>
          {data.on_shift
            ? 'New leads can come to you. This turns off at midnight.'
            : 'Turn on to get new leads today.'}
        </p>
      </div>
      <Switch
        id='lead-shift'
        checked={data.on_shift}
        disabled={set.isPending}
        onCheckedChange={on => set.mutate(on)}
      />
    </div>
  )
}
