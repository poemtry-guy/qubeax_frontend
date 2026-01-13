import { FC, useMemo } from 'react'
import { useAuth } from '../../modules/auth'
import { useBaseStore } from '../../stores/baseStore'

export const GlobalSelectionBar: FC = () => {
  const { currentUser } = useAuth()
  const { companies, selectedCompId, setCompany } = useBaseStore()

  const handleCompanyChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const compId = e.target.value ? Number(e.target.value) : ''
    setCompany(compId)
  }

  // Only render for ADMIN users
  if (currentUser?.userRole !== 'ADMIN') {
    return null
  }

  return (
    <div className='card mb-5'>
      <div className='card-body d-flex align-items-center py-3'>
        <div className='d-flex align-items-center'>
          <label className='form-label fw-bolder text-dark me-4 mb-0'>회사 선택:</label>
          <select
            className='form-select form-select-solid w-250px'
            value={selectedCompId}
            onChange={handleCompanyChange}
          >
            <option value=''>전체 (요약)</option>
            {companies.map((company) => (
              <option key={company.compId} value={company.compId}>
                {company.name}
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  )
}
