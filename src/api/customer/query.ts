import { queryOptions } from '@tanstack/react-query'

import { searchCustomers } from '@/demo/store'
import type { CustomerParams } from './schema'

export const getCustomersQuery = (params: CustomerParams = {}) =>
  queryOptions({
    queryKey: ['customers', params],
    queryFn: () => searchCustomers(params.search ?? '', params.limit ?? 8)
  })
