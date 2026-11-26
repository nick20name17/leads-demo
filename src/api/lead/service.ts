import { demoApi } from '@/demo/store'
import type {
  CreateLeadPayload,
  LeadListParams,
  LeadSettings,
  LogContactPayload,
  UpdateLeadPayload
} from './schema'

/**
 * The same calls as the real app's lead service, answered by the in-browser
 * demo store (src/demo/store.ts). Nothing goes over the network. The
 * project id is kept in the signatures so the pages need no change.
 */
export const leadService = {
  list: (_projectId: number | null | undefined, filters: LeadListParams) => demoApi.list(filters),
  today: (_projectId?: number | null) => demoApi.today(),
  team: (_projectId?: number | null) => demoApi.team(),
  get: (id: number, _projectId?: number | null) => demoApi.get(id),
  create: (payload: CreateLeadPayload, _projectId?: number | null) => demoApi.create(payload),
  update: (id: number, payload: UpdateLeadPayload, _projectId?: number | null) =>
    demoApi.update(id, payload),
  logContact: (id: number, payload: LogContactPayload, _projectId?: number | null) =>
    demoApi.logContact(id, payload),
  reopen: (id: number, _projectId?: number | null) => demoApi.reopen(id),
  pickCustomer: (
    id: number,
    choice: { arcust_autoid: string } | { none: true },
    _projectId?: number | null
  ) => demoApi.pickCustomer(id, choice),
  shift: (_projectId?: number | null) => demoApi.shift(),
  setShift: (on: boolean, _projectId?: number | null) => demoApi.setShift(on),
  reassign: (leadIds: number[], ownerId: number | null, _projectId?: number | null) =>
    demoApi.reassign(leadIds, ownerId),
  directory: (q: string, _projectId?: number | null) => demoApi.directory(q),
  owners: (_projectId?: number | null) => demoApi.owners(),
  settings: (_projectId?: number | null) => demoApi.settings(),
  saveSettings: (
    payload: Partial<
      Pick<
        LeadSettings,
        | 'assignment_mode'
        | 'lost_reasons'
        | 'ebms_write_back'
        | 'ebms_customers'
        | 'clock_source'
        | 'customer_rep_away'
      >
    > & {
      users?: (Pick<LeadSettings['users'][number], 'id'> &
        Partial<Pick<LeadSettings['users'][number], 'in_rotation' | 'aliases' | 'ebms_worker'>>)[]
      inbound_senders?: string[]
      rotate_inbound_address?: boolean
    },
    _projectId?: number | null
  ) => demoApi.saveSettings(payload)
}
