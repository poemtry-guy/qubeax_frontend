export type Company = {
  companyId?: number
  companyName?: string
  companyNameEn?: string
  companyType?: string
  regNo?: string
  corpNo?: string
  ceoName?: string
  bizCategory?: string
  bizType?: string
  zipcode?: string
  addrMain?: string
  addrSub?: string
  phone?: string
  fax?: string
  website?: string
  contactEmail?: string
  billEmail?: string
  deleted?: string
  expired?: string
  approval?: string
  fileLogo?: number
  fileLogoWidth?: number
  memo?: string
  insertDt?: string
  insertUser?: number
  updateDt?: string
  updateUser?: number
}

export type CompanyLocation = {
  locationId?: number
  companyId?: number
  locationName?: string
  locationType?: string
  sameHeadquarters?: string
  zipcode?: string
  addrMain?: string
  addrSub?: string
  latitude?: number
  longitude?: number
  description?: string
  insertDt?: string
  insertUser?: number
  updateDt?: string
  updateUser?: number
  contractType?: string
  supplyVoltage?: string
  calcMethod?: string
  contractPower?: number
  pricePlan?: string
  industryCode?: string
}

export type CompanyLocationQueryResponse = {
  content: CompanyLocation[]
  pageable: any
  last: boolean
  totalPages: number
  totalElements: number
  first: boolean
  numberOfElements: number
  size: number
  number: number
  sort: any
  empty: boolean
}

export type CompaniesQueryResponse = {
  content: Company[]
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

export const initialCompany: Company = {
  companyType: 'C',
  companyName: '',
  companyNameEn: '',
  regNo: '',
  corpNo: '',
  ceoName: '',
  bizCategory: '',
  bizType: '',
  zipcode: '',
  addrMain: '',
  addrSub: '',
  phone: '',
  fax: '',
  website: '',
  contactEmail: '',
  billEmail: '',
  deleted: 'N',
  expired: 'N',
  approval: 'N',
  memo: '',
}