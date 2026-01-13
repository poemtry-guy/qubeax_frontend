import axios, { AxiosResponse } from 'axios'
import { Company, CompaniesQueryResponse, CompanyLocation, CompanyLocationQueryResponse } from './_models'

const URL_BASE = import.meta.env.VITE_APP_API_URL
const API_URL = `${URL_BASE}/v1/info/company`

const getCompanies = (query: string): Promise<CompaniesQueryResponse> => {
  return axios
    .get(`${API_URL}?${query}`)
    .then((d: AxiosResponse<CompaniesQueryResponse>) => d.data)
}

const getCompanyById = (id: number): Promise<Company | undefined> => {
  return axios
    .get<Company>(`${API_URL}/${id}`)
    .then((response: AxiosResponse<Company>) => response.data)
}

const createCompany = (company: Company): Promise<Company | undefined> => {
  return axios
    .post(API_URL, company)
    .then((response: AxiosResponse<Company>) => response.data)
}

const updateCompany = (company: Company): Promise<Company | undefined> => {
  return axios
    .put(`${API_URL}/${company.companyId}`, company)
    .then((response: AxiosResponse<Company>) => response.data)
}

const deleteCompany = (companyId: number): Promise<void> => {
  return axios.delete(`${API_URL}/${companyId}`).then(() => { })
}

export {
  getCompanies,
  deleteCompany,
  getCompanyById,
  createCompany,
  updateCompany,
  getCompanyLocations,
  getCompanyLocationById,
  createCompanyLocation,
  updateCompanyLocation,
  deleteCompanyLocation,
}

const LOCATION_API_URL = `${URL_BASE}/v1/info/company_location`

const getCompanyLocations = (companyId: number, query?: string): Promise<CompanyLocationQueryResponse | CompanyLocation[]> => {
  return axios
    .get(`${LOCATION_API_URL}/company/${companyId}${query ? `?${query}` : ''}`)
    .then((d: AxiosResponse<CompanyLocationQueryResponse | CompanyLocation[]>) => d.data)
}

const getCompanyLocationById = (locationId: number): Promise<CompanyLocation | undefined> => {
  return axios
    .get<CompanyLocation>(`${LOCATION_API_URL}/${locationId}`)
    .then((response: AxiosResponse<CompanyLocation>) => response.data)
}

const createCompanyLocation = (location: CompanyLocation): Promise<CompanyLocation | undefined> => {
  return axios
    .post(LOCATION_API_URL, location)
    .then((response: AxiosResponse<CompanyLocation>) => response.data)
}

const updateCompanyLocation = (location: CompanyLocation): Promise<CompanyLocation | undefined> => {
  return axios
    .put(`${LOCATION_API_URL}/${location.locationId}`, location)
    .then((response: AxiosResponse<CompanyLocation>) => response.data)
}

const deleteCompanyLocation = (locationId: number): Promise<void> => {
  return axios.delete(`${LOCATION_API_URL}/${locationId}`).then(() => { })
}
