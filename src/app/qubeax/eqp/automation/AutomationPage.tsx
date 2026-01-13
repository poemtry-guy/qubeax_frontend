
import { FC, useState, useEffect, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { PageTitle, PageLink } from '../../../../_metronic/layout/core';
import { KTCard, KTCardBody, KTIcon, KTSVG } from '../../../../_metronic/helpers';
import { EqpAutomation } from './core/_models';
import { getAutomations, deleteAutomation, updateAutomation } from './core/_requests';
import { getCompanies, getCompanyLocations } from '../../sys/company/core/_requests';
import { Company, CompanyLocation } from '../../sys/company/core/_models';
import { Pagination } from '../../../components/pagination/Pagination';
import { useAuth } from '../../../modules/auth';
import { AutoControlModal } from '../../modal/AutoControlModal';
import Swal from 'sweetalert2';


const AutomationPage: FC = () => {
    const { currentUser } = useAuth();
    const isAdmin = currentUser?.userRole?.includes('ADMIN');

    // Filter States
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedCompanyId, setSelectedCompanyId] = useState<number | undefined>(undefined);

    // Company States
    const [companies, setCompanies] = useState<Company[]>([]);

    // List States
    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize] = useState(12); // Grid 4 per row * 3 rows
    const [sort, setSort] = useState<{ key: string; order: 'asc' | 'desc' }>({ key: 'autoId', order: 'desc' });

    // Fetch Companies for ADMIN
    useEffect(() => {
        if (isAdmin) {
            getCompanies('').then(response => {
                setCompanies(response.content);
            }).catch(e => console.error("Failed to fetch companies", e));
        } else if (currentUser?.companyId) {
            setSelectedCompanyId(currentUser.companyId);
        }
    }, [isAdmin, currentUser]);


    // --- List Logic ---
    const buildQuery = () => {
        const params = new URLSearchParams();
        params.append('page', (currentPage - 1).toString());
        params.append('size', pageSize.toString());
        params.append('sort', `${sort.key},${sort.order}`);

        if (searchTerm) params.append('keyword', searchTerm);

        const targetCompanyId = isAdmin ? selectedCompanyId : currentUser?.companyId;
        if (targetCompanyId) params.append('companyId', targetCompanyId.toString());

        return params.toString();
    }

    const { data, isLoading, refetch } = useQuery({
        queryKey: ['automations', currentPage, pageSize, sort, searchTerm, selectedCompanyId],
        queryFn: () => getAutomations(buildQuery()),
        placeholderData: (prev) => prev
    });

    const automations = useMemo(() => data?.content || [], [data]);
    const totalPages = useMemo(() => data?.totalPages || 0, [data]);

    const handleSearch = () => {
        refetch();
    };

    const handlePageChange = (page: number) => {
        setCurrentPage(page);
    };

    const handleToggleActive = async (auto: EqpAutomation, e: React.MouseEvent | React.ChangeEvent) => {
        e.stopPropagation();
        const newValue = auto.isActive === 'Y' ? 'N' : 'Y';
        const actionName = newValue === 'Y' ? '시작' : '중지';

        const result = await Swal.fire({
            text: `${auto.autoName} 의 자동 실행을 ${actionName} 하시겠습니까?`,
            icon: "warning",
            showCancelButton: true,
            confirmButtonText: "확인",
            cancelButtonText: "취소"
        });

        if (result.isConfirmed) {
            try {
                if (auto.autoId) {
                    await updateAutomation(auto.autoId, { ...auto, isActive: newValue });
                    refetch();
                    Swal.fire({ text: '변경되었습니다.', icon: 'success' });
                }
            } catch (error) {
                console.error(error);
                Swal.fire({ text: '상태 변경 실패', icon: 'error' });
            }
        }
    };

    const renderSummary = (auto: EqpAutomation) => {
        let condContent: React.ReactNode = <span className="text-gray-400">조건 없음</span>;
        let actContent: React.ReactNode = <span className="text-gray-400">동작 없음</span>;

        if (auto.conditionJson) {
            try {
                const c = JSON.parse(auto.conditionJson);
                if (c.children && c.children.length > 0) {
                    condContent = (
                        <div className="d-flex flex-column">
                            {c.children.map((child: any, idx: number) => (
                                <span key={idx} className="text-truncate">
                                    {child.sensor_name} {child.operator} {child.value}
                                </span>
                            ))}
                        </div>
                    );
                }
            } catch { }
        }
        if (auto.actionJson) {
            try {
                const a = JSON.parse(auto.actionJson);
                if (Array.isArray(a) && a.length > 0) {
                    actContent = (
                        <div className="d-flex flex-column">
                            {a.map((act: any, idx: number) => (
                                <span key={idx} className="text-truncate">
                                    {act.control_name} : {act.value} ({act.delay_sec || 0}s)
                                </span>
                            ))}
                        </div>
                    );
                }
            } catch { }
        }

        return (
            <div className="text-gray-600 fs-7">
                <div className="d-flex flex-stack align-items-center mb-2">
                    <span className="fw-bold text-dark me-2">조건:</span>
                    {condContent}
                </div>
                <div className="d-flex flex-stack align-items-center mb-2">
                    <span className="fw-bold text-dark me-2">제어:</span>
                    {actContent}
                </div>
            </div>
        )
    };


    // Modal State
    const [showModal, setShowModal] = useState(false);
    const [selectedAutomation, setSelectedAutomation] = useState<EqpAutomation | undefined>(undefined);

    const openModal = (automation?: EqpAutomation) => {
        setSelectedAutomation(automation);
        setShowModal(true);
    }

    const handleCloseModal = () => {
        setShowModal(false);
        setSelectedAutomation(undefined);
    }

    const handleRefetch = () => {
        refetch();
    }

    return (
        <>
            <AutoControlModal show={showModal} handleClose={handleCloseModal} automation={selectedAutomation} refetch={handleRefetch} />

            <div className="row g-5">
                {/* Search Bar */}
                <div className="col-12">
                    <KTCard className='mb-5'>
                        <KTCardBody className='py-4'>
                            <div className='d-flex flex-wrap align-items-center gap-10'>
                                <div className='d-flex align-items-center position-relative my-1'>
                                    <KTIcon iconName='magnifier' className='fs-3 position-absolute ms-2' />
                                    <input
                                        type='text'
                                        className='form-control form-control-sm w-200px ps-10'
                                        placeholder='검색어 (규칙명, 설명)'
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
                                                setSelectedCompanyId(Number(e.target.value));
                                            }}
                                        >
                                            <option value="">선택</option>
                                            {companies.map(c => (
                                                <option key={c.companyId} value={c.companyId}>{c.companyName}</option>
                                            ))}
                                        </select>
                                    </div>
                                )}
                                <button type='button' className='btn btn-outline btn-sm btn-active-light-primary' onClick={handleSearch}>
                                    <KTIcon iconName='magnifier' className='fs-3' />
                                    검색
                                </button>
                                <div className='ms-auto'>
                                    <button type='button' className='btn btn-primary btn-sm' onClick={() => openModal()}>
                                        <KTIcon iconName='plus' className='fs-3' />
                                        자동화 규칙 생성
                                    </button>
                                </div>
                            </div>
                        </KTCardBody>
                    </KTCard>
                </div>
            </div>

            <div className='row'>
                {/* Full Width Grid List */}
                <div className="col-lg-12">
                    {/* Grid View */}
                    <div className="row g-6 g-xl-9">
                        {isLoading ? (
                            <div className="col-12 text-center">로딩 중...</div>
                        ) : automations.length === 0 ? (
                            <div className="col-12 text-center">데이터가 없습니다.</div>
                        ) : (
                            automations.map((automation) => (
                                <div className="col-md-6 col-xxl-3" key={automation.autoId}>
                                    <div className="card card-flush border-hover-primary h-100" onClick={() => openModal(automation)} style={{ cursor: 'pointer' }}>
                                        <div className="card-header border-0 pt-5">
                                            <div className="card-title m-0">
                                                <div className="symbol symbol-35px symbol-circle me-3">
                                                    <span className={`symbol-label bg-light-${automation.isActive === 'Y' ? 'primary' : 'secondary'} text-${automation.isActive === 'Y' ? 'primary' : 'secondary'}`}>
                                                        <KTIcon iconName='technology-4' className='fs-2' />
                                                    </span>
                                                </div>
                                                <div className="card-label">
                                                    {automation.autoName}
                                                    <span className="text-gray-400 fs-7 d-block mt-1">
                                                        {automation.autoId}
                                                    </span>
                                                </div>
                                            </div>
                                            <div className="card-toolbar">
                                                <div className="form-check form-switch form-check-custom form-check-solid">
                                                    <input
                                                        className="form-check-input h-20px w-30px"
                                                        type="checkbox"
                                                        checked={automation.isActive === 'Y'}
                                                        onChange={(e) => {
                                                            // We handle click/change with confirmation
                                                            // We need to prevent strict controlled component issues if we don't update state immediately,
                                                            // but here we are relying on list refetch. 
                                                            // To avoid UI flickering back, we might just let it handle in the function.
                                                            // Actually, for a controlled input in a list being updated async, it's tricky.
                                                            // It's safer to use onClick on a wrapper or handle it carefully.
                                                            // Using onClick on the input works well for preventing default if cancelled.
                                                            handleToggleActive(automation, e);
                                                        }}
                                                        // Prevent double toggle if clicking the label
                                                        onClick={(e) => e.stopPropagation()}
                                                    />
                                                </div>
                                            </div>
                                        </div>
                                        <div className="card-body p-9">
                                            {renderSummary(automation)}

                                            <div className="fs-6 fw-bold text-gray-600 mb-2">
                                                {automation.description || '설명 없음'}
                                            </div>

                                            <div className="d-flex flex-column text-gray-400 fs-7 mt-3">
                                                <div className="d-flex align-items-center py-2">
                                                    마지막 실행: {automation.lastExecDt ? new Date(automation.lastExecDt).toLocaleString() : '-'}
                                                </div>
                                            </div>
                                        </div>
                                        {/* Footer Removed */}
                                    </div>
                                </div>
                            ))
                        )}
                    </div>

                    <div className="d-flex justify-content-center mt-5">
                        <Pagination
                            currentPage={currentPage}
                            totalPages={totalPages}
                            onPageChange={handlePageChange}
                        />
                    </div>
                </div>
            </div>
        </>
    );
};

const breadcrumbs: Array<PageLink> = [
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
];

const AutomationPageWrapper: FC = () => {
    return (
        <>
            <PageTitle breadcrumbs={breadcrumbs}>자동제어설정</PageTitle>
            <AutomationPage />
        </>
    );
};

export default AutomationPageWrapper;
