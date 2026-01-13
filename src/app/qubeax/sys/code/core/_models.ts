export interface Code {
  companyId?: number // Optional for sys_code
  grpCode: string
  code: string
  parentGrpCode?: string
  parentCode?: string
  codeNameKo: string
  codeNameEn?: string
  extVal?: string
  extVal2?: string
  extVal3?: string
  codeDesc?: string
  sortSeq: number
  useYn: 'Y' | 'N'
  systemOnly: 'Y' | 'N'
  insertDt?: string
  insertUser?: number
  updateDt?: string
  updateUser?: number
  depth?: number
  children?: Code[] // For hierarchical display
}

export type CodesQueryResponse = {
  content: Code[]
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

export const initialCode: Code = {
  grpCode: '',
  code: '',
  codeNameKo: '',
  sortSeq: 1,
  useYn: 'Y',
  systemOnly: 'N',
  depth: 0,
}
