export interface User {
  userId?: number
  companyId: number
  loginId: string
  password?: string // Added for create/update operations
  name: string
  phone?: string
  email?: string
  positionCode?: string
  rankCode?: string
  plantCode?: string
  userRole?: string
  deleted?: 'Y' | 'N'
  expired?: 'Y' | 'N'
  pwdTemp?: 'Y' | 'N'
  agreeMarketing?: 'Y' | 'N'
  agreeTerm?: 'Y' | 'N'
  useAlarm?: 'Y' | 'N'
  useMobileApp?: 'Y' | 'N'
  deviceType?: string
  deviceToken?: string
  lastLoginDt?: string
  insertDt?: string
  insertUser?: number
  updateDt?: string
  updateUser?: number
  companyName?: string // For display purposes in user list
}

export type UsersQueryResponse = {
  content: User[]
  pageable: {
    pageNumber: number
    pageSize: number
    sort: {
      empty: boolean
      sorted: boolean
      unsorted: boolean
    }
    offset: number
    paged: boolean
    unpaged: boolean
  }
  last: boolean
  totalPages: number
  totalElements: number
  first: boolean
  numberOfElements: number
  size: number
  number: number
  sort: {
    empty: boolean
    sorted: boolean
    unsorted: boolean
  }
  empty: boolean
}

export const initialUser: User = {
  companyId: 0,
  loginId: '',
  password: '',
  name: '',
  deleted: 'N',
  expired: 'N',
  pwdTemp: 'N',
  agreeMarketing: 'Y',
  agreeTerm: 'Y',
  useAlarm: 'Y',
  useMobileApp: 'N',
  deviceType: 'A',
  userRole: 'USER', // Default role
}
