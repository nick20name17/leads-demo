/** An EBMS customer, as the New lead search shows it. */
export interface Customer {
  id: string
  autoid: string
  l_name: string
  f_name?: string
  contact_1?: string
  contact_3?: string
  address1?: string
  city?: string
  state?: string
  zip?: string
}

export interface CustomerParams {
  search?: string
  limit?: number
  project_id?: number
}
