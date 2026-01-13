import { FC, useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { PageTitle, PageLink } from '../../../../_metronic/layout/core';
import { KTCard, KTCardBody, KTIcon, KTTable, KTTableHeader } from '../../../../_metronic/helpers'
import { getCodes, createCode, updateCode, deleteCode } from './core/_requests';
import { Code } from './core/_models';
import Swal from 'sweetalert2';
import { CodeEditModal } from '../../modal/CodeEditModal';


export const CodePage: FC = () => {
    const [selectedGrpCode, setSelectedGrpCode] = useState<string>('');
    const [selectedTopCodeFilter, setSelectedTopCodeFilter] = useState<string>('');
    const [selectedTopLevelCode, setSelectedTopLevelCode] = useState<Code | null>(null);
    const [selectedMidLevelCode, setSelectedMidLevelCode] = useState<Code | null>(null);
    const [modalState, setModalState] = useState<{ show: boolean; initialData: Code | null; grpCode: string; parentGrpCode?: string; parentCode?: string; sortSeq: number; depth: number; }>({ show: false, initialData: null, grpCode: '', parentGrpCode: undefined, parentCode: undefined, sortSeq: 0, depth: 0 });

    const queryClient = useQueryClient();

    // Query for all codes to derive grpCodes for the dropdown (depth=0)
    const { data: allCodesResponse, isLoading: isLoadingGrpCodes } = useQuery({
        queryKey: ['codes', 'depth0'],
        queryFn: () => getCodes('depth=0&sort=sortSeq,asc')
    });

    const grpCodes = useMemo(() => {
        if (!allCodesResponse) return [];
        // Filter or map as needed. Since depth=0 are groups, we can just use them directly.
        return allCodesResponse.map(c => ({ grpCode: c.grpCode, codeNameKo: c.codeNameKo }));
    }, [allCodesResponse]);

    const selectedGroup = useMemo(() => {
        return allCodesResponse?.find(c => c.grpCode === selectedGrpCode);
    }, [allCodesResponse, selectedGrpCode]);

    // Query for Top-Level Codes (depth=1)
    const { data: topLevelCodes, isLoading: isLoadingTopLevel } = useQuery({
        queryKey: ['codes', selectedGroup?.grpCode, 'depth1'],
        queryFn: () => {
            const params = ['depth=1', 'sort=sortSeq,asc'];
            if (selectedGroup) {
                params.push(`parentGrpCode=${selectedGroup.grpCode}`);
                if (selectedGroup.parentCode) params.push(`parentCode=${selectedGroup.parentCode}`);
            }
            return getCodes(params.join('&'));
        },
    });

    const filteredTopLevelCodes = useMemo(() => {
        if (!selectedTopCodeFilter) return topLevelCodes;
        return topLevelCodes?.filter(c => c.code === selectedTopCodeFilter);
    }, [topLevelCodes, selectedTopCodeFilter]);

    // Query for Mid-Level Codes (depth=2, children of selected top-level code)
    const { data: midLevelCodes, isLoading: isLoadingMidLevel } = useQuery({
        queryKey: ['codes', selectedTopLevelCode?.grpCode, selectedTopLevelCode?.code, 'depth2'],
        queryFn: () => getCodes(`depth=2&parentGrpCode=${selectedTopLevelCode!.grpCode}&parentCode=${selectedTopLevelCode!.code}&sort=sortSeq,asc`),
        enabled: !!selectedTopLevelCode,
    });

    // Query for Low-Level Codes (depth=3, children of selected mid-level code)
    const { data: lowLevelCodes, isLoading: isLoadingLowLevel } = useQuery({
        queryKey: ['codes', selectedMidLevelCode?.grpCode, selectedMidLevelCode?.code, 'depth3'],
        queryFn: () => getCodes(`depth=3&parentGrpCode=${selectedMidLevelCode!.grpCode}&parentCode=${selectedMidLevelCode!.code}&sort=sortSeq,asc`),
        enabled: !!selectedMidLevelCode,
    });


    const headers = useMemo(
        () => [
            { key: 'code', value: '코드', className: 'min-w-100px', sortable: false },
            { key: 'sortSeq', value: '순번', className: 'min-w-80px', sortable: false },
            { key: 'useYn', value: '사용여부', className: 'min-w-80px', sortable: false },
            { key: '', value: '', className: 'min-w-80px', sortable: false },
        ],
        []
    )

    const handleMutationSuccess = () => {
        Swal.fire('성공', '저장되었습니다.', 'success');
        queryClient.invalidateQueries({ queryKey: ['codes'] });
        handleCloseModal();
    };

    const createMutation = useMutation({ mutationFn: createCode, onSuccess: handleMutationSuccess, onError: () => Swal.fire('오류', '생성 실패', 'error') });
    const updateMutation = useMutation({ mutationFn: updateCode, onSuccess: handleMutationSuccess, onError: () => Swal.fire('오류', '수정 실패', 'error') });
    const deleteMutation = useMutation({
        mutationFn: (code: { grpCode: string, code: string }) => deleteCode(code.grpCode, code.code),
        onSuccess: () => {
            Swal.fire('성공', '삭제되었습니다.', 'success');
            queryClient.invalidateQueries({ queryKey: ['codes'] });
        },
        onError: () => Swal.fire('오류', '삭제 실패', 'error')
    });

    const handleGrpCodeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        const value = e.target.value;
        setSelectedGrpCode(value);
        setSelectedTopCodeFilter('');
        setSelectedTopLevelCode(null);
        setSelectedMidLevelCode(null);
    }

    const handleTopCodeFilterChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        setSelectedTopCodeFilter(e.target.value);
        setSelectedTopLevelCode(null);
        setSelectedMidLevelCode(null);
    }

    const handleOpenModal = (initialData: Code | null = null, grpCode: string, parentGrpCode?: string, parentCode?: string, sortSeq: number = 1, depth: number = 1) => {
        setModalState({ show: true, initialData, grpCode, parentGrpCode, parentCode, sortSeq, depth });
    }
    const handleCloseModal = () => setModalState({ show: false, initialData: null, grpCode: '', parentGrpCode: undefined, parentCode: undefined, sortSeq: 0, depth: 0 });
    const handleSaveCode = (code: Code) => modalState.initialData ? updateMutation.mutate(code) : createMutation.mutate(code);

    const handleDeleteCode = (grpCode: string, code: string) => {
        Swal.fire({ title: '정말 삭제하시겠습니까?', text: "복구할 수 없습니다.", icon: 'warning', showCancelButton: true, confirmButtonText: '삭제', cancelButtonText: '취소' }).then(result => {
            if (result.isConfirmed) deleteMutation.mutate({ grpCode, code });
        });
    }

    const renderTable = (title: string, codes: Code[] | undefined, onAdd: () => void, onSelect: (code: Code) => void, selectedCode: Code | null, isAddDisabled: boolean) => (
        <div className="col-md-4">
            <KTCard>
                <div className='card-header'>
                    <h3 className='card-title'>{title}</h3>
                    <div className='card-toolbar'>
                        <button type='button' className='btn btn-sm btn-icon btn-primary' onClick={onAdd} disabled={isAddDisabled}>
                            <KTIcon iconName='plus' className='fs-2' />
                        </button>
                    </div>
                </div>
                <KTCardBody>
                    <div className="table-responsive">
                        <KTTable>
                            <KTTableHeader headers={headers} onSort={() => { }} />
                            <tbody className='text-gray-600 text-center border-bottom fw-bold'>
                                {codes?.map((code) => (
                                    <tr key={code.code}
                                        onClick={() => onSelect(code)}
                                        className={selectedCode?.code === code.code && selectedCode?.grpCode === code.grpCode ? 'bg-light' : ''}>
                                        <td>
                                            <div className='d-flex flex-column align-items-center'>
                                                <div className='d-flex justify-content-center flex-column'>
                                                    <span className='text-gray-800 fw-bold text-hover-primary mb-0 fs-6'>{code.codeNameKo}</span>
                                                    <span className='text-gray-400 fw-semibold d-block fs-7'>{code.code}</span>
                                                </div>
                                            </div>
                                        </td>
                                        <td>{code.sortSeq}</td>
                                        <td>
                                            <span className={`badge badge-lg badge-light-${code.useYn === 'Y' ? 'danger' : 'success'}`}>
                                                {code.useYn === 'Y' ? '사용' : '미사용'}
                                            </span>
                                        </td>
                                        <td>
                                            <button className='btn btn-icon btn-sm btn-light-primary me-2' onClick={(e) => { e.stopPropagation(); handleOpenModal(code, code.grpCode, code.parentGrpCode, code.parentCode, code.sortSeq, code.depth); }}>
                                                <KTIcon iconName='pencil' className='fs-3' />
                                            </button>
                                            <button className='btn btn-icon btn-sm btn-light-danger' onClick={(e) => { e.stopPropagation(); handleDeleteCode(code.grpCode, code.code); }}>
                                                <KTIcon iconName='trash' className='fs-3' />
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </KTTable>
                    </div>
                </KTCardBody>
            </KTCard>
        </div>
    );

    return (
        <>
            <PageTitle>코드 관리</PageTitle>

            <KTCard className='mb-5'>
                <KTCardBody className='row'>
                    <div className="col-lg-2">
                        <label className="fs-6 form-label fw-bold text-dark">그룹코드</label>
                        <select className="form-select form-select-sm form-select-solid" value={selectedGrpCode} onChange={handleGrpCodeChange} disabled={isLoadingGrpCodes}>
                            <option value="">전체</option>
                            {grpCodes?.map(g => <option key={g.grpCode} value={g.grpCode}>{g.codeNameKo}</option>)}
                        </select>
                    </div>
                    <div className="col-lg-2">
                        <label className="fs-6 form-label fw-bold text-dark">최상위코드</label>
                        <select className="form-select form-select-sm form-select-solid" value={selectedTopCodeFilter} onChange={handleTopCodeFilterChange} disabled={isLoadingGrpCodes}>
                            <option value="">전체</option>
                            {topLevelCodes?.map(c => <option key={c.code} value={c.code}>{c.codeNameKo}</option>)}
                        </select>
                    </div>
                    <div className="col-lg-8 text-end">
                        <button type='button' className='btn btn-primary btn-sm' onClick={() => handleOpenModal(null, '', undefined, undefined, 1, 0)}>
                            <KTIcon iconName='plus' className='fs-3' />
                            신규
                        </button>
                    </div>
                </KTCardBody>
            </KTCard>

            {(isLoadingTopLevel || isLoadingMidLevel || isLoadingLowLevel) && <p>Loading...</p>}

            <div className="row">
                {renderTable(
                    '최상위 코드',
                    filteredTopLevelCodes,
                    () => handleOpenModal(null, selectedGroup?.grpCode || '', selectedGroup?.grpCode, selectedGroup?.parentCode, (topLevelCodes?.length || 0) + 1, 1),
                    (code) => { setSelectedTopLevelCode(code); setSelectedMidLevelCode(null); },
                    selectedTopLevelCode,
                    !selectedGrpCode
                )}
                {renderTable(
                    `코드 (${selectedTopLevelCode?.codeNameKo || '선택 안됨'})`,
                    midLevelCodes,
                    () => handleOpenModal(null, selectedTopLevelCode!.grpCode, selectedTopLevelCode!.grpCode, selectedTopLevelCode!.code, (midLevelCodes?.length || 0) + 1, 2),
                    (code) => setSelectedMidLevelCode(code),
                    selectedMidLevelCode,
                    !selectedTopLevelCode
                )}
                {renderTable(
                    `하위 코드 (${selectedMidLevelCode?.codeNameKo || '선택 안됨'})`,
                    lowLevelCodes,
                    () => handleOpenModal(null, selectedMidLevelCode!.grpCode, selectedMidLevelCode!.grpCode, selectedMidLevelCode!.code, (lowLevelCodes?.length || 0) + 1, 3),
                    () => { },
                    null,
                    !selectedMidLevelCode
                )}
            </div>

            <CodeEditModal
                show={modalState.show}
                handleClose={handleCloseModal}
                initialData={modalState.initialData}
                grpCode={modalState.grpCode}
                parentGrpCode={modalState.parentGrpCode}
                parentCode={modalState.parentCode}
                onSave={handleSaveCode}
                sortSeq={modalState.sortSeq}
                depth={modalState.depth}
            />
        </>
    );
};


const CodePageWrapper: FC = () => {
    return (
        <>
            <PageTitle breadcrumbs={codeBreadcrumbs}>코드 관리</PageTitle>
            <CodePage />
        </>
    )
}

const codeBreadcrumbs: Array<PageLink> = [
    {
        title: '시스템 관리',
        path: '',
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

export default CodePageWrapper;