import { FC, useState, useMemo, useEffect } from 'react';
import { Code } from '../sys/code/core/_models';
import { useAuth } from '../../modules/auth';

interface CodeEditModalProps {
    show: boolean;
    handleClose: () => void;
    initialData: Code | null;
    grpCode: string;
    parentGrpCode?: string;
    parentCode?: string;
    onSave: (code: Code) => void;
    sortSeq: number;
    depth: number;
}

export const CodeEditModal: FC<CodeEditModalProps> = ({ show, handleClose, initialData, grpCode, parentGrpCode, parentCode, onSave, sortSeq, depth }) => {
    const [formData, setFormData] = useState<Partial<Code>>({});
    const [errors, setErrors] = useState<{ [key: string]: string }>({});
    const isEditMode = useMemo(() => !!initialData?.code, [initialData]);
    const { currentUser } = useAuth();

    useEffect(() => {
        if (show) {
            console.log("DPETH : ", depth);
            setFormData(initialData || { grpCode, parentGrpCode, parentCode, sortSeq, depth, useYn: 'Y' });
            setErrors({});
        }
    }, [show, initialData, grpCode, parentGrpCode, parentCode, sortSeq, depth]);

    const handleFormChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const target = e.target as HTMLInputElement | HTMLSelectElement;
        const { name, value, type } = target;
        const checked = (target as HTMLInputElement).checked;
        const newFormData: Partial<Code> = { ...formData };

        if (name === 'useYn' && type === 'checkbox') {
            newFormData.useYn = checked ? 'Y' : 'N';
        } else if (name === 'systemOnly' && type === 'checkbox') {
            newFormData.systemOnly = checked ? 'Y' : 'N';
        } else {
            const isNumberField = ['sortSeq'].includes(name);
            const key = name as keyof Code;
            (newFormData as any)[key] = isNumberField ? Number(value) : value;
        }

        setFormData(newFormData);
        if (errors[name]) {
            setErrors(prev => ({ ...prev, [name]: '' }));
        }
    }

    const validate = () => {
        const newErrors: { [key: string]: string } = {};
        if (!formData.grpCode?.trim()) newErrors.grpCode = '그룹코드는 필수입니다.';
        if (!formData.code?.trim()) newErrors.code = '코드는 필수입니다.';
        if (!formData.codeNameKo?.trim()) newErrors.codeNameKo = '코드명(한글)은 필수입니다.';
        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    }

    const handleSave = () => {
        if (validate()) {
            onSave(formData as Code);
        }
    }

    return (
        <div className={`modal fade ${show ? 'show d-block' : ''}`} tabIndex={-1} style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
            <div className="modal-dialog modal-lg">
                <div className="modal-content">
                    <div className="modal-header">
                        <h5 className="modal-title">{isEditMode ? '코드 수정' : '코드 추가'}</h5>
                        <button type="button" className="btn-close" onClick={handleClose}></button>
                    </div>
                    <div className="modal-body">
                        <div className='row mb-2 d-flex align-items-center'>
                            {depth === 0 && (
                                <>
                                    <label className="col-lg-2 col-form-label required fw-semibold fs-6">그룹코드</label>
                                    <div className="col-lg-4 fv-row">
                                        <input type="text" className={`form-control form-control-sm ${errors.grpCode ? 'is-invalid' : ''} ${isEditMode || grpCode ? 'form-control-transparent' : ''}`} name="grpCode" value={formData.grpCode || ''} onChange={handleFormChange} readOnly={isEditMode || !!grpCode} />
                                        {errors.grpCode && <div className='fv-plugins-message-container invalid-feedback'>{errors.grpCode}</div>}
                                    </div>
                                </>
                            )}
                            <label className="col-lg-2 col-form-label required fw-semibold fs-6">코드</label>
                            <div className="col-lg-4 fv-row">
                                <input type="text" className={`form-control form-control-sm ${errors.code ? 'is-invalid' : ''} ${isEditMode ? 'form-control-transparent' : ''}`} name="code" value={formData.code || ''} onChange={handleFormChange} readOnly={isEditMode} />
                                {errors.code && <div className='fv-plugins-message-container invalid-feedback'>{errors.code}</div>}
                            </div>
                        </div>
                        <div className='row mb-2 d-flex align-items-center'>
                            <label className="col-lg-2 col-form-label required fw-semibold fs-6">코드명(한글)</label>
                            <div className="col-lg-10 fv-row">
                                <input type="text" className={`form-control form-control-sm ${errors.codeNameKo ? 'is-invalid' : ''}`} name="codeNameKo" value={formData.codeNameKo || ''} onChange={handleFormChange} />
                                {errors.codeNameKo && <div className='fv-plugins-message-container invalid-feedback'>{errors.codeNameKo}</div>}
                            </div>
                        </div>
                        <div className='row mb-2 d-flex align-items-center'>
                            <label className="col-lg-2 col-form-label fw-semibold fs-6">코드명(영문)</label>
                            <div className="col-lg-10 fv-row">
                                <input type="text" className="form-control form-control-sm" name="codeNameEn" value={formData.codeNameEn || ''} onChange={handleFormChange} />
                            </div>
                        </div>
                        <div className='row mb-2 d-flex align-items-center'>
                            <label className="col-lg-2 col-form-label fw-semibold fs-6">순서</label>
                            <div className="col-lg-4 fv-row">
                                <input type="number" className="form-control form-control-sm" name="sortSeq" value={formData.sortSeq || 1} onChange={handleFormChange} />
                            </div>
                            <label className="col-lg-2 col-form-label fw-semibold fs-6">사용여부</label>
                            <div className="col-lg-4 fv-row d-flex align-items-center">
                                <div className='form-check form-switch form-check-custom form-check-solid'>
                                    <input className='form-check-input' type='checkbox' name='useYn' id='useYn' checked={formData.useYn === 'Y'} onChange={handleFormChange} />
                                    <label className='form-check-label' htmlFor='useYn'>
                                        {formData.useYn === 'Y' ? '사용' : '미사용'}
                                    </label>
                                </div>
                            </div>
                        </div>
                        {depth >= 1 && (
                            <>
                                <div className='row mb-2 d-flex align-items-center'>
                                    <label className="col-lg-2 col-form-label fw-semibold fs-6">확장1</label>
                                    <div className="col-lg-10 fv-row">
                                        <input type="text" className="form-control form-control-sm" name="extVal" value={formData.extVal || ''} onChange={handleFormChange} />
                                    </div>
                                </div>
                                <div className='row mb-2 d-flex align-items-center'>
                                    <label className="col-lg-2 col-form-label fw-semibold fs-6">확장2</label>
                                    <div className="col-lg-10 fv-row">
                                        <input type="text" className="form-control form-control-sm" name="extVal2" value={formData.extVal2 || ''} onChange={handleFormChange} />
                                    </div>
                                </div>
                                <div className='row mb-2 d-flex align-items-center'>
                                    <label className="col-lg-2 col-form-label fw-semibold fs-6">확장3</label>
                                    <div className="col-lg-10 fv-row">
                                        <input type="text" className="form-control form-control-sm" name="extVal3" value={formData.extVal3 || ''} onChange={handleFormChange} />
                                    </div>
                                </div>
                            </>
                        )}
                        <div className='row mb-2 d-flex align-items-center'>
                            <label className="col-lg-2 col-form-label fw-semibold fs-6">설명</label>
                            <div className="col-lg-10 fv-row">
                                <input type="text" className="form-control form-control-sm" name="codeDesc" value={formData.codeDesc || ''} onChange={handleFormChange} />
                            </div>
                        </div>
                        {currentUser?.userRole === 'ADMIN' && (
                            <div className='row mb-2 d-flex align-items-center'>
                                <label className="col-lg-2 col-form-label fw-semibold fs-6">시스템 코드</label>
                                <div className="col-lg-10 fv-row">
                                    <div className='form-check form-switch form-check-custom form-check-solid'>
                                        <input className='form-check-input' type='checkbox' name='systemOnly' id='systemOnly' checked={formData.systemOnly === 'Y'} onChange={handleFormChange} />
                                        <label className='form-check-label' htmlFor='systemOnly'>
                                            {formData.systemOnly === 'Y' ? '사용' : '미사용'}
                                        </label>
                                    </div>
                                </div>
                            </div>
                        )}


                    </div>
                    <div className="modal-footer ">
                        <button type="button" className="btn btn-sm btn-primary" onClick={handleSave}>저장</button>
                        <button type="button" className="btn btn-sm btn-secondary" onClick={handleClose}>닫기</button>
                    </div>
                </div>
            </div>
        </div>
    )
}
