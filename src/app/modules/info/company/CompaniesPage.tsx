import {Route, Routes, Outlet, Navigate} from 'react-router-dom'
import {PageLink, PageTitle} from '../../../../_metronic/layout/core'
import {CompaniesListWrapper} from './companies-list/CompaniesList'

const companiesBreadcrumbs: Array<PageLink> = [
  {
    title: '기본정보',
    path: '/info/company/list',
    isSeparator: false,
    isActive: false,
  },
  {
    title: '',
    path: '',
    isSeparator: true,
    isActive: false,
  },
]

const CompaniesPage = () => {
  return (
    <Routes>
      <Route element={<Outlet />}>
        <Route
          path='list'
          element={ 
            <>
              <PageTitle breadcrumbs={companiesBreadcrumbs}>회사 정보</PageTitle>
              <CompaniesListWrapper />
            </>
          }
        />
      </Route>
      <Route index element={<Navigate to='/info/company/list' />} />
    </Routes>
  )
}

export default CompaniesPage
