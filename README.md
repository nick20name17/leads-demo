# Leads demo

A click-through demo of **Leads**, a small follow-up CRM for a building
dealer's sales team: every enquiry from the website, a 3D builder's emails,
the phone or the lot becomes a lead with an owner and a next contact date, so
nobody falls through the cracks.

All data is made up and lives in your browser (localStorage). The demo sends no
requests to any server.

## What to try

- **Today**: new leads first, then overdue, no next date, and due today. With
  "On shift in ebms.app" chosen in Setup, an **On shift** switch sits on top:
  new leads only go to reps on shift, and it turns off by itself at midnight.
- **A lead**: log a call, text or visit; set the next date; close it as Sold or
  Lost (with the company's own reasons); reopen it; edit details and a
  standing note. The history shows every step.
  - **Pipeline**: move it through Contact made → Proposal sent → Negotiations /
    decisions → Waiting till, and give it a $ value.
  - **Which EBMS customer is this?** (Jordan Ellis): two customers share the
    phone, so the rep picks one, or "None of them".
- **My leads / All leads**: filters (stages included), search, bulk reassign
  (manager).
- **Team**: each rep's open, new, overdue and due-today counts, and the count
  and $ per stage (manager).
- **Find a customer**: search every lead and EBMS customer by name, phone or
  customer id to see whose customer it is. A rep sees a name, an address and
  the rep, and opens only their own leads.
- **Setup** (manager): round robin or by hand, the rep order and the names
  customers use for them; clock-ins (none, EBMS time clock, or On shift in
  ebms.app) and what happens to a customer's lead when their rep is out; lost
  reasons; the inbox for 3D-builder emails.
- **View as** (sidebar): switch between a manager and a sales rep. A rep sees
  only their own leads.
- **Reset demo data** (sidebar) puts everything back.

## Run it

```bash
bun install
bun run dev
```

Built with Vite, React, TypeScript, Tailwind CSS v4, shadcn/ui and TanStack
Router and Query.
