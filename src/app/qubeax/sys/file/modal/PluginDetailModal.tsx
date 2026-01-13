import React, { useEffect, useState, useMemo } from 'react';
import { Modal } from 'react-bootstrap';
import { KTIcon, KTTable, KTTableHeader } from '../../../../../_metronic/helpers';
import { SysPluginFileDetail, SysPluginFile } from '../core/_models';
import { getPluginFile, downloadPluginFile } from '../core/_requests';

interface Props {
    show: boolean;
    onHide: () => void;
    pluginId: number | null;
}

const PluginDetailModal: React.FC<Props> = ({ show, onHide, pluginId }) => {
    const [detail, setDetail] = useState<SysPluginFileDetail | null>(null);
    const [isLoading, setIsLoading] = useState(false);

    useEffect(() => {
        if (show && pluginId) {
            loadDetail(pluginId);
        } else {
            setDetail(null);
        }
    }, [show, pluginId]);

    const loadDetail = async (id: number) => {
        setIsLoading(true);
        try {
            const response = await getPluginFile(id);
            setDetail(response.data);
        } catch (error) {
            console.error('Failed to load plugin detail', error);
            // Optionally add toast or alert
        } finally {
            setIsLoading(false);
        }
    };

    const downloadFile = async (id: number, fileName: string) => {
        try {
            const response = await downloadPluginFile(id);
            const blob = new Blob([response.data], { type: response.headers['content-type'] });
            const downloadUrl = window.URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = downloadUrl;
            link.download = fileName;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            window.URL.revokeObjectURL(downloadUrl);
        } catch (e) {
            console.error(e);
            alert('다운로드 실패');
        }
    }

    const historyHeaders = useMemo(() => [
        { key: 'insertDt', value: '등록일시', className: 'min-w-150px' },
        { key: 'originalName', value: '파일명', className: 'min-w-200px' },
        { key: 'fileSize', value: '크기', className: 'min-w-100px' },
        { key: 'download', value: '다운로드', className: 'min-w-100px' },
    ], []);

    return (
        <Modal show={show} onHide={onHide} size="lg">
            <Modal.Header closeButton>
                <Modal.Title>플러그인 파일 상세</Modal.Title>
            </Modal.Header>
            <Modal.Body>
                {isLoading ? (
                    <div className="text-center py-5">로딩 중...</div>
                ) : detail ? (
                    <div>
                        <div className="mb-10">
                            <h5 className="mb-3">기본 정보</h5>
                            <table className="table table-bordered">
                                <tbody>
                                    <tr>
                                        <th className="bg-light">회사명</th>
                                        <td>{detail.companyName || '-'}</td>
                                    </tr>
                                    <tr>
                                        <th className="bg-light w-25">대상 설비/서버</th>
                                        <td>{detail.relatedName} ({detail.relatedType})</td>
                                    </tr>
                                    <tr>
                                        <th className="bg-light">위치</th>
                                        <td>{detail.locationName || '-'}</td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>

                        <div>
                            <h5 className="mb-5">변경 이력</h5>
                            <div className="table-responsive" style={{ maxHeight: '300px', overflowY: 'auto' }}>
                                <KTTable>
                                    <KTTableHeader headers={historyHeaders} onSort={function (sort: { key: string; order: 'asc' | 'desc'; }): void {
                                        throw new Error('Function not implemented.');
                                    }} />
                                    <tbody className='text-center text-gray-600 fw-bold'>
                                        {detail.history && detail.history.length > 0 ? (
                                            detail.history.map((hist) => (
                                                <tr key={hist.fileId}>
                                                    <td>{new Date(hist.insertDt).toLocaleString()}</td>
                                                    <td className='text-start'>{hist.originalName}</td>
                                                    <td>{(hist.fileSize / 1024).toFixed(2)} KB</td>
                                                    <td>
                                                        <button
                                                            className="btn btn-icon btn-bg-light btn-active-color-primary btn-sm"
                                                            onClick={() => downloadFile(hist.fileId, hist.originalName)}
                                                        >
                                                            <KTIcon iconName="file-down" className="fs-3" />
                                                        </button>
                                                    </td>
                                                </tr>
                                            ))
                                        ) : (
                                            <tr>
                                                <td colSpan={4} className="text-center">이력이 없습니다.</td>
                                            </tr>
                                        )}
                                    </tbody>
                                </KTTable>
                            </div>
                        </div>
                    </div>
                ) : (
                    <div className="text-center py-5">데이터를 찾을 수 없습니다.</div>
                )}
            </Modal.Body>
            <Modal.Footer>
                <button type="button" className="btn btn-light" onClick={onHide}>닫기</button>
            </Modal.Footer>
        </Modal>
    );
};

export default PluginDetailModal;
