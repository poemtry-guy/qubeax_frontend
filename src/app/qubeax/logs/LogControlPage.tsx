import { FC, useState, useEffect, useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { PageTitle, PageLink } from '../../../_metronic/layout/core'
import { KTCard, KTCardBody, KTIcon, KTTable, KTTableHeader } from '../../../_metronic/helpers'
import { Pagination } from '../../components/pagination/Pagination'
import { useAuth } from '../../modules/auth'

import { getCompanies } from '../sys/company/core/_requests'
import { Company } from '../sys/company/core/_models'

import { getLogControlHistories } from './core/_requests'

import Flatpickr from 'react-flatpickr'
import 'flatpickr/dist/flatpickr.css'
import { Korean } from 'flatpickr/dist/l10n/ko.js'
import Swal from 'sweetalert2'
import { NodeSensorSelectModal } from '../modal/NodeSensorSelectModal'
import { NodeSensorSelection } from '../components/NodeSensorSelector'

const LogControlPage: FC = () => {
    const { currentUser } = useAuth()
    const isAdmin = currentUser?.userRole?.includes('ADMIN')

    // --- Input States (controlled by UI) ---
    // Dates
    const now = new Date()
    const before7 = new Date()
    before7.setDate(now.getDate() - 7)

    const [dtStart, setDtStart] = useState<Date>(before7)
    const [dtEnd, setDtEnd] = useState<Date>(now)

    // Other Filters
    const [searchTerm, setSearchTerm] = useState('')
    const [controlType, setControlType] = useState('')
    const [selectedCompanyId, setSelectedCompanyId] = useState<number | undefined>(undefined)

    // --- Query States (used for fetching data) ---
    const [queryParams, setQueryParams] = useState({
        dtStart: before7.toISOString().split('T')[0],
        dtEnd: now.toISOString().split('T')[0],
        searchTerm: '',
        controlType: '',
        companyId: undefined as number | undefined
    })

    // Company States
    const [companies, setCompanies] = useState<Company[]>([])

    // List States
    const [currentPage, setCurrentPage] = useState(1)
    const [pageSize, setPageSize] = useState(10)
    const [sort, setSort] = useState<{ key: string; order: 'asc' | 'desc' }>({ key: 'sentDt', order: 'desc' })

    // Modal State
    const [showSelectModal, setShowSelectModal] = useState(false)
    const [selectedTargetName, setSelectedTargetName] = useState('')

    // Selection Handler
    const handleModalSelect = (selection: NodeSensorSelection) => {
        if (selection.type === 'NONE') {
            setSearchTerm('')
            setSelectedTargetName('')
            setQueryParams(prev => ({ ...prev, searchTerm: '' }))
            setCurrentPage(1)
            return
        }

        let name = ''
        if (selection.type === 'GATEWAY' && selection.item) name = selection.item.gwName
        else if (selection.type === 'NODE' && selection.item) name = selection.item.nodeName
        else if (selection.type === 'SENSOR' && selection.item) name = selection.item.sensorName
        else if (selection.type === 'CONTROL' && selection.item) name = selection.item.controlName

        if (name) {
            setSearchTerm(name)
            setSelectedTargetName(name)
            setQueryParams(prev => ({ ...prev, searchTerm: name }))
            setCurrentPage(1)
        }
    }

    const handleRemoveFilter = () => {
        setSearchTerm('')
        setSelectedTargetName('')
        setQueryParams(prev => ({ ...prev, searchTerm: '' }))
        setCurrentPage(1)
    }



    // Fetch Companies for ADMIN
    useEffect(() => {
        if (isAdmin) {
            getCompanies('').then(response => {
                setCompanies(response.content)
            }).catch(e => console.error("Failed to fetch companies", e))
        } else if (currentUser?.companyId) {
            setSelectedCompanyId(currentUser.companyId)
            // Initialize queryParams with user's companyId
            setQueryParams(prev => ({ ...prev, companyId: currentUser.companyId }))
        }
    }, [isAdmin, currentUser])

    // --- List Logic ---
    const buildQuery = () => {
        const params = new URLSearchParams()
        params.append('page', (currentPage - 1).toString())
        params.append('size', pageSize.toString())
        params.append('sort', `${sort.key},${sort.order}`)

        if (queryParams.searchTerm) params.append('keyword', queryParams.searchTerm)
        if (queryParams.controlType) params.append('controlType', queryParams.controlType)
        if (queryParams.dtStart) params.append('dtStart', queryParams.dtStart)
        if (queryParams.dtEnd) params.append('dtEnd', queryParams.dtEnd)

        const targetCompanyId = isAdmin ? queryParams.companyId : currentUser?.companyId
        if (targetCompanyId) params.append('companyId', targetCompanyId.toString())

        return params.toString()
    }

    const { data, isLoading, isError, refetch } = useQuery({
        // Depend on queryParams, not input states
        queryKey: ['logControls', currentPage, pageSize, sort, queryParams],
        queryFn: () => getLogControlHistories(buildQuery()),
        placeholderData: (prev) => prev
    })

    const logs = useMemo(() => data?.content || [], [data])
    const totalPages = useMemo(() => data?.totalPages || 0, [data])

    const handleSearch = () => {
        // Validation
        const today = new Date()
        today.setHours(23, 59, 59, 999)

        if (dtEnd > today) {
            Swal.fire({
                text: '종료일은 오늘 이후일 수 없습니다.',
                icon: 'warning',
                confirmButtonText: '확인'
            })
            return
        }

        if (dtStart > dtEnd) {
            Swal.fire({
                text: '시작일은 종료일보다 이전이어야 합니다.',
                icon: 'warning',
                confirmButtonText: '확인'
            })
            return
        }

        // Update Query Params to trigger fetch
        setQueryParams({
            dtStart: dtStart.toISOString().split('T')[0],
            dtEnd: dtEnd.toISOString().split('T')[0],
            searchTerm,
            controlType,
            companyId: selectedCompanyId
        })
        setCurrentPage(1)
    }

    const handleSort = (newSort: { key: string; order: 'asc' | 'desc' }) => {
        setSort(newSort)
        setCurrentPage(1)
    }

    const handlePageChange = (page: number) => {
        setCurrentPage(page)
    }

    const headers = [
        { key: 'gwName', value: '게이트웨이', className: 'min-w-100px', sortable: false },
        { key: 'nodeName', value: '설비(노드)', className: 'min-w-100px', sortable: false },
        { key: 'controlName', value: '제어명', className: 'min-w-100px', sortable: false },
        { key: 'controlValue', value: '값', className: 'min-w-80px', sortable: false },
        { key: 'status', value: '상태', className: 'min-w-80px', sortable: true },
        { key: 'resMsg', value: '메시지', className: 'min-w-150px', sortable: false },
        { key: 'autoId', value: '요청구분', className: 'min-w-80px', sortable: false },
        { key: 'sentDt', value: '요청일시', className: 'min-w-100px', sortable: true },
        { key: 'controlDt', value: '제어일시', className: 'min-w-100px', sortable: true },
    ]

    const getMappedValue = (val: string, setting?: string, controlType?: string) => {
        if (!setting || !controlType) return val
        if (controlType === 'SL' || controlType === 'TX') return val

        try {
            const map = JSON.parse(setting)
            if (controlType === 'SW') {
                if (map.on && String(map.on.code) === String(val)) return map.on.value
                if (map.off && String(map.off.code) === String(val)) return map.off.value
            } else if (controlType === 'DD') {
                if (Array.isArray(map.items)) {
                    const item = map.items.find((i: any) => String(i.code) === String(val))
                    if (item) return item.value
                }
            }
            return val
        } catch {
            return val
        }
    }

    const getStatusInfo = (status: string) => {
        switch (status) {
            case 'S': return { text: '제어성공', badge: 'success' }
            case 'F': return { text: '제어실패', badge: 'danger' }
            case 'R': return { text: '제어요청중', badge: 'warning' }
            case 'V': return { text: '수신완료', badge: 'primary' }
            default: return { text: status, badge: 'secondary' }
        }
    }

    return (
        <>
            <KTCard className='mb-5'>
                {/* ... existing content ... */}
                <KTCardBody className='py-4'>
                    <div className='d-flex flex-wrap align-items-center gap-5'>
                        <div className='d-flex align-items-center position-relative my-1'>
                            <KTIcon iconName='magnifier' className='fs-3 position-absolute ms-2' />
                            <input
                                type='text'
                                className='form-control form-control-sm w-200px ps-10'
                                placeholder='노드, 제어명'
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                            />
                        </div>

                        {isAdmin && (
                            <div className='d-flex align-items-center'>
                                <label className='form-label me-2 mb-0'>회사:</label>
                                <select
                                    className='form-select form-select-sm w-150px'
                                    value={selectedCompanyId || ''}
                                    onChange={(e) => {
                                        setSelectedCompanyId(Number(e.target.value))
                                    }}
                                >
                                    <option value="">선택</option>
                                    {companies.map(c => (
                                        <option key={c.companyId} value={c.companyId}>{c.companyName}</option>
                                    ))}
                                </select>
                            </div>
                        )}

                        <div className='d-flex align-items-center'>
                            <label className='form-label me-2 mb-0'>제어타입:</label>
                            <select
                                className='form-select form-select-sm w-100px'
                                value={controlType}
                                onChange={(e) => setControlType(e.target.value)}
                            >
                                <option value="">전체</option>
                                <option value="SW">스위치</option>
                                <option value="SL">슬라이드</option>
                                <option value="DD">드롭다운</option>
                                <option value="TX">텍스트</option>
                            </select>
                        </div>

                        <div className='d-flex align-items-center position-relative my-1'>
                            <label className='form-label me-2 mb-0'>기간:</label>
                            <div className='d-flex align-items-center position-relative my-1'>
                                <KTIcon iconName='calendar' className='fs-3 position-absolute ms-2' />
                                <div className='w-125px'>
                                    <Flatpickr
                                        className='form-control form-control-sm ps-10'
                                        value={dtStart}
                                        onChange={([date]) => setDtStart(date)}
                                        options={{
                                            locale: Korean,
                                            dateFormat: 'Y-m-d',
                                            maxDate: dtEnd
                                        }}
                                    />
                                </div>
                            </div>
                        </div>
                        <span>~</span>
                        <div className='d-flex align-items-center position-relative my-1'>
                            <KTIcon iconName='calendar' className='fs-3 position-absolute ms-2' />
                            <div className='w-125px'>
                                <Flatpickr
                                    className='form-control form-control-sm ps-10'
                                    value={dtEnd}
                                    onChange={([date]) => {
                                        setDtEnd(date)
                                        if (dtStart > date) {
                                            const newStart = new Date(date)
                                            newStart.setDate(date.getDate() - 1)
                                            setDtStart(newStart)
                                        }
                                    }}
                                    options={{
                                        locale: Korean,
                                        dateFormat: 'Y-m-d',
                                        minDate: dtStart,
                                        maxDate: new Date()
                                    }}
                                />
                            </div>
                        </div>

                        <button type='button' className='btn btn-outline btn-sm btn-active-light-primary' onClick={handleSearch}>
                            <KTIcon iconName='magnifier' className='fs-3' />
                            검색
                        </button>

                        <button
                            type='button'
                            className='btn btn-icon btn-sm btn-outline btn-active-light-primary'
                            onClick={() => setShowSelectModal(true)}
                            title='설비 선택'
                        >
                            <KTIcon iconName='filter' className='fs-2' />
                        </button>

                        {selectedTargetName && (
                            <button type='button' className="btn btn-sm fs-7 btn-active-light-primary btn-light-primary" onClick={handleRemoveFilter}>
                                {selectedTargetName}
                                <KTIcon iconName='cross' className='fs-5 ms-2' />
                            </button>
                        )}
                    </div>
                </KTCardBody>
            </KTCard>

            <KTCard>
                <KTCardBody className='py-5'>
                    <KTTable>
                        <KTTableHeader headers={headers} onSort={handleSort} sort={sort} />
                        <tbody className='text-gray-600 text-center border-bottom fw-bold'>
                            {isLoading ? (
                                <tr><td colSpan={headers.length}>로딩 중...</td></tr>
                            ) : logs.length === 0 ? (
                                <tr><td colSpan={headers.length}>데이터가 없습니다.</td></tr>
                            ) : (
                                logs.map((log) => {
                                    const statusInfo = getStatusInfo(log.status)
                                    return (
                                        <tr key={log.id}>
                                            <td>{log.gwName}</td>
                                            <td>{log.nodeName}</td>
                                            <td>{log.controlName}</td>
                                            <td>{getMappedValue(log.controlValue, log.setting, log.controlType)}</td>
                                            <td>
                                                <span className={`badge badge-lg badge-light-${statusInfo.badge}`}>
                                                    {statusInfo.text}
                                                </span>
                                            </td>
                                            <td>{log.resMsg}</td>
                                            <td>
                                                {log.autoId ? (
                                                    <span className='badge badge-light-primary'>자동제어</span>
                                                ) : (
                                                    <span className='badge badge-light-info'>요청제어</span>
                                                )}
                                            </td>
                                            <td>{log.sentDt?.replace('T', ' ')}</td>
                                            <td>{log.controlDt?.replace('T', ' ')}</td>
                                        </tr>
                                    )
                                })
                            )}
                        </tbody>
                    </KTTable>
                    <Pagination
                        currentPage={currentPage}
                        totalPages={totalPages}
                        onPageChange={handlePageChange}
                    />
                </KTCardBody>
            </KTCard>

            <NodeSensorSelectModal
                show={showSelectModal}
                handleClose={() => setShowSelectModal(false)}
                onSelect={handleModalSelect}
                companyId={isAdmin ? (selectedCompanyId) : currentUser?.companyId}
                displayMode={'WITH_CONTROL'}
                selectableTargets={['NODE', 'CONTROL']}
            />
        </>
    )
}

const LogControlPageWrapper: FC = () => {
    return (
        <>
            <PageTitle breadcrumbs={breadcrumbs}>제어 이력</PageTitle>
            <LogControlPage />
        </>
    )
}

const breadcrumbs: Array<PageLink> = [
    {
        title: '로그 관리',
        path: '/log/control',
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

export default LogControlPageWrapper
