import axios, {AxiosResponse} from 'axios'
import {ID, Response} from '../../../../../../_metronic/helpers'
import {Company, CompaniesQueryResponse} from './_models'

const URL_BASE = import.meta.env.VITE_APP_API_URL;
const API_URL = `${URL_BASE}/v1/info/comp`;

const getCompanies = (query: string): Promise<CompaniesQueryResponse> => {
  return axios
    .get(`${API_URL}?${query}`)
    .then((d: AxiosResponse<CompaniesQueryResponse>) => d.data)
}

const getCompanyById = (id: ID): Promise<Company | undefined> => {
  return axios
    .get(`${API_URL}/${id}`)
    .then((response: AxiosResponse<Response<Company>>) => response.data)
    .then((response: Response<Company>) => response.data)
}

const createCompany = (company: Company): Promise<Company | undefined> => {
  return axios
    .post(API_URL, company)
    .then((response: AxiosResponse<Response<Company>>) => response.data)
    .then((response: Response<Company>) => response.data)
}

const updateCompany = (company: Company): Promise<Company | undefined> => {
  return axios
    .put(`${API_URL}/${company.id}`, company)
    .then((response: AxiosResponse<Response<Company>>) => response.data)
    .then((response: Response<Company>) => response.data)
}

const deleteCompany = (companyId: ID): Promise<void> => {
  return axios.delete(`${API_URL}/${companyId}`).then(() => {})
}

const deleteSelectedCompanies = (companyIds: Array<ID>): Promise<void> => {
  const requests = companyIds.map((id) => axios.delete(`${API_URL}/${id}`))
  return axios.all(requests).then(() => {})
}

export {
  getCompanies,
  deleteCompany,
  deleteSelectedCompanies,
  getCompanyById,
  createCompany,
  updateCompany,
}
