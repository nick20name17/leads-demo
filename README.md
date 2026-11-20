# Leads demo

A click-through demo of **Leads**, a small follow-up CRM for a building
dealer's sales team: every enquiry from the website, a 3D builder's emails,
the phone or the lot becomes a lead with an owner and a next contact date, so
nobody falls through the cracks.

All data is made up and lives in your browser (localStorage). The demo sends no
requests to any server.

## What to try

- **Today**: new leads first, then overdue, no next date, and due today.
- **A lead**: log a call, text or visit; set the next date; close it as Won or
  Lost (with the company's own reasons); reopen it; edit details and a
  standing note. The history shows every step.
- **My leads / All leads**: filters, search, bulk reassign (manager).
- **Team**: each rep's open, new, overdue and due-today counts (manager).
- **Setup**: round robin or by hand, the rep order and the names customers use
  for them, lost reasons, and the inbox for 3D-builder emails (manager).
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
