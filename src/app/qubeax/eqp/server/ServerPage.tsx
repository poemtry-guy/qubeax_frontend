import { useQuery } from '@tanstack/react-query';
import { FC, useMemo, useState, useEffect } from 'react';
import { PageTitle, PageLink } from '../../../../_metronic/layout/core';
import { KTCard, KTCardBody, KTIcon, KTTable, KTTableHeader } from '../../../../_metronic/helpers';
import { EqpServer } from './core/_models';
import { getServers } from './core/_requests';
import { Pagination } from '../../../components/pagination/Pagination';
import { ServerDrawer } from '../../drawer/eqp/ServerDrawer';

const ServerPage: FC = () => {
    const [searchTerm, setSearchTerm] = useState('')
    const [query, setQuery] = useState('')
    const [currentPage, setCurrentPage] = useState(1)
    const [pageSize, setPageSize] = useState(10)
    const [sort, setSort] = useState<{ key: string; order: 'asc' | 'desc' }>({ key: 'serverId', order: 'desc' });

    const [isDrawerOpen, setIsDrawerOpen] = useState(false);
    const [editingServer, setEditingServer] = useState<EqpServer | undefined>(undefined);

    const onSort = (sort: { key: string; order: 'asc' | 'desc' }) => {
        setSort(sort)
        setCurrentPage(1)
    }

    const { data, isLoading, isError, refetch } = useQuery({
        queryKey: ['servers', query, currentPage, pageSize, sort],
        queryFn: () => getServers(`page=${currentPage - 1}&size=${pageSize}&sort=${sort.key},${sort.order}&${query}`),
        placeholderData: (previousData) => previousData,
    })

    const servers = useMemo(() => data?.content || [], [data])
    const totalPage = useMemo(() => data?.totalPages || 0, [data])

    const handleNew = () => {
        setEditingServer(undefined);
        setIsDrawerOpen(true);
    }

    const handleRowClick = (server: EqpServer) => {
        setEditingServer(server);
        setIsDrawerOpen(true);
    }

    const headers = useMemo(
        () => [
            { key: 'companyName', value: '회사', className: 'min-w-100px', sortable: false },
            { key: 'serverName', value: '서버명', className: 'min-w-100px', sortable: true },
            { key: 'serverType', value: '타입', className: 'min-w-80px', sortable: true },
            { key: 'endpointUrl', value: '접속주소', className: 'min-w-150px', sortable: true },
            { key: 'port', value: '포트', className: 'min-w-80px', sortable: true },
            { key: 'isActive', value: '사용여부', className: 'min-w-80px', sortable: true },
            { key: 'insertDt', value: '등록일', className: 'min-w-100px', sortable: true },
        ],
        []
    )

    const handleSearch = () => {
        setCurrentPage(1)
        setQuery(`keyword=${searchTerm}`)
    }

    const handlePageChange = (page: number) => {
        setCurrentPage(page)
    }

    const handleDrawerClose = () => {
        setIsDrawerOpen(false);
        setEditingServer(undefined);
    }

    const handleDrawerSuccess = () => {
        handleDrawerClose();
        refetch();
    }

    return (
        <>
            <KTCard className='mb-5'>
                <KTCardBody className='d-flex justify-content-between align-items-center py-4'>
                    <div className='d-flex align-items-center'>
                        <div className='d-flex align-items-center position-relative my-1'>
                            <KTIcon iconName='magnifier' className='fs-3 position-absolute ms-2' />
                            <input
                                type='text'
                                className='form-control form-control-sm w-250px ps-10'
                                placeholder='서버명, 회사명'
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                            />
                        </div>
                        <button type='button' className='btn btn-outline btn-sm btn-active-light-primary ms-2' onClick={handleSearch}>
                            <KTIcon iconName='magnifier' className='fs-3' />
                            검색
                        </button>
                    </div>
                    <div className="card-toolbar">
                        <button type='button' className='btn btn-primary btn-sm' onClick={handleNew} id="kt_server_drawer_toggle">
                            <KTIcon iconName='plus' className='fs-3' />
                            신규
                        </button>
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
                            ) : servers.length > 0 ? (
                                servers.map((server) => (
                                    <tr key={server.serverId} onClick={() => handleRowClick(server)} style={{ cursor: 'pointer' }} className='hover-primary'>
                                        <td>{server.companyName}</td>
                                        <td>{server.serverName}</td>
                                        <td>{server.serverType}</td>
                                        <td>{server.endpointUrl}</td>
                                        <td>{server.port}</td>
                                        <td>
                                            <span className={`badge badge-lg badge-light-${server.isActive ? 'success' : 'danger'}`}>
                                                {server.isActive ? '사용' : '미사용'}
                                            </span>
                                        </td>
                                        <td>{server.insertDt?.replace('T', ' ')}</td>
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
            <ServerDrawer isShow={isDrawerOpen} itemToEdit={editingServer} onClose={handleDrawerClose} onSuccess={handleDrawerSuccess} />
        </>
    )
}

const ServerPageWrapper: FC = () => {
    return (
        <>
            <PageTitle breadcrumbs={serverBreadcrumbs}>연동서버</PageTitle>
            <ServerPage />
        </>
    )
}

const serverBreadcrumbs: Array<PageLink> = [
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

export default ServerPageWrapper
