import { useQuery } from '@tanstack/react-query';
import { FC, useMemo, useState, useEffect } from 'react';
import { PageTitle, PageLink } from '../../../../_metronic/layout/core';
import { KTCard, KTCardBody, KTIcon, KTTable, KTTableHeader } from '../../../../_metronic/helpers';
import { EqpGateway } from './core/_models';
import { getGateways } from './core/_requests';
import { getCompanyLocations } from '../../sys/company/core/_requests';
import { CompanyLocation } from '../../sys/company/core/_models';
import { Pagination } from '../../../components/pagination/Pagination';
import { GatewayDrawer } from '../../drawer/eqp/GatewayDrawer';
import { GatewayModal } from '../../modal/GatewayModal';
import { useAuth } from '../../../modules/auth';

const GatewayPage: FC = () => {
    const { currentUser } = useAuth();
    const isAdmin = currentUser?.userRole?.includes('ADMIN');

    const [searchTerm, setSearchTerm] = useState('')
    const [companyId, setCompanyId] = useState<number | undefined>(undefined)
    const [locationId, setLocationId] = useState<number | undefined>(undefined)
    const [locations, setLocations] = useState<CompanyLocation[]>([]);
    const [unassigned, setUnassigned] = useState<string>('N')
    const [expired, setExpired] = useState<string>('')
    const [deleted, setDeleted] = useState<string>('N')
    const [status, setStatus] = useState<string>('')

    const [query, setQuery] = useState('')
    const [currentPage, setCurrentPage] = useState(1)
    const [pageSize, setPageSize] = useState(10)
    const [sort, setSort] = useState<{ key: string; order: 'asc' | 'desc' }>({ key: 'gwId', order: 'desc' });

    const [isDrawerOpen, setIsDrawerOpen] = useState(false);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingGateway, setEditingGateway] = useState<EqpGateway | undefined>(undefined);

    useEffect(() => {
        if (!isAdmin && currentUser?.companyId) {
            setCompanyId(currentUser.companyId);
        }
    }, [isAdmin, currentUser]);

    useEffect(() => {
        const fetchLocations = async () => {
            if (companyId) {
                try {
                    const response = await getCompanyLocations(companyId);
                    if (Array.isArray(response)) {
                        setLocations(response);
                    } else if (response && 'content' in response) {
                        // @ts-ignore
                        setLocations(response.content);
                    } else {
                        setLocations([]);
                    }
                } catch (e) {
                    console.error("Failed to fetch locations", e);
                    setLocations([]);
                }
            } else {
                setLocations([]);
            }
        };
        fetchLocations();
    }, [companyId]);

    const onSort = (sort: { key: string; order: 'asc' | 'desc' }) => {
        setSort(sort)
        setCurrentPage(1)
    }

    const buildQuery = () => {
        const params = new URLSearchParams();
        params.append('page', (currentPage - 1).toString());
        params.append('size', pageSize.toString());
        params.append('sort', `${sort.key},${sort.order}`);

        if (searchTerm) params.append('keyword', searchTerm);
        if (companyId) params.append('companyId', companyId.toString());
        if (locationId) params.append('locationId', locationId.toString());
        if (unassigned === 'Y') params.append('unassigned', 'Y');
        if (expired) params.append('expired', expired);
        if (deleted) params.append('deleted', deleted);
        if (status) params.append('status', status);

        return params.toString();
    }

    const { data, isLoading, isError, refetch } = useQuery({
        queryKey: ['gateways', query, currentPage, pageSize, sort, companyId, locationId, unassigned, expired, deleted, status],
        queryFn: () => getGateways(buildQuery()),
        placeholderData: (previousData) => previousData,
    })

    const gateways = useMemo(() => data?.content || [], [data])
    const totalPage = useMemo(() => data?.totalPages || 0, [data])

    const handleNew = () => {
        setEditingGateway(undefined);
        setIsDrawerOpen(true);
    }

    const handleRowClick = (gateway: EqpGateway) => {
        setEditingGateway(gateway);
        if (isAdmin) {
            setIsDrawerOpen(true);
        } else {
            setIsModalOpen(true);
        }
    }

    const headers = useMemo(
        () => [
            { key: 'gwSerial', value: 'Serial', className: 'min-w-100px', sortable: true },
            { key: 'gwName', value: '게이트웨이명', className: 'min-w-100px', sortable: true },
            { key: 'gwIp', value: 'IP', className: 'min-w-100px', sortable: true },
            { key: 'gwType', value: '타입', className: 'min-w-80px', sortable: true },
            { key: 'companyId', value: '회사ID', className: 'min-w-80px', sortable: true },
            { key: 'status', value: '상태', className: 'min-w-80px', sortable: true },
            { key: 'expired', value: '만료', className: 'min-w-80px', sortable: true },
            { key: 'insertDt', value: '등록일', className: 'min-w-100px', sortable: true },
        ],
        []
    )

    const handleSearch = () => {
        setCurrentPage(1)
        // Trigger refetch by updating query state or just relying on the other states in queryKey
        // Since we put all states in queryKey, we might not need setQuery explicitly if we use buildQuery inside queryFn directly with current states.
        // However, to avoid refetching on every keystroke of searchTerm, we usually use a separate trigger or debounce.
        // Here I'll just force refetch.
        refetch();
    }

    const handlePageChange = (page: number) => {
        setCurrentPage(page)
    }

    const handleDrawerClose = () => {
        setIsDrawerOpen(false);
        setIsModalOpen(false);
        setEditingGateway(undefined);
    }

    const handleDrawerSuccess = () => {
        handleDrawerClose();
        refetch();
    }

    return (
        <>
            <KTCard className='mb-2'>
                <KTCardBody className='py-4'>
                    <div className='d-flex flex-wrap align-items-center gap-5'>
                        <div className='d-flex align-items-center position-relative my-1'>
                            <KTIcon iconName='magnifier' className='fs-3 position-absolute ms-2' />
                            <input
                                type='text'
                                className='form-control form-control-sm w-200px ps-10'
                                placeholder='이름, Serial'
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                            />
                        </div>

                        {isAdmin && (
                            <div className='d-flex align-items-center'>
                                <label className='form-label me-2 mb-0'>회사ID:</label>
                                <input
                                    type='number'
                                    className='form-control form-control-sm w-150px'
                                    value={companyId || ''}
                                    onChange={(e) => setCompanyId(e.target.value ? Number(e.target.value) : undefined)}
                                />
                            </div>
                        )}

                        <div className='d-flex align-items-center'>
                            <label className='form-label me-2 mb-0'>위치:</label>
                            <select
                                className='form-select form-select-sm w-150px'
                                value={locationId || ''}
                                onChange={(e) => setLocationId(e.target.value ? Number(e.target.value) : undefined)}
                            >
                                <option value="">전체</option>
                                {locations.map(l => (
                                    <option key={l.locationId} value={l.locationId}>{l.locationName}</option>
                                ))}
                            </select>
                        </div>

                        {isAdmin && (
                            <div className='form-check form-check-sm form-check-custom form-check-solid'>
                                <input
                                    className='form-check-input'
                                    type='checkbox'
                                    checked={unassigned === 'Y'}
                                    onChange={(e) => setUnassigned(e.target.checked ? 'Y' : 'N')}
                                />
                                <label className='form-check-label'>미할당</label>
                            </div>
                        )}

                        <select
                            className='form-select form-select-sm w-150px'
                            value={status}
                            onChange={(e) => setStatus(e.target.value)}
                        >
                            <option value=''>상태(전체)</option>
                            <option value='Y'>활성</option>
                            <option value='N'>비활성</option>
                        </select>

                        <select
                            className='form-select form-select-sm w-150px'
                            value={expired}
                            onChange={(e) => setExpired(e.target.value)}
                        >
                            <option value=''>만료여부(전체)</option>
                            <option value='Y'>만료됨</option>
                            <option value='N'>유효함</option>
                        </select>

                        {/* <select
                            className='form-select form-select-sm w-150px'
                            value={deleted}
                            onChange={(e) => setDeleted(e.target.value)}
                        >
                            <option value=''>삭제여부(전체)</option>
                            <option value='Y'>삭제됨</option>
                            <option value='N'>미삭제</option>
                        </select> */}

                        <button type='button' className='btn btn-outline btn-sm btn-active-light-primary' onClick={handleSearch}>
                            <KTIcon iconName='magnifier' className='fs-3' />
                            검색
                        </button>

                        <div className='ms-auto'>
                            <button type='button' className='btn btn-primary btn-sm' onClick={handleNew}>
                                <KTIcon iconName='plus' className='fs-3' />
                                신규
                            </button>
                        </div>
                    </div>
                </KTCardBody>
            </KTCard>

            <KTCard>
                <KTCardBody className='py-5'>
                    <KTTable>
                        <KTTableHeader headers={headers} onSort={onSort} sort={sort} />
                        <tbody className='text-gray-600 text-center border-bottom fw-bold'>
                            {isLoading ? (
                                <tr>
                                    <td colSpan={headers.length} className='text-center'>
                                        로딩 중...
                                    </td>
                                </tr>
                            ) : isError ? (
                                <tr>
                                    <td colSpan={headers.length} className='text-center'>
                                        데이터 조회 중 오류가 발생했습니다.
                                    </td>
                                </tr>
                            ) : gateways.length > 0 ? (
                                gateways.map((gw) => (
                                    <tr key={gw.gwId} onClick={() => handleRowClick(gw)} style={{ cursor: 'pointer' }} className='hover-primary'>
                                        <td>{gw.gwSerial}</td>
                                        <td>{gw.gwName}</td>
                                        <td>{gw.gwIp}</td>
                                        <td>{gw.gwType}</td>
                                        <td>{gw.companyId}</td>
                                        <td>
                                            <span className={`badge badge-lg badge-light-${gw.status === 'Y' ? 'success' : 'danger'}`}>
                                                {gw.status === 'Y' ? '활성' : '비활성'}
                                            </span>
                                        </td>
                                        <td>
                                            <span className={`badge badge-lg badge-light-${gw.expired === 'N' ? 'success' : 'warning'}`}>
                                                {gw.expired === 'N' ? '유효' : '만료'}
                                            </span>
                                        </td>
                                        <td>{gw.insertDt?.replace('T', ' ')}</td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan={headers.length} className='text-center'>
                                        조회된 데이터가 없습니다.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </KTTable>
                    <Pagination
                        currentPage={currentPage}
                        totalPages={totalPage || 0}
                        onPageChange={handlePageChange}
                    />
                </KTCardBody>
            </KTCard>
            <GatewayDrawer isShow={isDrawerOpen} itemToEdit={editingGateway} companyId={companyId} locationId={locationId} onClose={handleDrawerClose} onSuccess={handleDrawerSuccess} />
            <GatewayModal
                show={isModalOpen}
                handleClose={handleDrawerClose}
                gateway={editingGateway ?? null}
                onSuccess={handleDrawerSuccess}
            />
        </>
    )
}

const GatewayPageWrapper: FC = () => {
    return (
        <>
            <PageTitle breadcrumbs={gatewayBreadcrumbs}>게이트웨이</PageTitle>
            <GatewayPage />
        </>
    )
}

const gatewayBreadcrumbs: Array<PageLink> = [
    {
        title: '설비정보',
        path: '/eqp',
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

export default GatewayPageWrapper
