import { FC, useState, useEffect, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { PageTitle, PageLink } from '../../../../_metronic/layout/core';
import { KTCard, KTCardBody, KTIcon, KTTable, KTTableHeader } from '../../../../_metronic/helpers';
import { EqpGateway, EqpNode, EqpSensor, EqpSensorThreshold } from './core/_models';
import { getGateways, getThresholds, deleteThreshold } from './core/_requests';
import { NodeSensorSelector, NodeSensorSelection } from '../../components/NodeSensorSelector';
import { getCompanies, getCompanyLocations } from '../../sys/company/core/_requests';
import { Company, CompanyLocation } from '../../sys/company/core/_models';
import { Pagination } from '../../../components/pagination/Pagination';
import { ThresholdModal } from '../../modal/ThresholdModal';
import { useAuth } from '../../../modules/auth';
import Swal from 'sweetalert2';

const ThresholdPage: FC = () => {
    const { currentUser } = useAuth();
    const isAdmin = currentUser?.userRole?.includes('ADMIN');

    // Filter States
    const [searchTerm, setSearchTerm] = useState('');
    const [locationId, setLocationId] = useState<number | undefined>(undefined);

    // Company & Location States
    const [companies, setCompanies] = useState<Company[]>([]);
    const [selectedCompanyId, setSelectedCompanyId] = useState<number | undefined>(undefined);
    const [locations, setLocations] = useState<CompanyLocation[]>([]);

    // Tree States
    const [gateways, setGateways] = useState<EqpGateway[]>([]);
    const [expandedGateways, setExpandedGateways] = useState<string[]>([]);
    const [expandedNodes, setExpandedNodes] = useState<string[]>([]);
    const [selectedSensor, setSelectedSensor] = useState<EqpSensor | undefined>(undefined);

    // List States
    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const [sort, setSort] = useState<{ key: string; order: 'asc' | 'desc' }>({ key: 'thresholdId', order: 'desc' });

    // Modal States
    const [showModal, setShowModal] = useState(false);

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

    // Fetch Locations when Company changes
    useEffect(() => {
        const fetchLocations = async () => {
            const targetCompanyId = isAdmin ? selectedCompanyId : currentUser?.companyId;
            if (targetCompanyId) {
                try {
                    const response = await getCompanyLocations(targetCompanyId);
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
    }, [selectedCompanyId, isAdmin, currentUser]);

    // --- Tree Selection Handler ---
    const handleTreeSelect = (selection: NodeSensorSelection) => {
        if (selection.type === 'NONE') {
            setSelectedSensor(undefined);
            setCurrentPage(1);
            return;
        }
        if (selection.type === 'SENSOR' && selection.item) {
            setSelectedSensor(selection.item as EqpSensor);
            setCurrentPage(1);
        }
    };

    // --- List Logic ---
    const buildQuery = () => {
        const params = new URLSearchParams();
        params.append('page', (currentPage - 1).toString());
        params.append('size', pageSize.toString());
        params.append('sort', `${sort.key},${sort.order}`);

        if (selectedSensor?.sensorId) {
            params.append('sensorId', selectedSensor.sensorId);
        }

        // Always append company ID if present
        const targetCompanyId = isAdmin ? selectedCompanyId : currentUser?.companyId;
        if (targetCompanyId) params.append('companyId', targetCompanyId.toString());

        if (locationId) params.append('locationId', locationId.toString());

        return params.toString();
    }

    const { data, isLoading, isError, refetch } = useQuery({
        queryKey: ['thresholds', currentPage, pageSize, sort, selectedSensor?.sensorId, locationId, selectedCompanyId],
        queryFn: () => getThresholds(buildQuery()),
        placeholderData: (prev) => prev
    });

    const thresholds = useMemo(() => data?.content || [], [data]);
    const totalPages = useMemo(() => data?.totalPages || 0, [data]);

    const handleSearch = () => {
        refetch();
    };

    const handleSort = (newSort: { key: string; order: 'asc' | 'desc' }) => {
        setSort(newSort);
        setCurrentPage(1);
    };

    const handlePageChange = (page: number) => {
        setCurrentPage(page);
    };

    const handleCloseModal = () => {
        setShowModal(false);
        refetch(); // Refresh list after edit/add
    };

    const handleEditRow = (threshold: EqpSensorThreshold) => {
        if (threshold.sensorId) {
            const partialSensor: EqpSensor = {
                sensorId: threshold.sensorId,
                sensorName: threshold.sensorName
            };
            setSelectedSensor(partialSensor as EqpSensor);
            setShowModal(true);
        }
    };

    const handleDeleteRow = async (id: number) => {
        const result = await Swal.fire({
            text: "정말로 삭제하시겠습니까?",
            icon: "warning",
            showCancelButton: true,
            confirmButtonText: "삭제",
            cancelButtonText: "취소"
        });

        if (result.isConfirmed) {
            try {
                await deleteThreshold(id);
                refetch();
            } catch (error) {
                console.error(error);
                Swal.fire({ text: '삭제 실패', icon: 'error' });
            }
        }
    };

    const headers = [
        { key: 'sensorName', value: '센서명', className: 'min-w-100px', sortable: true },
        { key: 'thresholdName', value: '임계치명', className: 'min-w-100px', sortable: true },
        { key: 'ruleType', value: '규칙', className: 'min-w-80px', sortable: true },
        { key: 'condition', value: '조건', className: 'min-w-80px', sortable: false },
        { key: 'paramLevel', value: '레벨', className: 'min-w-60px', sortable: true },
        { key: 'message', value: '메시지', className: 'min-w-150px', sortable: false },
        { key: 'actions', value: '동작', className: 'min-w-100px', sortable: false },
    ];

    return (
        <>
            <div className="row g-5">
                {/* Search Bar (Full Width) */}
                <div className="col-12">
                    <KTCard className='mb-2'>
                        <KTCardBody className='py-4'>
                            <div className='d-flex flex-wrap align-items-center gap-10'>
                                <div className='d-flex align-items-center position-relative my-1'>
                                    <KTIcon iconName='magnifier' className='fs-3 position-absolute ms-2' />
                                    <input
                                        type='text'
                                        className='form-control form-control-sm w-200px ps-10'
                                        placeholder='노드, 센서명'
                                        value={searchTerm}
                                        onChange={(e) => setSearchTerm(e.target.value)}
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
                                                setLocationId(undefined); // Reset location when company changes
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
                                <button type='button' className='btn btn-outline btn-sm btn-active-light-primary' onClick={handleSearch}>
                                    <KTIcon iconName='magnifier' className='fs-3' />
                                    검색
                                </button>
                                {selectedSensor && (
                                    <div className='ms-auto'>
                                        <button type='button' className='btn btn-primary btn-sm' onClick={() => setShowModal(true)}>
                                            <KTIcon iconName='plus' className='fs-3' />
                                            임계치 설정
                                        </button>
                                    </div>
                                )}
                            </div>
                        </KTCardBody>
                    </KTCard>
                </div>
            </div>
            <div className='row'>
                {/* Left Tree */}
                <div className="col-lg-3">
                    <NodeSensorSelector
                        companyId={isAdmin ? selectedCompanyId : currentUser?.companyId}
                        locationId={locationId}
                        searchTerm={searchTerm}
                        displayMode='WITH_SENSOR'
                        selectableTargets={['SENSOR']}
                        onSelect={handleTreeSelect}
                        selectedId={selectedSensor?.sensorId}
                    />
                </div>

                {/* Right List */}
                <div className="col-lg-9">
                    <KTCard>
                        <KTCardBody className='py-5'>
                            <KTTable>
                                <KTTableHeader headers={headers} onSort={handleSort} sort={sort} />
                                <tbody className='text-gray-600 text-center border-bottom fw-bold'>
                                    {isLoading ? (
                                        <tr><td colSpan={7}>로딩 중...</td></tr>
                                    ) : thresholds.length === 0 ? (
                                        <tr><td colSpan={7}>데이터가 없습니다.</td></tr>
                                    ) : (
                                        thresholds.map((t, i) => (
                                            <tr key={i} className='hover-primary'>
                                                <td>{t.sensorName}</td>
                                                <td>{t.thresholdName}</td>
                                                <td>{t.ruleType}</td>
                                                <td>
                                                    {t.ruleType === 'BETWEEN' ? `${t.valMin} ~ ${t.valMax}` :
                                                        t.ruleType === 'CHANGE_RATE' ? `${t.changeRate}%` :
                                                            t.ruleType === 'EQUAL' ? `= ${t.valMin}` :
                                                                t.ruleType === 'OVER' ? `> ${t.valMin}` :
                                                                    `< ${t.valMin}`}
                                                </td>
                                                <td>
                                                    <span className={`badge badge-light-${t.paramLevel === 'INFO' ? 'info' : t.paramLevel === 'WARN' ? 'warning' : 'danger'}`}>
                                                        {t.paramLevel}
                                                    </span>
                                                </td>
                                                <td className="text-start">{t.message}</td>
                                                <td>
                                                    <button className="btn btn-icon btn-sm btn-light-primary me-1" onClick={() => handleEditRow(t)}>
                                                        <KTIcon iconName='pencil' className='fs-3' />
                                                    </button>
                                                    <button className="btn btn-icon btn-sm btn-light-danger" onClick={() => t.thresholdId && handleDeleteRow(t.thresholdId)}>
                                                        <KTIcon iconName='trash' className='fs-3' />
                                                    </button>
                                                </td>
                                            </tr>
                                        ))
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
                </div>
            </div>

            <ThresholdModal
                show={showModal}
                handleClose={handleCloseModal}
                sensor={selectedSensor}
            />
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

const ThresholdPageWrapper: FC = () => {
    return (
        <>
            <PageTitle breadcrumbs={breadcrumbs}>임계치 설정</PageTitle>
            <ThresholdPage />
        </>
    );
};

export default ThresholdPageWrapper;
