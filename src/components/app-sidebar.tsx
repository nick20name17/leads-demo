import { Link, useRouterState } from "@tanstack/react-router";
import { RotateCcw } from "lucide-react";
import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";

import { ILeads } from "@/components/ds";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  useSidebar,
} from "@/components/ui/sidebar";
import { DEMO_USERS, resetDemo, setCurrentUser } from "@/demo/store";
import { cn } from "@/lib/utils";
import { useAuth } from "@/providers/auth";

/** The demo's sidebar: one item, Leads. */
export const AppSidebar = () => {
  const { isMobile, setOpenMobile } = useSidebar();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const active = pathname.startsWith("/leads");
  const { user } = useAuth();
  const queryClient = useQueryClient();

  useEffect(() => {
    if (isMobile) setOpenMobile(false);
  }, [pathname, isMobile, setOpenMobile]);

  const switchUser = (id: number) => {
    setCurrentUser(id);
    void queryClient.invalidateQueries();
  };

  return (
    <Sidebar collapsible="offcanvas" className="border-none bg-transparent">
      <SidebarHeader className="px-3 pt-3 pb-1">
        <div className="flex h-9 items-center gap-2.5 px-2">
          <div className="flex size-6 items-center justify-center rounded-md bg-foreground text-[11px] font-semibold text-background">
            D
          </div>
          <div className="min-w-0 leading-tight">
            <div className="truncate text-[13px] font-semibold">Demo Barns</div>
            <div className="truncate text-[11.5px] text-text-tertiary">Sample data</div>
          </div>
        </div>
      </SidebarHeader>
      <SidebarContent className="px-3 pt-2">
        <Link
          to="/leads"
          onClick={() => isMobile && setOpenMobile(false)}
          className={cn(
            "flex h-11 items-center gap-2.5 rounded-md px-2.5 text-[14px] lg:h-7.5 lg:text-[13px]",
            "transition-[background-color,color] duration-150",
            active
              ? "bg-black/6 font-medium text-foreground dark:bg-white/8"
              : "text-foreground/90 hover:bg-black/4 dark:hover:bg-white/4",
          )}
        >
          <div className="flex size-5 shrink-0 items-center justify-center rounded-[5px] bg-pink-500 text-white">
            <ILeads className="size-3.25" />
          </div>
          <span className="flex-1 truncate">Leads</span>
        </Link>
      </SidebarContent>
      <SidebarFooter className="gap-2 px-3 pb-3">
        <div className="px-1 text-[11.5px] font-medium text-text-tertiary">View as</div>
        <div
          className="grid grid-cols-2 gap-1 rounded-lg bg-black/4 p-0.5 dark:bg-white/6"
          role="radiogroup"
          aria-label="View as"
        >
          {DEMO_USERS.map((u) => (
            <button
              key={u.id}
              type="button"
              role="radio"
              aria-checked={user.id === u.id}
              onClick={() => switchUser(u.id)}
              className={cn(
                "h-7 rounded-md text-[12.5px] font-medium transition-[background-color,color] duration-100",
                user.id === u.id
                  ? "bg-background text-foreground shadow-xs"
                  : "text-text-tertiary hover:text-foreground",
              )}
            >
              {u.leads_admin ? "Manager" : "Sales rep"}
            </button>
          ))}
        </div>
        <p className="px-1 text-[11.5px] leading-snug text-text-tertiary">
          Signed in as {user.first_name} {user.last_name}.{" "}
          {user.leads_admin ? "Sees every lead, Team and Setup." : "Sees only their own leads."}
        </p>
        <button
          type="button"
          onClick={() => {
            resetDemo();
            void queryClient.invalidateQueries();
          }}
          className="flex h-7 items-center gap-1.5 rounded-md px-1 text-[12.5px] text-text-tertiary transition-colors duration-100 hover:text-foreground"
        >
          <RotateCcw className="size-3.5" strokeWidth={1.5} />
          Reset demo data
        </button>
      </SidebarFooter>
    </Sidebar>
  );
};
