import { FC, useState, useEffect } from 'react';
import { Modal } from 'react-bootstrap';
import Swal from 'sweetalert2';
import { KTIcon, KTTable, KTCardHeader } from '../../../_metronic/helpers';
import { EqpGateway } from '../eqp/map/core/_models';
import { updateGateway } from '../eqp/map/core/_requests';
import { useAuth } from '../../modules/auth';
import { getCodes } from '../sys/code/core/_requests';
import { getCompanyLocations } from '../sys/company/core/_requests';
import { Code } from '../sys/code/core/_models';
import { CompanyLocation } from '../sys/company/core/_models';

type Props = {
    show: boolean;
    handleClose: () => void;
    gateway: EqpGateway | null;
    onSuccess?: () => void;
};

const GatewayModal: FC<Props> = ({ show, handleClose, gateway, onSuccess }) => {
    const { currentUser } = useAuth();
    const [gwName, setGwName] = useState('');
    const [locationId, setLocationId] = useState<number | undefined>(undefined);
    const [locations, setLocations] = useState<CompanyLocation[]>([]);
    const [codeMap, setCodeMap] = useState<{ [key: string]: string }>({});

    useEffect(() => {
        if (gateway) {
            setGwName(gateway.gwName || '');
            setLocationId(gateway.locationId);

            const fetchLocations = async () => {
                if (gateway.companyId) {
                    try {
                        const response = await getCompanyLocations(gateway.companyId);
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
                }
            };
            fetchLocations();


            const fetchCodes = async () => {
                try {
                    const newCodeMap: { [key: string]: string } = {};

                    // Fetch NET_TYPE codes
                    const netTypes = await getCodes('grpCode=FACILITY&parentCode=NET_TYPE');
                    netTypes.forEach((code: Code) => {
                        newCodeMap[code.code] = code.codeNameKo;
                    });

                    // Fetch SubTypes for unique netTypes in nodes
                    if (gateway.nodes) {
                        const uniqueNetTypes = Array.from(new Set(gateway.nodes.map(n => n.netType).filter(Boolean))) as string[];

                        await Promise.all(uniqueNetTypes.map(async (netType) => {
                            const subTypes = await getCodes(`grpCode=FACILITY&parentCode=${netType}`);
                            subTypes.forEach((code: Code) => {
                                newCodeMap[code.code] = code.codeNameKo;
                            });
                        }));
                    }

                    setCodeMap(prev => ({ ...prev, ...newCodeMap }));
                } catch (error) {
                    console.error("Failed to fetch codes", error);
                }
            };
            fetchCodes();
        }
    }, [gateway]);

    if (!gateway) return null;

    const handleSave = async () => {
        if (!gateway.gwId) return;
        try {
            await updateGateway({
                ...gateway,
                gwName: gwName,
                locationId: locationId
            });

            Swal.fire({
                text: '저장되었습니다.',
                icon: 'success',
                confirmButtonText: '확인',
            }).then(() => {
                if (onSuccess) onSuccess();
                handleClose();
            });
        } catch (error) {
            console.error('Failed to update gateway name:', error);
            Swal.fire({
                text: '게이트웨이 정보 수정에 실패했습니다.',
                icon: 'error',
                confirmButtonText: '확인',
            });
        }
    };

    return (
        <Modal show={show} onHide={handleClose} size='lg' centered>
            <Modal.Header closeButton>
                <Modal.Title className='d-flex align-items-center'>
                    <KTIcon iconName='router' className='bg-light-primary text-primary fs-2qx p-1 me-2' />
                    게이트웨이 상세 정보
                </Modal.Title>
            </Modal.Header>
            <Modal.Body>
                <div className='mb-15'>
                    <div className='row mb-5'>
                        <div className='col-md-4 fv-row'>
                            <label className='col-form-label fs-7 text-gray-600 fw-semibold pb-1'>설치 위치</label>
                            <select
                                className='form-select form-select-sm'
                                value={locationId || ''}
                                onChange={(e) => setLocationId(Number(e.target.value) || undefined)}
                                disabled={currentUser?.userRole !== 'MANAGER'}
                            >
                                <option value="">선택</option>
                                {locations.map(l => (
                                    <option key={l.locationId} value={l.locationId}>{l.locationName}</option>
                                ))}
                            </select>
                        </div>
                        <div className='col-md-4 fv-row'>
                            <label className='col-form-label fs-7 text-gray-600 fw-semibold pb-1'>Serial 번호</label>
                            <div className='form-control form-control-sm border-0 fs-6 fw-bold'>{gateway.gwSerial || '-'}</div>
                        </div>
                        <div className='col-md-4 fv-row'>
                            <label className='col-form-label fs-7 text-gray-600 fw-semibold pb-1'>게이트웨이 명</label>
                            <input
                                type='text'
                                className='form-control form-control-sm'
                                value={gwName}
                                onChange={(e) => setGwName(e.target.value)}
                                placeholder='게이트웨이 명 입력'
                                disabled={currentUser?.userRole !== 'MANAGER'}
                            />
                        </div>
                    </div>
                </div>

                <div className='mt-15'>
                    <h3 className='d-flex align-items-center fw-bolder text-dark fs-7 mb-5'>
                        <KTIcon iconName='fasten' className='text-primary fs-2 me-2' />연결된 Node 리스트
                        <span className="badge badge-circle badge-secondary m">{gateway.nodes?.length || 0}</span>
                    </h3>
                    {gateway.nodes && gateway.nodes.length > 0 ? (
                        <KTTable>
                            <thead>
                                <tr className='text-center fw-bold fs-7 text-gray-800 border-bottom-2 border-gray-300 bg-light'>
                                    <th className='min-w-120px rounded-start'>설비 명</th>
                                    <th className='min-w-150px'>연결설정 타입</th>
                                    <th className='min-w-120px'>연결상태</th>
                                    <th className='min-w-120px rounded-end'>연결센서</th>
                                </tr>
                            </thead>
                            <tbody className="text-gray-600 text-center border-bottom fw-bold">
                                {gateway.nodes.map((node, index) => (
                                    <tr key={index}>
                                        <td className='ps-4'>
                                            <div className='d-flex align-items-center'>
                                                <div className='d-flex justify-content-start flex-column'>
                                                    <span className='text-dark fw-bolder text-hover-primary fs-6'>
                                                        {node.nodeName}
                                                    </span>
                                                    <span className='text-muted fw-bold text-muted d-block fs-7'>
                                                        {node.nodeId}
                                                    </span>
                                                </div>
                                            </div>
                                        </td>
                                        <td>
                                            <div className='d-flex flex-column'>
                                                <span className='text-gray-800 fw-bolder fs-6'>
                                                    {codeMap[node.netType || ''] || node.netType || '-'}
                                                </span>
                                                <span className='text-muted fw-bold fs-7'>
                                                    {codeMap[node.subType || ''] || node.subType || ''}
                                                </span>
                                            </div>
                                        </td>
                                        <td>
                                            <span className={`badge badge-light-${node.status === 'Y' ? 'success' : 'danger'} fs-7 fw-bolder`}>
                                                {node.status === 'Y' ? "Active" : "Disconnect"}
                                            </span>
                                        </td>
                                        <td>
                                            <div className="d-flex flex-column">
                                                <span className="text-gray-800 fw-bolder fs-6">{node.sensors?.length || 0}</span>
                                                <div className="text-muted fs-7">
                                                    {node.sensors?.slice(0, 2).map(s => s.sensorName).join(', ')}
                                                    {(node.sensors?.length || 0) > 2 ? '...' : ''}
                                                </div>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </KTTable>
                    ) : (
                        <div className='text-center text-gray-500 py-10'>
                            연결된 Node가 없습니다.
                        </div>
                    )}
                </div>
            </Modal.Body>
            <Modal.Footer>
                {currentUser?.userRole === 'MANAGER' && (
                    <button type='button' className='btn btn-sm btn-primary' onClick={handleSave}>
                        저장
                    </button>
                )}
                <button type='button' className='btn btn-sm btn-light' onClick={handleClose}>
                    닫기
                </button>
            </Modal.Footer>
        </Modal>
    );
};

export { GatewayModal };
