export interface Menu {
  menuId: string
  menuNameKo: string
  menuNameEn?: string
  parentMenuId?: string
  menuLevel: number
  menuUrl?: string
  menuIcon?: string
  defaultRoleCode: string
  sortSeq: number
  useYn: 'Y' | 'N'
  children?: Menu[]
}

export const initialMenu: Menu = {
  menuId: '',
  menuNameKo: '',
  menuLevel: 1,
  defaultRoleCode: 'USER',
  sortSeq: 1,
  useYn: 'Y',
}
