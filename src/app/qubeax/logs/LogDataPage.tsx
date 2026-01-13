import { FC, useState, useEffect, useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { PageTitle, PageLink } from '../../../_metronic/layout/core'
import { KTCard, KTCardBody, KTIcon, KTTable, KTTableHeader } from '../../../_metronic/helpers'
import { Pagination } from '../../components/pagination/Pagination'
import { useAuth } from '../../modules/auth'

import { getCompanies } from '../sys/company/core/_requests'
import { Company } from '../sys/company/core/_models'

import { getLogSensorData, downloadLogSensorDataExcel } from './core/_requests'
import Swal from 'sweetalert2'

import Flatpickr from 'react-flatpickr'
import 'flatpickr/dist/flatpickr.css'
import { Korean } from 'flatpickr/dist/l10n/ko.js'
import { NodeSensorSelectModal } from '../modal/NodeSensorSelectModal'
import { NodeSensorSelection } from '../components/NodeSensorSelector'
import { EqpNode, EqpSensor } from '../eqp/map/core/_models'

const LogDataPage: FC = () => {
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
    const [selectedCompanyId, setSelectedCompanyId] = useState<number | undefined>(undefined)

    // --- Query States (used for fetching data) ---
    const [queryParams, setQueryParams] = useState({
        dtStart: before7.toISOString().split('T')[0],
        dtEnd: now.toISOString().split('T')[0],
        searchTerm: '',
        companyId: undefined as number | undefined,
        nodeIds: [] as string[],
        sensorIds: [] as string[]
    })

    // Company States
    const [companies, setCompanies] = useState<Company[]>([])

    // List States
    const [currentPage, setCurrentPage] = useState(1)
    const [pageSize, setPageSize] = useState(20)
    const [sort, setSort] = useState<{ key: string; order: 'asc' | 'desc' }>({ key: 'ts', order: 'desc' })

    // Filter State
    const [showSelectModal, setShowSelectModal] = useState(false)
    const [expanded, setExpanded] = useState(false)
    const [selectedItems, setSelectedItems] = useState<Array<{ type: 'NODE' | 'SENSOR', id: string, name: string }>>([])

    const handleModalSelect = (selection: NodeSensorSelection) => {
        if (selection.type === 'NODE' && selection.item) {
            const node = selection.item as EqpNode
            const exists = selectedItems.some(i => i.type === 'NODE' && i.id === String(node.nodeId))
            if (!exists) {
                setSelectedItems(prev => [...prev, { type: 'NODE', id: String(node.nodeId), name: node.nodeName || '' }])
            }
        } else if (selection.type === 'SENSOR' && selection.item) {
            const sensor = selection.item as EqpSensor
            const exists = selectedItems.some(i => i.type === 'SENSOR' && i.id === String(sensor.sensorId))
            if (!exists) {
                setSelectedItems(prev => [...prev, { type: 'SENSOR', id: String(sensor.sensorId), name: sensor.sensorName || '' }])
            }
        }
    }

    const handleRemoveItem = (type: 'NODE' | 'SENSOR', id: string) => {
        setSelectedItems(prev => prev.filter(i => !(i.type === type && i.id === id)))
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
        if (queryParams.dtStart) params.append('dtStart', queryParams.dtStart)
        if (queryParams.dtEnd) params.append('dtEnd', queryParams.dtEnd)

        const targetCompanyId = isAdmin ? queryParams.companyId : currentUser?.companyId
        if (targetCompanyId) params.append('companyId', targetCompanyId.toString())

        if (queryParams.nodeIds) queryParams.nodeIds.forEach(id => params.append('nodeId', id))
        if (queryParams.sensorIds) queryParams.sensorIds.forEach(id => params.append('sensorId', id))

        return params.toString()

        return params.toString()
    }

    const { data, isLoading, isError, refetch } = useQuery({
        // Depend on queryParams, not input states
        queryKey: ['logData', currentPage, pageSize, sort, queryParams],
        queryFn: () => getLogSensorData(buildQuery()),
        placeholderData: (prev) => prev
    })

    const logs = useMemo(() => data?.content || [], [data])
    const totalPages = useMemo(() => data?.totalPages || 0, [data])
    const totalElements = useMemo(() => data?.totalElements || 0, [data])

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
            companyId: selectedCompanyId,
            nodeIds: selectedItems.filter(i => i.type === 'NODE').map(i => i.id),
            sensorIds: selectedItems.filter(i => i.type === 'SENSOR').map(i => i.id)
        })
        setCurrentPage(1)
    }

    const handleDownloadExcel = async () => {
        try {
            const query = buildQuery()
            // We might want to remove pagination for excel download or backend handles it
            // Backend implementation for excel currently uses the built specifcation.
            // However, usually excel download shouldn't be paginated by page/size of view.
            // backend service logic: list = repository.findAll(spec); -> This is NOT paginated. 
            // BUT buildQuery sends page/size. 
            // The controller implementation: logSensorDataService.getSensorDataExcel(searchDto)
            // Does the searchDto include pageable? Yes if sent.
            // Does repository.findAll(spec) use pageable? No.
            // So paging params in query string will be ignored by backend for excel download. OK.

            const response = await downloadLogSensorDataExcel(query)

            // Create blob link to download
            const url = window.URL.createObjectURL(new Blob([response.data]));
            const link = document.createElement('a');
            link.href = url;

            // Extract filename from header if possible, or generate one
            const contentDisposition = response.headers['content-disposition'];
            let fileName = 'SensorLog_Download.csv';
            if (contentDisposition) {
                const fileNameMatch = contentDisposition.match(/filename="?(.+)"?/);
                if (fileNameMatch && fileNameMatch.length === 2)
                    fileName = fileNameMatch[1];
            }

            link.setAttribute('download', fileName);
            document.body.appendChild(link);
            link.click();
            link.remove();
        } catch (e) {
            console.error(e)
            Swal.fire({ text: '다운로드 실패', icon: 'error' })
        }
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
        { key: 'data', value: '데이터', className: 'min-w-300px', sortable: false },
        { key: 'ts', value: '수집일시', className: 'min-w-100px', sortable: true },
    ]

    return (
        <>
            <KTCard className='mb-5'>
                <KTCardBody className='py-4'>
                    <div className='d-flex flex-wrap align-items-center gap-5'>
                        <div className='d-flex align-items-center position-relative my-1'>
                            <KTIcon iconName='magnifier' className='fs-3 position-absolute ms-2' />
                            <input
                                type='text'
                                className='form-control form-control-sm w-200px ps-10'
                                placeholder='노드, 센서명'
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
                            className={`btn btn-sm btn-icon btn-outline btn-active-light-primary me-2`}
                            onClick={() => setExpanded(!expanded)}
                            title='상세 필터'
                        >
                            <KTIcon iconName='filter' className='fs-2' />
                        </button>

                        <button type='button' className='btn btn-sm btn-success ms-auto' onClick={handleDownloadExcel}>
                            <KTIcon iconName='file-down' className='fs-3' />
                            엑셀 다운로드
                        </button>
                    </div>

                    {expanded && (
                        <div className='d-flex flex-wrap align-items-center gap-2 mt-5 p-3 rounded bg-light border border-gray-300 border-dashed'>
                            <div className='d-flex align-items-center'>
                                <span className='fs-6 fw-bold text-gray-700 me-3'>필터 조건:</span>
                            </div>

                            {selectedItems.map((item, idx) => (
                                <span key={`${item.type}-${item.id}`} className={`badge badge-light-${item.type === 'NODE' ? 'primary' : 'success'} border border-${item.type === 'NODE' ? 'primary' : 'success'} d-flex align-items-center gap-2 p-3`}>
                                    {item.type === 'NODE' ? <KTIcon iconName='parcel' className='fs-4 text-primary me-1' /> : <KTIcon iconName='chart-line' className='fs-4 text-success me-1' />}
                                    <span className='fw-bold fs-7'>{item.name}</span>
                                    <span
                                        className='svg-icon svg-icon-5 ms-1 cursor-pointer text-hover-danger'
                                        onClick={() => handleRemoveItem(item.type, item.id)}
                                    >
                                        <KTIcon iconName='cross' className='fs-4' />
                                    </span>
                                </span>
                            ))}

                            <button
                                type='button'
                                className='btn btn-icon btn-sm btn-active-light-primary w-30px h-30px'
                                onClick={() => setShowSelectModal(true)}
                                title='조건 추가'
                            >
                                <KTIcon iconName='plus' className='fs-2' />
                            </button>
                        </div>
                    )}
                </KTCardBody>
            </KTCard >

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
                                logs.map((log, index) => {
                                    return (
                                        <tr key={`${log.logId}_${index}`}>
                                            <td>{log.gwName}</td>
                                            <td>{log.nodeName}</td>
                                            <td className='text-start ps-5'>
                                                <div className='d-grid' style={{ gridTemplateColumns: 'repeat(5, 1fr)', gap: '0.5rem' }}>
                                                    {log.items.map((item, i) => (
                                                        <div key={i} className='d-flex flex-row align-items-start rounded p-2 border border-gray-300' style={{ minWidth: 0 }}>
                                                            <span className='text-gray-600 fs-7 text-truncate w-100' title={item.sensorName}>{item.sensorName}</span>
                                                            <div className='d-flex align-items-end text-end mt-1'>
                                                                <span className='fw-bolder text-end text-primary fs-5 me-1 text-truncate'>{item.value}</span>
                                                                <span className='text-gray-500 fs-8'>{item.unit}</span>
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            </td>
                                            <td>{log.ts?.replace('T', ' ').substring(0, 19)}</td>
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
                    {/* <div className='d-flex justify-content-between align-items-center mt-3'>
                        <div className='fs-6 fw-bold text-gray-700'>
                            Total: {totalElements}
                        </div>

                    </div> */}
                </KTCardBody>
            </KTCard>

            <NodeSensorSelectModal
                show={showSelectModal}
                handleClose={() => setShowSelectModal(false)}
                onSelect={handleModalSelect}
                companyId={isAdmin ? (selectedCompanyId) : currentUser?.companyId}
                displayMode='WITH_SENSOR'
                selectableTargets={['NODE', 'SENSOR']}
            />
        </>
    )
}

const LogDataPageWrapper: FC = () => {
    return (
        <>
            <PageTitle breadcrumbs={breadcrumbs}>데이터 이력</PageTitle>
            <LogDataPage />
        </>
    )
}

const breadcrumbs: Array<PageLink> = [
    {
        title: '로그 관리',
        path: '/log/data',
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

export default LogDataPageWrapper
