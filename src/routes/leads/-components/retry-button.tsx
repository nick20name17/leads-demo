import { RotateCcw } from 'lucide-react'

import { Button } from '@/components/ui/button'

/** The "Try again" action for a Leads view that failed to load. */
export const RetryButton = ({ onRetry, busy }: { onRetry: () => unknown; busy: boolean }) => (
  <Button size='sm' variant='outline' disabled={busy} onClick={() => onRetry()}>
    <RotateCcw />
    Try again
  </Button>
)
