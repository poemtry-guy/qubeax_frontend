import { FC, useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { KTIcon, KTTable, KTTableHeader } from '../../../../_metronic/helpers';
import { CompanyLocation } from './core/_models';
import { getCompanyLocations, createCompanyLocation, updateCompanyLocation, deleteCompanyLocation } from './core/_requests';
import { getCodes } from '../code/core/_requests';
import Swal from 'sweetalert2';
import { Modal } from 'react-bootstrap';
import DaumPostcode from 'react-daum-postcode';

type Props = {
    companyId: number;
};

const CompanyLocationList: FC<Props> = ({ companyId }) => {
    const queryClient = useQueryClient();
    const [showModal, setShowModal] = useState(false);
    const [showPostcodeModal, setShowPostcodeModal] = useState(false);
    const [currentLocation, setCurrentLocation] = useState<CompanyLocation>({});
    const [selectedIds, setSelectedIds] = useState<number[]>([]);

    const { data: locationsData, isLoading } = useQuery({
        queryKey: ['companyLocations', companyId],
        queryFn: () => getCompanyLocations(companyId),
        enabled: !!companyId,
    });

    const { data: contractTypeCodes } = useQuery({
        queryKey: ['codes', 'contractType'],
        queryFn: () => getCodes('parentGrpCode=FACILITY&parentCode=CTTYPE')
    });

    const { data: supplyVoltageCodes } = useQuery({
        queryKey: ['codes', 'supplyVoltage'],
        queryFn: () => getCodes('parentGrpCode=FACILITY&parentCode=SUPYVOL')
    });

    const { data: calcMethodCodes } = useQuery({
        queryKey: ['codes', 'calcMethod'],
        queryFn: () => getCodes('parentGrpCode=FACILITY&parentCode=CALCMTD')
    });

    const { data: pricePlanCodes } = useQuery({
        queryKey: ['codes', 'pricePlan'],
        queryFn: () => getCodes('parentGrpCode=FACILITY&parentCode=PRCPLAN')
    });

    const locations = (locationsData as any)?.content || (Array.isArray(locationsData) ? locationsData : []);

    const createMutation = useMutation({
        mutationFn: createCompanyLocation,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['companyLocations', companyId] });
            setShowModal(false);
            Swal.fire('저장되었습니다.', '', 'success');
        },
        onError: (error: any) => {
            Swal.fire('오류', error.response?.data?.message || '저장 중 오류가 발생했습니다.', 'error');
        },
    });

    const updateMutation = useMutation({
        mutationFn: updateCompanyLocation,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['companyLocations', companyId] });
            setShowModal(false);
            Swal.fire('수정되었습니다.', '', 'success');
        },
        onError: (error: any) => {
            Swal.fire('오류', error.response?.data?.message || '수정 중 오류가 발생했습니다.', 'error');
        },
    });

    const deleteMutation = useMutation({
        mutationFn: deleteCompanyLocation,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['companyLocations', companyId] });
        },
        onError: (error: any) => {
            Swal.fire('오류', error.response?.data?.message || '삭제 중 오류가 발생했습니다.', 'error');
        },
    });

    const handleAdd = () => {
        setCurrentLocation({ companyId, sameHeadquarters: 'Y' });
        setShowModal(true);
    };

    const handleEdit = (location: CompanyLocation) => {
        setCurrentLocation({ ...location });
        setShowModal(true);
    };

    const handleDeleteSelected = async () => {
        if (selectedIds.length === 0) return;

        const result = await Swal.fire({
            title: '삭제 확인',
            text: '선택한 항목을 삭제하시겠습니까?',
            icon: 'warning',
            showCancelButton: true,
            confirmButtonText: '삭제',
            cancelButtonText: '취소',
        });

        if (result.isConfirmed) {
            for (const id of selectedIds) {
                await deleteMutation.mutateAsync(id);
            }
            setSelectedIds([]);
            Swal.fire('삭제되었습니다.', '', 'success');
        }
    };

    const handleSave = () => {
        if (!currentLocation.locationName) {
            Swal.fire('필수 입력 누락', '위치명은 필수입니다.', 'warning');
            return;
        }

        if (currentLocation.sameHeadquarters !== 'Y' && !currentLocation.addrMain) {
            Swal.fire('필수 입력 누락', '주소는 필수입니다.', 'warning');
            return;
        }

        if (currentLocation.locationId) {
            updateMutation.mutate(currentLocation);
        } else {
            createMutation.mutate(currentLocation);
        }
    };

    const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.checked) {
            setSelectedIds(locations.map((l: CompanyLocation) => l.locationId!));
        } else {
            setSelectedIds([]);
        }
    };

    const handleSelectRow = (id: number) => {
        if (selectedIds.includes(id)) {
            setSelectedIds(selectedIds.filter((i) => i !== id));
        } else {
            setSelectedIds([...selectedIds, id]);
        }
    };

    const handlePostcodeComplete = (data: any) => {
        let fullAddress = data.address;
        let extraAddress = '';

        console.log(data);

        if (data.addressType === 'R') {
            if (data.bname !== '') {
                extraAddress += data.bname;
            }
            if (data.buildingName !== '') {
                extraAddress += (extraAddress !== '' ? `, ${data.buildingName}` : data.buildingName);
            }
            fullAddress += (extraAddress !== '' ? ` (${extraAddress})` : '');
        }

        setCurrentLocation({
            ...currentLocation,
            zipcode: data.zonecode,
            addrMain: fullAddress,
            addrSub: '',
        });
        setShowPostcodeModal(false);
    };

    const headers = [
        { key: 'selection', value: '', className: 'w-25px', sortable: false },
        { key: 'locationName', value: '위치명', className: 'min-w-100px', sortable: true },
        // { key: 'locationType', value: '유형', className: 'min-w-100px', sortable: true },
        { key: 'addrMain', value: '주소', className: 'min-w-200px', sortable: true },
        { key: 'description', value: '설명', className: 'min-w-100px', sortable: false },
    ];

    return (
        <div className='mt-5'>
            <div className='d-flex justify-content-between align-items-center mb-4'>
                <h4 className='fw-bold m-0'>작업장 위치 목록</h4>
                <div>
                    <button className='btn btn-sm btn-primary' onClick={handleAdd}>
                        <KTIcon iconName='plus' className='fs-3' /> 추가
                    </button>
                    {selectedIds.length > 0 && (
                        <button className='btn btn-sm btn-danger ms-2' onClick={handleDeleteSelected}>
                            <KTIcon iconName='trash' className='fs-3' /> 삭제
                        </button>
                    )}
                </div>
            </div>

            <KTTable>
                <KTTableHeader
                    headers={headers}
                    sort={{ key: '', order: 'asc' }} // Sorting logic can be added later if needed
                    onSort={() => { }}
                />
                <tbody className='text-gray-600 text-center border-bottom fw-bold'>
                    {isLoading ? (
                        <tr><td colSpan={5} className='text-center'>Loading...</td></tr>
                    ) : locations.length === 0 ? (
                        <tr><td colSpan={5} className='text-center'>데이터가 없습니다.</td></tr>
                    ) : (
                        locations.map((loc: CompanyLocation) => (
                            <tr key={loc.locationId}>
                                <td>
                                    <div className='form-check form-check-sm form-check-custom form-check-solid ms-4'>
                                        <input
                                            className='form-check-input'
                                            type='checkbox'
                                            checked={selectedIds.includes(loc.locationId!)}
                                            onChange={() => handleSelectRow(loc.locationId!)}
                                        />
                                    </div>
                                </td>
                                <td className='cursor-pointer text-hover-primary' onClick={() => handleEdit(loc)}>
                                    {loc.locationName}
                                </td>
                                {/* <td>{loc.locationType}</td> */}
                                <td className='text-start'>{loc.addrMain}</td>
                                <td className='text-start'>{loc.description}</td>
                            </tr>
                        ))
                    )}
                </tbody>
            </KTTable>

            <div className={`modal fade ${showModal ? 'show d-block' : ''}`} tabIndex={-1} style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
                <div className="modal-dialog modal-lg">
                    <div className="modal-content">
                        <div className="modal-header">
                            <h5 className="modal-title">{currentLocation.locationId ? '위치 수정' : '위치 추가'}</h5>
                            <button type="button" className="btn-close" onClick={() => setShowModal(false)}></button>
                        </div>
                        <div className="modal-body">
                            <div className='row mb-2 d-flex align-items-center'>
                                <label className='col-lg-2 col-form-label required fw-bold fs-6'>위치명</label>
                                <div className='col-lg-10 fv-row'>
                                    <input
                                        type='text'
                                        className='form-control form-control-sm'
                                        value={currentLocation.locationName || ''}
                                        onChange={(e) => setCurrentLocation({ ...currentLocation, locationName: e.target.value })}
                                    />
                                </div>
                            </div>
                            <div className='row mb-2 d-flex align-items-center'>
                                <label className='col-lg-2 col-form-label fw-bold fs-6'>본점과 동일</label>
                                <div className='col-lg-10 fv-row d-flex align-items-center'>
                                    <div className='form-check form-switch form-check-custom form-check-solid'>
                                        <input
                                            className='form-check-input'
                                            type='checkbox'
                                            id='sameHeadquartersSwitch'
                                            checked={currentLocation.sameHeadquarters === 'Y'}
                                            onChange={(e) => setCurrentLocation({ ...currentLocation, sameHeadquarters: e.target.checked ? 'Y' : 'N' })}
                                        />
                                        <label className='form-check-label' htmlFor='sameHeadquartersSwitch'>
                                            {currentLocation.sameHeadquarters === 'Y' ? '예' : '아니오'}
                                        </label>
                                    </div>
                                </div>
                            </div>
                            {currentLocation.sameHeadquarters !== 'Y' && (
                                <>
                                    <div className='row mb-2 d-flex align-items-center'>
                                        <label className='col-lg-2 col-form-label required fw-bold fs-6'>우편번호</label>
                                        <div className='col-lg-4 fv-row'>
                                            <div className='input-group'>
                                                <input
                                                    type='text'
                                                    className='form-control form-control-sm form-control-solid'
                                                    placeholder='우편번호'
                                                    value={currentLocation.zipcode || ''}
                                                    readOnly
                                                />
                                                <button className='btn btn-sm btn-white px-3' type='button' onClick={() => setShowPostcodeModal(true)}>
                                                    <KTIcon iconName='magnifier' className='fs-3' />
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                    <div className='row mb-2 d-flex align-items-center'>
                                        <label className='col-lg-2 col-form-label required fw-bold fs-6'>주소</label>
                                        <div className='col-lg-10 fv-row'>
                                            <input
                                                type='text'
                                                className='form-control form-control-sm form-control-solid mb-2'
                                                placeholder='기본주소'
                                                value={currentLocation.addrMain || ''}
                                                readOnly
                                            />
                                        </div>
                                    </div>
                                    <div className='row mb-2 d-flex align-items-center'>
                                        <label className='col-lg-2 col-form-label fw-bold fs-6'>상세주소</label>
                                        <div className='col-lg-10 fv-row'>
                                            <input
                                                type='text'
                                                className='form-control form-control-sm'
                                                placeholder='상세주소'
                                                value={currentLocation.addrSub || ''}
                                                onChange={(e) => setCurrentLocation({ ...currentLocation, addrSub: e.target.value })}
                                            />
                                        </div>
                                    </div>
                                </>
                            )}

                            <div className='row mb-2 d-flex align-items-center'>
                                <label className='col-lg-2 col-form-label fw-bold fs-6'>설명</label>
                                <div className='col-lg-10 fv-row'>
                                    <textarea
                                        className='form-control form-control-sm'
                                        rows={3}
                                        value={currentLocation.description || ''}
                                        onChange={(e) => setCurrentLocation({ ...currentLocation, description: e.target.value })}
                                    />
                                </div>
                            </div>

                            <div className='separator my-5'></div>
                            <h5 className='fw-bold mt-5 mb-3'>전력 공급 계약 정보</h5>
                            <div className='row mb-2 d-flex align-items-center'>
                                <label className='col-lg-2 col-form-label fw-bold fs-6'>계약종별</label>
                                <div className='col-lg-4 fv-row'>
                                    <select
                                        className='form-select form-select-sm'
                                        value={currentLocation.contractType || ''}
                                        onChange={(e) => setCurrentLocation({ ...currentLocation, contractType: e.target.value })}
                                    >
                                        <option value="">선택</option>
                                        {contractTypeCodes?.map((code: any) => (
                                            <option key={code.code} value={code.code}>{code.codeNameKo}</option>
                                        ))}
                                    </select>
                                </div>
                                <label className='col-lg-2 col-form-label fw-bold fs-6'>공급전압</label>
                                <div className='col-lg-4 fv-row'>
                                    <select
                                        className='form-select form-select-sm'
                                        value={currentLocation.supplyVoltage || ''}
                                        onChange={(e) => setCurrentLocation({ ...currentLocation, supplyVoltage: e.target.value })}
                                    >
                                        <option value="">선택</option>
                                        {supplyVoltageCodes?.map((code: any) => (
                                            <option key={code.code} value={code.code}>{code.codeNameKo}</option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            <div className='row mb-2 d-flex align-items-center'>
                                <label className='col-lg-2 col-form-label fw-bold fs-6'>산정방식</label>
                                <div className='col-lg-4 fv-row'>
                                    <select
                                        className='form-select form-select-sm'
                                        value={currentLocation.calcMethod || ''}
                                        onChange={(e) => setCurrentLocation({ ...currentLocation, calcMethod: e.target.value })}
                                    >
                                        <option value="">선택</option>
                                        {calcMethodCodes?.map((code: any) => (
                                            <option key={code.code} value={code.code}>{code.codeNameKo}</option>
                                        ))}
                                    </select>
                                </div>
                                <label className='col-lg-2 col-form-label fw-bold fs-6'>계약전력값(kW)</label>
                                <div className='col-lg-4 fv-row'>
                                    <input
                                        type='number'
                                        className='form-control form-control-sm'
                                        value={currentLocation.contractPower || 0}
                                        onChange={(e) => setCurrentLocation({ ...currentLocation, contractPower: parseInt(e.target.value) || 0 })}
                                        placeholder='계약전력값'
                                    />
                                </div>
                            </div>

                            <div className='row mb-2 d-flex align-items-center'>
                                <label className='col-lg-2 col-form-label fw-bold fs-6'>선택요금</label>
                                <div className='col-lg-4 fv-row'>
                                    <select
                                        className='form-select form-select-sm'
                                        value={currentLocation.pricePlan || ''}
                                        onChange={(e) => setCurrentLocation({ ...currentLocation, pricePlan: e.target.value })}
                                    >
                                        <option value="">선택</option>
                                        {pricePlanCodes?.map((code: any) => (
                                            <option key={code.code} value={code.code}>{code.codeNameKo}</option>
                                        ))}
                                    </select>
                                </div>
                                <label className='col-lg-2 col-form-label fw-bold fs-6'>업종분류코드</label>
                                <div className='col-lg-4 fv-row'>
                                    <input
                                        type='text'
                                        className='form-control form-control-sm'
                                        value={currentLocation.industryCode || ''}
                                        onChange={(e) => setCurrentLocation({ ...currentLocation, industryCode: e.target.value })}
                                        placeholder='업종분류코드 (5자리)'
                                    />
                                </div>
                            </div>
                        </div>
                        <div className="modal-footer">
                            <button type='button' className='btn btn-sm btn-primary' onClick={handleSave}>저장</button>
                            <button type='button' className='btn btn-sm btn-secondary' onClick={() => setShowModal(false)}>닫기</button>
                        </div>
                    </div>
                </div>
            </div>

            <Modal show={showPostcodeModal} onHide={() => setShowPostcodeModal(false)} size='lg' centered>
                <Modal.Header closeButton>
                    <Modal.Title>우편번호 검색</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    <DaumPostcode onComplete={handlePostcodeComplete} />
                </Modal.Body>
            </Modal>
        </div >
    );
};

export default CompanyLocationList;
