import { FC, useEffect, PropsWithChildren } from 'react'
import { useAuth } from './modules/auth'
import { useBaseStore } from './stores/baseStore'

export const StoreInit: FC<PropsWithChildren> = ({ children }) => {
  const { currentUser } = useAuth()
  const { fetchCompanies, fetchHierarchyForCompany } = useBaseStore()
  const companies = useBaseStore(state => state.companies)
  const loadedHierarchies = useBaseStore(state => state.loadedHierarchies)

  useEffect(() => {
    if (currentUser) {
      if (currentUser.userRole === 'ADMIN') {
        if (companies.length === 0) {
          fetchCompanies()
        }
      } else if (currentUser.companyId) {
        if (!loadedHierarchies[currentUser.companyId]) {
          fetchHierarchyForCompany(currentUser.companyId)
        }
      }
    }
  }, [currentUser, fetchCompanies, fetchHierarchyForCompany, companies.length, loadedHierarchies])

  return <>{children}</>
}
