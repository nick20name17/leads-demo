import { cn } from '@/lib/utils'

interface PageHeaderIconProps {
  icon: React.FC<{ className?: string }>
  color: string
}

/**
 * Colored icon badge for page headers.
 * Renders an icon inside a tinted background circle matching the page's accent color.
 */
export function PageHeaderIcon({ icon: Icon, color }: PageHeaderIconProps) {
  return (
    <div className={cn('flex size-5.5 shrink-0 items-center justify-center rounded-md', color)}>
      <Icon className='size-3.25 text-white' />
    </div>
  )
}
