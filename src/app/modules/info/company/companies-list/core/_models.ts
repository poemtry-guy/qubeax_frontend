import {ID, Response} from '../../../../../../_metronic/helpers'

export type Company = {
  id?: ID
  compType?: string //(Y:법인, N:개인) (select 처리) - 법인여부
  name?: string // -회사명
  nameEn?: string // -회사명 영문
  regNo?: string // - 사업자번호
  corpNo?: string // - 법인번호
  owner?: string // - 대표자 명
  bizCategory?: string // - 업종
  bixType?: string // - 업태
  zipcode?: string // - 우편번호
  addr1?: string // - 주소 1
  addr2?: string // - 주소2
  phone?: string // - 전화번호
  deleted?: string // - 삭제여부 (Y/N)
  expired?: string // - 만료여부 (Y/N)
  insertUser?: number // - 작성자
  insertDt?: string // - 작성일자
}

export type CompaniesQueryResponse = Response<Array<Company>>

export const initialCompany: Company = {
  compType: 'Y',
  name: '',
  nameEn: '',
  regNo: '',
  corpNo: '',
  owner: '',
  bizCategory: '',
  bixType: '',
  zipcode: '',
  addr1: '',
  addr2: '',
  phone: '',
  deleted: 'N',
  expired: 'N',
}
