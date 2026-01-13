import React, { useEffect, useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { PageTitle, PageLink } from '../../../../_metronic/layout/core';
import { KTCard, KTCardBody, KTIcon, KTTable, KTTableHeader } from '../../../../_metronic/helpers';
import { Pagination } from '../../../components/pagination/Pagination';
import { getModules, deleteModule } from './core/_requests';
import { SysModuleSearch, SysModule } from './core/_models';
import ModuleParamsModal from './modal/ModuleParamsModal';
import ModuleStatusModal from './modal/ModuleStatusModal';

const ModulePage: React.FC = () => {
    // State
    const [searchType, setSearchType] = useState('');
    const [searchVersion, setSearchVersion] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const [sort, setSort] = useState<{ key: string; order: 'asc' | 'desc' }>({ key: 'id', order: 'desc' });

    // Modals
    const [showUpload, setShowUpload] = useState(false);
    const [showStatus, setShowStatus] = useState(false);
    const [selectedModuleId, setSelectedModuleId] = useState<number | null>(null);

    const [modules, setModules] = useState<SysModule[]>([]);
    const [total, setTotal] = useState(0);
    const [isLoading, setIsLoading] = useState(false);


    useEffect(() => {
        loadModules();
    }, [currentPage, pageSize, sort]);

    const loadModules = async () => {
        setIsLoading(true);
        const params: SysModuleSearch = {
            page: currentPage - 1,
            size: pageSize,
            type: searchType || undefined,
            version: searchVersion || undefined,
            sort: [`${sort.key},${sort.order}`]
        };

        try {
            const response = await getModules(params);
            if (response.data && response.data.content) {
                setModules(response.data.content);
                setTotal(response.data.totalElements);
            } else {
                setModules([]);
                setTotal(0);
            }
        } catch (error) {
            console.error(error);
            // Error handling matching UserPage (silent or toast, UserPage just shows state)
        } finally {
            setIsLoading(false);
        }
    };

    const handleSearch = () => {
        setCurrentPage(1);
        loadModules();
    };

    const handleDelete = async (e: React.MouseEvent, id: number) => {
        e.stopPropagation();
        if (!confirm('정말 삭제하시겠습니까?')) return;
        try {
            await deleteModule(id);
            loadModules();
        } catch (error) {
            console.error(error);
            alert('삭제에 실패했습니다.');
        }
    };

    const handleRowClick = (id: number) => {
        setSelectedModuleId(id);
        setShowStatus(true);
    };

    const handlePageChange = (page: number) => {
        setCurrentPage(page);
    };

    const onSort = (newSort: { key: string; order: 'asc' | 'desc' }) => {
        setSort(newSort);
        setCurrentPage(1);
    }

    const headers = useMemo(
        () => [
            { key: 'id', value: 'ID', className: 'min-w-50px', sortable: true },
            { key: 'moduleType', value: '타입', className: 'min-w-100px', sortable: true },
            { key: 'verModule', value: '버전', className: 'min-w-100px', sortable: true },
            { key: 'majorUpdate', value: '메이저 업데이트', className: 'min-w-100px', sortable: false },
            { key: 'comment', value: '설명', className: 'min-w-200px', sortable: false },
            { key: 'insertDt', value: '등록일시', className: 'min-w-150px', sortable: true },
            { key: 'actions', value: '관리', className: 'min-w-100px text-center', sortable: false },
        ],
        []
    );

    return (
        <>
            <KTCard className='mb-5'>
                <KTCardBody className='d-flex justify-content-between align-items-center py-4'>
                    <div className='d-flex align-items-center gap-2'>
                        {/* Type Select */}
                        <div className='w-150px'>
                            <select
                                className='form-select form-select-sm'
                                value={searchType}
                                onChange={(e) => setSearchType(e.target.value)}
                            >
                                <option value="">전체 타입</option>
                                <option value="WORKER">WORKER (수집)</option>
                                <option value="SETUP">SETUP (설정)</option>
                            </select>
                        </div>

                        {/* Version Input */}
                        <div className='d-flex align-items-center position-relative my-1'>
                            <KTIcon iconName='magnifier' className='fs-3 position-absolute ms-2' />
                            <input
                                type='text'
                                className='form-control form-control-sm w-200px ps-10'
                                placeholder='버전 검색'
                                value={searchVersion}
                                onChange={(e) => setSearchVersion(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                            />
                        </div>

                        <button type='button' className='btn btn-outline btn-sm btn-active-light-primary' onClick={handleSearch}>
                            <KTIcon iconName='magnifier' className='fs-3' />
                            검색
                        </button>
                    </div>

                    <div className="card-toolbar">
                        <button type='button' className='btn btn-primary btn-sm' onClick={() => setShowUpload(true)}>
                            <KTIcon iconName='plus' className='fs-3' />
                            모듈 등록
                        </button>
                    </div>
                </KTCardBody>
            </KTCard>

            <KTCard>
                <KTCardBody className='py-5'>
                    <KTTable>
                        <KTTableHeader headers={headers} onSort={onSort} sort={sort} />
                        <tbody className='text-center text-gray-600 fw-bold'>
                            {isLoading ? (
                                <tr>
                                    <td colSpan={headers.length} className='text-center'>
                                        로딩 중...
                                    </td>
                                </tr>
                            ) : modules.length > 0 ? (
                                modules.map((m) => (
                                    <tr key={m.id} onClick={() => handleRowClick(m.id)} style={{ cursor: 'pointer' }}>
                                        <td>{m.id}</td>
                                        <td>{m.moduleType}</td>
                                        <td className='text-primary fw-bolder'>{m.verModule}</td>
                                        <td>
                                            <span className={`badge badge-light-${m.majorUpdate === 'Y' ? 'danger' : 'success'}`}>
                                                {m.majorUpdate === 'Y' ? 'Yes' : 'No'}
                                            </span>
                                        </td>
                                        <td className='text-start text-wrap'>{m.comment}</td>
                                        <td>{new Date(m.insertDt).toLocaleString()}</td>
                                        <td className="text-center" onClick={(e) => e.stopPropagation()}>
                                            <button
                                                className="btn btn-icon btn-bg-light btn-active-color-primary btn-sm"
                                                onClick={(e) => handleDelete(e, m.id)}
                                            >
                                                <KTIcon iconName='trash' className='fs-3' />
                                            </button>
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan={headers.length} className='text-center'>
                                        조회된 모듈이 없습니다.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </KTTable>
                    <Pagination
                        currentPage={currentPage}
                        totalPages={Math.ceil(total / pageSize)}
                        onPageChange={handlePageChange}
                    />
                </KTCardBody>
            </KTCard>

            {/* Modals */}
            <ModuleParamsModal
                show={showUpload}
                onHide={() => setShowUpload(false)}
                onSuccess={() => { loadModules(); }}
            />

            <ModuleStatusModal
                show={showStatus}
                onHide={() => setShowStatus(false)}
                moduleId={selectedModuleId}
            />
        </>
    );
};

const ModulePageWrapper: React.FC = () => {
    return (
        <>
            <PageTitle breadcrumbs={moduleBreadcrumbs}>시스템 모듈 관리</PageTitle>
            <ModulePage />
        </>
    );
};

const moduleBreadcrumbs: Array<PageLink> = [
    {
        title: '시스템 관리',
        path: '/sys',
        isSeparator: false,
        isActive: false,
    },
    {
        title: '',
        path: '',
        isSeparator: true,
        isActive: false,
    },
];

export default ModulePageWrapper;
