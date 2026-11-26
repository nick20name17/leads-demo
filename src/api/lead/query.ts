import { queryOptions } from '@tanstack/react-query'

import type { LeadListParams } from './schema'
import { leadService } from './service'

export const LEAD_QUERY_KEYS = {
  all: () => ['leads'] as const,
  list: (projectId: number | null | undefined, filters: LeadListParams) =>
    [...LEAD_QUERY_KEYS.all(), 'list', projectId ?? null, filters] as const,
  today: (projectId?: number | null) =>
    [...LEAD_QUERY_KEYS.all(), 'today', projectId ?? null] as const,
  team: (projectId?: number | null) =>
    [...LEAD_QUERY_KEYS.all(), 'team', projectId ?? null] as const,
  detail: (id: number, projectId?: number | null) =>
    [...LEAD_QUERY_KEYS.all(), 'detail', id, projectId ?? null] as const,
  owners: (projectId?: number | null) =>
    [...LEAD_QUERY_KEYS.all(), 'owners', projectId ?? null] as const,
  settings: (projectId?: number | null) =>
    [...LEAD_QUERY_KEYS.all(), 'settings', projectId ?? null] as const,
  directory: (q: string, projectId?: number | null) =>
    [...LEAD_QUERY_KEYS.all(), 'directory', q, projectId ?? null] as const,
  shift: (projectId?: number | null) =>
    [...LEAD_QUERY_KEYS.all(), 'shift', projectId ?? null] as const
}

export const getLeadsQuery = (projectId: number | null | undefined, filters: LeadListParams) =>
  queryOptions({
    queryKey: LEAD_QUERY_KEYS.list(projectId, filters),
    queryFn: () => leadService.list(projectId, filters)
  })

export const getLeadTodayQuery = (projectId?: number | null) =>
  queryOptions({
    queryKey: LEAD_QUERY_KEYS.today(projectId),
    queryFn: () => leadService.today(projectId)
  })

export const getLeadTeamQuery = (projectId?: number | null) =>
  queryOptions({
    queryKey: LEAD_QUERY_KEYS.team(projectId),
    queryFn: () => leadService.team(projectId)
  })

export const getLeadQuery = (id: number, projectId?: number | null) =>
  queryOptions({
    queryKey: LEAD_QUERY_KEYS.detail(id, projectId),
    queryFn: () => leadService.get(id, projectId)
  })

export const getLeadOwnersQuery = (projectId?: number | null) =>
  queryOptions({
    queryKey: LEAD_QUERY_KEYS.owners(projectId),
    queryFn: () => leadService.owners(projectId),
    staleTime: 5 * 60_000
  })

export const getLeadSettingsQuery = (projectId?: number | null) =>
  queryOptions({
    queryKey: LEAD_QUERY_KEYS.settings(projectId),
    queryFn: () => leadService.settings(projectId)
  })

export const getLeadDirectoryQuery = (q: string, projectId?: number | null) =>
  queryOptions({
    queryKey: LEAD_QUERY_KEYS.directory(q, projectId),
    queryFn: () => leadService.directory(q, projectId),
    enabled: q.trim().length >= 2,
    staleTime: 30_000
  })

export const getLeadShiftQuery = (projectId?: number | null) =>
  queryOptions({
    queryKey: LEAD_QUERY_KEYS.shift(projectId),
    queryFn: () => leadService.shift(projectId),
    // The shift ends at midnight on the server; a page left open follows.
    refetchInterval: 5 * 60_000
  })
