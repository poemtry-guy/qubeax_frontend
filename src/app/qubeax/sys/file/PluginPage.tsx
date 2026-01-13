import React, { useEffect, useState, useMemo } from 'react';
import { PageTitle, PageLink } from '../../../../_metronic/layout/core';
import { KTCard, KTCardBody, KTIcon, KTTable, KTTableHeader } from '../../../../_metronic/helpers';
import { Pagination } from '../../../components/pagination/Pagination';
import { getCompanies } from '../company/core/_requests';
import { Company } from '../company/core/_models';
import { getPluginFiles } from './core/_requests';
import { SysPluginFileSearch, SysPluginFile } from './core/_models';
import PluginDetailModal from './modal/PluginDetailModal';

const PluginPage: React.FC = () => {
    // State
    const [searchType, setSearchType] = useState('');
    const [searchKeyword, setSearchKeyword] = useState('');
    const [selectedCompanyId, setSelectedCompanyId] = useState<number | undefined>(undefined);
    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const [sort, setSort] = useState<{ key: string; order: 'asc' | 'desc' }>({ key: 'insertDt', order: 'desc' });

    const [companies, setCompanies] = useState<Company[]>([]);

    // Modals
    const [showDetail, setShowDetail] = useState(false);
    const [selectedPluginId, setSelectedPluginId] = useState<number | null>(null);

    const [files, setFiles] = useState<SysPluginFile[]>([]);
    const [total, setTotal] = useState(0);
    const [isLoading, setIsLoading] = useState(false);

    useEffect(() => {
        loadCompanies();
    }, []);

    useEffect(() => {
        loadFiles();
    }, [currentPage, pageSize, sort, selectedCompanyId]);

    const loadCompanies = async () => {
        try {
            // Fetch minimal necessary data or all companies. Adjust page size if needed.
            const response = await getCompanies('page=0&size=1000&sort=companyName,asc');
            setCompanies(response.content);
        } catch (error) {
            console.error("Failed to load companies", error);
        }
    };

    const loadFiles = async () => {
        setIsLoading(true);
        const params: SysPluginFileSearch = {
            page: currentPage - 1,
            size: pageSize,
            companyId: selectedCompanyId,
            type: searchType || undefined,
            keyword: searchKeyword || undefined,
            sort: [`${sort.key},${sort.order}`]
        };

        try {
            const response = await getPluginFiles(params);
            if (response.data && response.data.content) {
                setFiles(response.data.content);
                setTotal(response.data.totalElements);
            } else {
                setFiles([]);
                setTotal(0);
            }
        } catch (error) {
            console.error(error);
        } finally {
            setIsLoading(false);
        }
    };

    const handleSearch = () => {
        setCurrentPage(1);
        loadFiles();
    };

    const handleRowClick = (id: number) => {
        setSelectedPluginId(id);
        setShowDetail(true);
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
            // { key: 'fileId', value: 'ID', className: 'min-w-50px', sortable: true },
            { key: 'companyName', value: '회사명', className: 'min-w-10px', sortable: true },
            { key: 'relatedName', value: '연관 대상', className: 'min-w-150px', sortable: false },
            { key: 'locationName', value: '설치 위치', className: 'min-w-150px', sortable: false },
            { key: 'relatedTable', value: '구분', className: 'min-w-100px', sortable: true },
            { key: 'originalName', value: '파일명', className: 'min-w-150px', sortable: true },
            { key: 'insertDt', value: '등록일시', className: 'min-w-150px', sortable: true },
        ],
        []
    );

    return (
        <>
            <KTCard className='mb-5'>
                <KTCardBody className='d-flex justify-content-between align-items-center py-4'>
                    <div className='d-flex align-items-center gap-2'>
                        {/* Company Select */}
                        <div className='w-200px'>
                            <select
                                className='form-select form-select-sm'
                                value={selectedCompanyId || ''}
                                onChange={(e) => {
                                    const val = e.target.value;
                                    setSelectedCompanyId(val ? Number(val) : undefined);
                                    setCurrentPage(1); // Reset to page 1 on filter change
                                }}
                            >
                                <option value="">전체 회사</option>
                                {companies.map((c) => (
                                    <option key={c.companyId} value={c.companyId}>{c.companyName}</option>
                                ))}
                            </select>
                        </div>

                        {/* Type Select */}
                        <div className='w-150px'>
                            <select
                                className='form-select form-select-sm'
                                value={searchType}
                                onChange={(e) => setSearchType(e.target.value)}
                            >
                                <option value="">전체 타입</option>
                                <option value="NODE">설비</option>
                                <option value="SERVER">서버</option>
                            </select>
                        </div>

                        {/* Keyword Input */}
                        <div className='d-flex align-items-center position-relative my-1'>
                            <KTIcon iconName='magnifier' className='fs-3 position-absolute ms-2' />
                            <input
                                type='text'
                                className='form-control form-control-sm w-200px ps-10'
                                placeholder='파일명/대상검색'
                                value={searchKeyword}
                                onChange={(e) => setSearchKeyword(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                            />
                        </div>

                        <button type='button' className='btn btn-outline btn-sm btn-active-light-primary' onClick={handleSearch}>
                            <KTIcon iconName='magnifier' className='fs-3' />
                            검색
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
                            ) : files.length > 0 ? (
                                files.map((f) => (
                                    <tr key={f.fileId} onClick={() => handleRowClick(f.fileId)} style={{ cursor: 'pointer' }}>
                                        <td>{f.companyName}</td>
                                        <td>{f.relatedName} <span className="text-muted fs-8">({f.relatedType})</span></td>
                                        <td>{f.locationName || '-'}</td>
                                        <td className='text-primary fw-bolder text-start'>{f.originalName}</td>
                                        <td>
                                            <span className={`badge badge-light-${f.relatedTable === 'eqp_node' ? 'success' : 'info'}`}>
                                                {f.relatedTable === 'eqp_node' ? 'NODE' : 'SERVER'}
                                            </span>
                                        </td>
                                        <td>{new Date(f.insertDt).toLocaleString()}</td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan={headers.length} className='text-center'>
                                        조회된 플러그인 파일이 없습니다.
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

            {/* Modal */}
            <PluginDetailModal
                show={showDetail}
                onHide={() => setShowDetail(false)}
                pluginId={selectedPluginId}
            />
        </>
    );
};

const PluginPageWrapper: React.FC = () => {
    return (
        <>
            <PageTitle breadcrumbs={pluginBreadcrumbs}>플러그인 파일 관리</PageTitle>
            <PluginPage />
        </>
    );
};

const pluginBreadcrumbs: Array<PageLink> = [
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

export default PluginPageWrapper;
