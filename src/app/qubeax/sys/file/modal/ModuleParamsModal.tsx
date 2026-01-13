import React, { useState } from 'react';
import { Modal } from 'react-bootstrap';
import { KTIcon } from '../../../../../_metronic/helpers';
import { createModule } from '../core/_requests';
import Swal from 'sweetalert2';

interface Props {
    show: boolean;
    onHide: () => void;
    onSuccess: () => void;
}

const ModuleParamsModal: React.FC<Props> = ({ show, onHide, onSuccess }) => {
    const [verModule, setVerModule] = useState('');
    const [moduleType, setModuleType] = useState('WORKER');
    const [majorUpdate, setMajorUpdate] = useState('N');
    const [comment, setComment] = useState('');
    const [file, setFile] = useState<File | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleSubmit = async () => {
        if (!verModule) {
            Swal.fire({ text: '버전을 입력해주세요.', icon: 'warning', confirmButtonText: '확인' });
            return;
        }
        if (!file) {
            Swal.fire({ text: '파일을 선택해주세요.', icon: 'warning', confirmButtonText: '확인' });
            return;
        }

        const result = await Swal.fire({
            text: '모듈을 등록하시겠습니까?',
            icon: 'question',
            showCancelButton: true,
            confirmButtonText: '등록',
            cancelButtonText: '취소'
        });

        if (!result.isConfirmed) return;

        setIsSubmitting(true);
        try {
            const dto = {
                verModule,
                moduleType,
                majorUpdate,
                comment,
            };

            const formData = new FormData();
            formData.append('data', new Blob([JSON.stringify(dto)], { type: 'application/json' }));
            formData.append('file', file);

            await createModule(formData);

            Swal.fire({ text: '등록되었습니다.', icon: 'success', confirmButtonText: '확인' }).then(() => {
                onSuccess();
                handleClose();
            });
        } catch (error: any) {
            console.error(error);
            let msg = '등록 중 오류가 발생했습니다.';
            if (error.response && error.response.data && error.response.data.message) {
                msg = '등록 실패: ' + error.response.data.message;
            }
            Swal.fire({ text: msg, icon: 'error', confirmButtonText: '확인' });
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleClose = () => {
        setVerModule('');
        setModuleType('WORKER');
        setMajorUpdate('N');
        setComment('');
        setFile(null);
        onHide();
    }

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files.length > 0) {
            setFile(e.target.files[0]);
        }
    };

    const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
            setFile(e.dataTransfer.files[0]);
        }
    };

    const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
    };

    return (
        <Modal show={show} onHide={handleClose} size='lg' centered>
            <Modal.Header closeButton>
                <Modal.Title>시스템 모듈 등록</Modal.Title>
            </Modal.Header>
            <Modal.Body>
                <div className='mb-10'>
                    <div className='row mb-5 align-items-center'>
                        <div className="col-lg-3">
                            <label className="col-form-label required fs-6 text-gray-600 fw-semibold">모듈 타입</label>
                        </div>
                        <div className="col-lg-9 fv-row">
                            <select
                                className='form-select form-select-sm form-select-solid'
                                value={moduleType}
                                onChange={(e) => setModuleType(e.target.value)}
                            >
                                <option value="WORKER">WORKER (수집 모듈)</option>
                                <option value="SETUP">SETUP (설정 모듈)</option>
                            </select>
                        </div>
                    </div>

                    <div className='row mb-5 align-items-center'>
                        <div className="col-lg-3">
                            <label className="col-form-label required fs-6 text-gray-600 fw-semibold">버전</label>
                        </div>
                        <div className="col-lg-9 fv-row">
                            <input
                                type="text"
                                className='form-control form-control-sm form-control-solid'
                                placeholder="예: 1.0.0"
                                value={verModule}
                                onChange={(e) => setVerModule(e.target.value)}
                            />
                        </div>
                    </div>

                    <div className='row mb-5 align-items-center'>
                        <div className="col-lg-3">
                            <label className="col-form-label required fs-6 text-gray-600 fw-semibold">메이저 업데이트</label>
                        </div>
                        <div className="col-lg-9 fv-row">
                            <select
                                className='form-select form-select-sm form-select-solid'
                                value={majorUpdate}
                                onChange={(e) => setMajorUpdate(e.target.value)}
                            >
                                <option value="N">No</option>
                                <option value="Y">Yes</option>
                            </select>
                        </div>
                    </div>

                    <div className='row mb-5 align-items-center'>
                        <div className="col-lg-3">
                            <label className="col-form-label fs-6 text-gray-600 fw-semibold">설명</label>
                        </div>
                        <div className="col-lg-9 fv-row">
                            <textarea
                                className='form-control form-control-sm form-control-solid'
                                rows={3}
                                value={comment}
                                onChange={(e) => setComment(e.target.value)}
                            />
                        </div>
                    </div>

                    <div className='row mb-5 align-items-center'>
                        <div className="col-lg-3">
                            <label className="col-form-label required fs-6 text-gray-600 fw-semibold">모듈 파일</label>
                        </div>
                        <div className="col-lg-9 fv-row">
                            <div
                                className='dropzone d-flex align-items-center justify-content-center bg-light-primary border-dashed border-primary rounded p-5'
                                style={{ cursor: 'pointer' }}
                                onDrop={handleDrop}
                                onDragOver={handleDragOver}
                                onClick={() => document.getElementById('moduleFile')?.click()}
                            >
                                <input
                                    type='file'
                                    id='moduleFile'
                                    style={{ display: 'none' }}
                                    onChange={handleFileChange}
                                />
                                {file ? (
                                    <div className="d-flex align-items-center">
                                        <KTIcon iconName='file' className='fs-2x text-primary me-3' />
                                        <span className="text-gray-800 fw-bold">{file.name}</span>
                                    </div>
                                ) : (
                                    <div className='text-center'>
                                        <KTIcon iconName='file-up' className='fs-3x text-primary' />
                                        <div className='mt-2'>
                                            <span className='fs-7 fw-bold text-gray-600'>Drop files here or click to upload.</span>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </Modal.Body>
            <Modal.Footer>
                <button type='button' className='btn btn-sm btn-light' onClick={handleClose}>취소</button>
                <button type='button' className='btn btn-sm btn-primary' onClick={handleSubmit} disabled={isSubmitting}>
                    {isSubmitting ? '처리중...' : '등록'}
                </button>
            </Modal.Footer>
        </Modal>
    );
};

export default ModuleParamsModal;
