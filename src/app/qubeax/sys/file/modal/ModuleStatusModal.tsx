import React, { useEffect, useState } from 'react';
import { Modal } from 'react-bootstrap';
import { SysModuleStatus } from '../core/_models';
import { getModuleStatus } from '../core/_requests';

interface Props {
    show: boolean;
    onHide: () => void;
    moduleId: number | null;
}

const ModuleStatusModal: React.FC<Props> = ({ show, onHide, moduleId }) => {
    const [statuses, setStatuses] = useState<SysModuleStatus[]>([]);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (show && moduleId) {
            loadStatus();
        } else {
            setStatuses([]);
        }
    }, [show, moduleId]);

    const loadStatus = async () => {
        if (!moduleId) return;
        setLoading(true);
        try {
            const response = await getModuleStatus(moduleId);
            setStatuses(response.data);
        } catch (error) {
            console.error(error);
            // Silent catch or toast
        } finally {
            setLoading(false);
        }
    };

    // derived lists for requirement "List incomplete gateways"
    const incomplete = statuses.filter(s => s.isRecv !== 'Y' || s.isUpdated !== 'Y');

    return (
        <Modal show={show} onHide={onHide} size="lg" centered>
            <Modal.Header closeButton>
                <Modal.Title>모듈 배포 현황</Modal.Title>
            </Modal.Header>
            <Modal.Body>
                {/* Incomplete Section */}
                <div className='mb-8'>
                    <h3 className='fw-bolder text-dark fs-5 mb-4'>미진행 게이트웨이 ({incomplete.length})</h3>
                    <div className='table-responsive'>
                        <table className='table table-row-bordered table-row-gray-100 align-middle gs-0 gy-3'>
                            <thead>
                                <tr className='fw-bold text-muted'>
                                    <th className='min-w-100px'>GW ID</th>
                                    <th className='min-w-150px'>GW Name</th>
                                    <th className='min-w-100px'>Status</th>
                                </tr>
                            </thead>
                            <tbody>
                                {incomplete.length === 0 ? (
                                    <tr><td colSpan={3} className='text-center text-muted'>모든 게이트웨이가 최신 상태입니다.</td></tr>
                                ) : (
                                    incomplete.map((s, idx) => (
                                        <tr key={idx}>
                                            <td className='text-dark fw-bold fs-6'>{s.gwId}</td>
                                            <td className='text-gray-600 fw-semibold'>{s.gwName}</td>
                                            <td>
                                                <div className='d-flex gap-2'>
                                                    {s.isRecv !== 'Y' && <span className='badge badge-light-warning'>미수신</span>}
                                                    {s.isUpdated !== 'Y' && <span className='badge badge-light-danger'>미업데이트</span>}
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

                <div className='separator separator-dashed my-5'></div>

                {/* All Status Section */}
                <div>
                    <h3 className='fw-bolder text-dark fs-5 mb-4'>전체 현황 목록</h3>
                    <div className='table-responsive' style={{ maxHeight: '400px', overflowY: 'auto' }}>
                        <table className='table table-row-bordered table-row-gray-100 align-middle gs-0 gy-3'>
                            <thead>
                                <tr className='fw-bold text-muted'>
                                    <th className='min-w-100px'>GW ID</th>
                                    <th className='min-w-150px'>GW Name</th>
                                    <th className='min-w-80px'>수신</th>
                                    <th className='min-w-150px'>수신 일시</th>
                                    <th className='min-w-80px'>업데이트</th>
                                    <th className='min-w-150px'>업데이트 일시</th>
                                </tr>
                            </thead>
                            <tbody>
                                {loading ? (
                                    <tr><td colSpan={6} className='text-center'>Loading...</td></tr>
                                ) : statuses.length === 0 ? (
                                    <tr><td colSpan={6} className='text-center text-muted'>대상 게이트웨이가 없습니다.</td></tr>
                                ) : (
                                    statuses.map((s, idx) => (
                                        <tr key={idx}>
                                            <td className='text-dark fw-bold fs-6'>{s.gwId}</td>
                                            <td className='text-gray-600 fw-semibold'>{s.gwName}</td>
                                            <td>
                                                {s.isRecv === 'Y' ? (
                                                    <span className='badge badge-light-success'>Y</span>
                                                ) : (
                                                    <span className='badge badge-light'>N</span>
                                                )}
                                            </td>
                                            <td className='text-gray-600'>{s.recvDt ? new Date(s.recvDt).toLocaleString() : '-'}</td>
                                            <td>
                                                {s.isUpdated === 'Y' ? (
                                                    <span className='badge badge-light-success'>Y</span>
                                                ) : (
                                                    <span className='badge badge-light'>N</span>
                                                )}
                                            </td>
                                            <td className='text-gray-600'>{s.updateDt ? new Date(s.updateDt).toLocaleString() : '-'}</td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </Modal.Body>
            <Modal.Footer>
                <button type='button' className='btn btn-sm btn-light' onClick={onHide}>닫기</button>
            </Modal.Footer>
        </Modal>
    );
};

export default ModuleStatusModal;
