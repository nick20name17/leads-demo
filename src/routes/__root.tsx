import { Outlet, createRootRoute } from '@tanstack/react-router'

import { AppSidebar } from '@/components/app-sidebar'
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar'
import { Toaster } from 'sonner'

const RootLayout = () => (
  <SidebarProvider className='h-dvh overflow-hidden bg-page-canvas'>
    <AppSidebar />
    <SidebarInset className='flex min-h-0 flex-col overflow-hidden bg-transparent p-0 md:p-2'>
      <div className='flex min-h-0 flex-1 flex-col overflow-hidden bg-background shadow-sm ring-1 ring-black/4 md:rounded-xl'>
        <main className='flex min-h-0 flex-1 flex-col overflow-hidden'>
          <Outlet />
        </main>
      </div>
    </SidebarInset>
    <Toaster position='bottom-right' />
  </SidebarProvider>
)

export const Route = createRootRoute({ component: RootLayout })
