import { create } from 'zustand'
import { getCompanies } from '../qubeax/sys/company/core/_requests'
import { Company } from '../qubeax/sys/company/core/_models'

export interface BaseCompany {
    compId: number
    name: string
}

interface BaseState {
    companies: BaseCompany[]
    selectedCompId: number | ''
    loadedHierarchies: Record<number, boolean>
    setCompany: (compId: number | '') => void
    fetchCompanies: () => Promise<void>
    fetchHierarchyForCompany: (compId: number) => Promise<void>
}

export const useBaseStore = create<BaseState>((set) => ({
    companies: [],
    selectedCompId: '',
    loadedHierarchies: {},
    setCompany: (compId) => set({ selectedCompId: compId }),
    fetchCompanies: async () => {
        try {
            const response = await getCompanies('page=0&size=1000')
            if (response && response.content) {
                const mappedCompanies = response.content.map((c: Company) => ({
                    compId: c.companyId || 0,
                    name: c.companyName || ''
                }))
                set({ companies: mappedCompanies })
            }
        } catch (error) {
            console.error('Failed to fetch companies', error)
        }
    },
    fetchHierarchyForCompany: async (compId) => {
        // Placeholder as no specific endpoint was found
        console.log('fetchHierarchyForCompany called for', compId)
        set((state) => ({
            loadedHierarchies: { ...state.loadedHierarchies, [compId]: true }
        }))
    }
}))
