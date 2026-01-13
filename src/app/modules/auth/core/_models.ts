export interface AuthModel {
  accessToken: string
  refreshToken?: string
}

export interface UserModel {
  userId: number
  companyId: number
  companyName?: string
  loginId: string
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
}
