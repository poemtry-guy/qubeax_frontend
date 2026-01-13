import React, { FC, useState, useEffect } from 'react'
import { KTIcon, KTCard, KTCardBody, KTCardHeader } from '../../../../_metronic/helpers'
import { EqpServer, initialEqpServer } from '../../eqp/server/core/_models'
import { createServer, updateServer, deleteServer } from '../../eqp/server/core/_requests'
import { getCompanies } from '../../sys/company/core/_requests'
import { Company } from '../../sys/company/core/_models'
import { useAuth } from '../../../modules/auth'
import Swal from 'sweetalert2'

interface Props {
    isShow: boolean
    itemToEdit?: EqpServer
    onSuccess?: () => void
    onClose?: () => void
}

const ServerDrawer: FC<Props> = ({ isShow, itemToEdit, onSuccess, onClose }) => {
    const { currentUser } = useAuth()
    const [formValues, setFormValues] = useState<EqpServer>(initialEqpServer)
    const [loading, setLoading] = useState(false)
    const [errors, setErrors] = useState<{ [key: string]: string }>({})
    const [companies, setCompanies] = useState<Company[]>([])
    const [fileAuth, setFileAuth] = useState<File | null>(null)
    const [filePlugin, setFilePlugin] = useState<File | null>(null)

    const isEditMode = Boolean(itemToEdit);

    useEffect(() => {
        if (isShow) {
            if (isEditMode && itemToEdit) {
                setFormValues(itemToEdit);
            } else {
                setFormValues({ ...initialEqpServer, companyId: currentUser?.companyId || 0 });
            }
            setErrors({});
            setFileAuth(null);
            setFilePlugin(null);
            fetchCompanies();
        }
    }, [isShow, isEditMode, itemToEdit, currentUser]);

    const fetchCompanies = async () => {
        try {
            const response = await getCompanies('');
            setCompanies(response.content);
        } catch (e) {
            console.error(e);
        }
    }

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value } = e.target
        setFormValues({ ...formValues, [name]: value })
        if (errors[name]) {
            setErrors({ ...errors, [name]: '' })
        }
    }

    const handleCheckboxChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, checked } = e.target
        setFormValues({ ...formValues, [name]: checked })
    }

    const handleFileAuthChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files.length > 0) {
            setFileAuth(e.target.files[0]);
        }
    }

    const handleFilePluginChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files.length > 0) {
            setFilePlugin(e.target.files[0]);
        }
    }

    const handlePluginDrop = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
            setFilePlugin(e.dataTransfer.files[0]);
        }
    };

    const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
    };

    const validate = () => {
        const newErrors: { [key: string]: string } = {}
        if (!formValues.companyId) newErrors.companyId = '회사를 선택해주세요'
        if (!formValues.serverName) newErrors.serverName = '서버 이름을 입력해주세요'
        if (!formValues.serverType) newErrors.serverType = '서버 타입을 선택해주세요'
        if (!formValues.endpointUrl) newErrors.endpointUrl = '접속 주소를 입력해주세요'

        setErrors(newErrors)
        return Object.keys(newErrors).length === 0
    }


    const handleSubmit = async () => {
        if (!validate()) return

        setLoading(true)
        try {
            const formData = new FormData();
            const jsonBlob = new Blob([JSON.stringify(formValues)], { type: "application/json" });
            formData.append("dto", jsonBlob);

            if (fileAuth) {
                formData.append("fileAuth", fileAuth);
            }
            if (filePlugin) {
                formData.append("filePlugin", filePlugin);
            }

            if (isEditMode && formValues.serverId) {
                await updateServer(formValues.serverId, formData)
            } else {
                await createServer(formData)
            }
            await Swal.fire({
                text: '저장되었습니다.',
                icon: 'success',
                confirmButtonText: '확인'
            })
            if (onSuccess) onSuccess()
            // Optional: Close drawer on success if desired, but user didn't explicitly ask to close, usually we do.
            if (onClose) onClose();
        } catch (e) {
            console.error(e)
            Swal.fire({
                text: '저장에 실패했습니다.',
                icon: 'error',
                confirmButtonText: '확인'
            })
        } finally {
            setLoading(false)
        }
    }

    const handleDelete = async () => {
        const result = await Swal.fire({
            text: "관련데이터가 삭제됩니다. 삭제하시겠습니까?",
            icon: "warning",
            showCancelButton: true,
            confirmButtonText: "삭제",
            cancelButtonText: "취소"
        })

        if (result.isConfirmed) {
            setLoading(true)
            try {
                if (formValues.serverId) {
                    await deleteServer(formValues.serverId)
                    await Swal.fire({
                        text: '삭제되었습니다.',
                        icon: 'success',
                        confirmButtonText: '확인'
                    })
                    if (onSuccess) onSuccess()
                    if (onClose) onClose()
                }
            } catch (e) {
                console.error(e)
                Swal.fire({
                    text: '삭제에 실패했습니다.',
                    icon: 'error',
                    confirmButtonText: '확인'
                })
            } finally {
                setLoading(false)
            }
        }
    }

    return (
        <>
            {isShow && <div className="drawer-overlay" style={{ position: 'fixed', top: 0, left: 0, bottom: 0, right: 0, zIndex: 104, backgroundColor: 'rgba(0,0,0,0.3)' }} onClick={onClose}></div>}
            <div
                id='kt_server_drawer'
                className='bg-body'
                style={{
                    zIndex: 105,
                    position: 'fixed',
                    top: 0,
                    right: isShow ? 0 : '-500px',
                    bottom: 0,
                    width: '500px',
                    transition: 'right 0.3s ease-in-out',
                    boxShadow: '0 0 20px rgba(0,0,0,0.2)'
                }}
            >
                <KTCard className='w-100 h-100 rounded-0'>
                    <KTCardHeader
                        className='w-100'
                        id='kt_server_drawer_header'
                        toolbar={
                            <button
                                type='button'
                                className='btn btn-sm btn-icon btn-active-light-primary me-n5'
                                id='kt_server_drawer_close'
                                onClick={() => onClose && onClose()}
                            >
                                <KTIcon iconName='cross' className='fs-1' />
                            </button>
                        }
                        title={isEditMode ? '서버 정보 수정' : '서버 등록'}
                    />
                    <KTCardBody className='hover-scroll-overlay-y h-100'>
                        {currentUser?.userRole === 'ADMIN' && (
                            <div className='row mb-2 d-flex align-items-center'>
                                <div className="col-lg-4">
                                    <label className="col-form-label required fs-6 text-gray-600 fw-semibold">회사</label>
                                </div>
                                <div className='col-lg-8 fv-row'>
                                    <select
                                        name='companyId'
                                        className={`form-select form-select-sm ${errors.companyId ? 'is-invalid' : ''}`}
                                        value={formValues.companyId || ''}
                                        onChange={handleChange}
                                    >
                                        <option value=''>선택</option>
                                        {companies.map(c => (
                                            <option key={c.companyId} value={c.companyId}>{c.companyName}</option>
                                        ))}
                                    </select>
                                    {errors.companyId && <div className='fv-plugins-message-container invalid-feedback'>{errors.companyId}</div>}
                                </div>
                            </div>
                        )}

                        <div className='row mb-2 d-flex align-items-center'>
                            <div className="col-lg-4">
                                <label className="col-form-label required fs-6 text-gray-600 fw-semibold">서버 이름</label>
                            </div>
                            <div className='col-lg-8 fv-row'>
                                <input type='text' name='serverName' className={`form-control form-control-sm ${errors.serverName ? 'is-invalid' : ''}`} value={formValues.serverName || ''} onChange={handleChange} />
                                {errors.serverName && <div className='fv-plugins-message-container invalid-feedback'>{errors.serverName}</div>}
                            </div>
                        </div>

                        <div className='row mb-2 d-flex align-items-center'>
                            <div className="col-lg-4">
                                <label className="col-form-label required fs-6 text-gray-600 fw-semibold">서버 타입</label>
                            </div>
                            <div className='col-lg-8 fv-row'>
                                <select name='serverType' className={`form-select form-select-sm ${errors.serverType ? 'is-invalid' : ''}`} value={formValues.serverType || ''} onChange={handleChange}>
                                    <option value='OPCUA'>OPC-UA</option>
                                    <option value='MQTT'>MQTT</option>
                                    <option value='API'>API</option>
                                    <option value='TCP'>TCP</option>
                                </select>
                                {errors.serverType && <div className='fv-plugins-message-container invalid-feedback'>{errors.serverType}</div>}
                            </div>
                        </div>

                        <div className='row mb-2 d-flex align-items-center'>
                            <div className="col-lg-4">
                                <label className="col-form-label required fs-6 text-gray-600 fw-semibold">접속 주소</label>
                            </div>
                            <div className='col-lg-8 fv-row'>
                                <input type='text' name='endpointUrl' className={`form-control form-control-sm ${errors.endpointUrl ? 'is-invalid' : ''}`} value={formValues.endpointUrl || ''} onChange={handleChange} placeholder="e.g. mqtt.example.com" />
                                {errors.endpointUrl && <div className='fv-plugins-message-container invalid-feedback'>{errors.endpointUrl}</div>}
                            </div>
                        </div>

                        <div className='row mb-2 d-flex align-items-center'>
                            <div className="col-lg-4">
                                <label className="col-form-label fs-6 text-gray-600 fw-semibold">포트</label>
                            </div>
                            <div className='col-lg-8 fv-row'>
                                <input type='number' name='port' className='form-control form-control-sm' value={formValues.port || ''} onChange={handleChange} />
                            </div>
                        </div>

                        <div className='row mb-2 d-flex align-items-center'>
                            <div className="col-lg-4">
                                <label className="col-form-label fs-6 text-gray-600 fw-semibold">프로토콜 버전</label>
                            </div>
                            <div className='col-lg-8 fv-row'>
                                <input type='text' name='protocolVersion' className='form-control form-control-sm' value={formValues.protocolVersion || ''} onChange={handleChange} />
                            </div>
                        </div>

                        <div className='row mb-2 d-flex align-items-center'>
                            <div className="col-lg-4">
                                <label className="col-form-label fs-6 text-gray-600 fw-semibold">토픽/경로</label>
                            </div>
                            <div className='col-lg-8 fv-row'>
                                <input type='text' name='topicName' className='form-control form-control-sm' value={formValues.topicName || ''} onChange={handleChange} />
                            </div>
                        </div>

                        <div className='separator separator-dotted separator-content border-dark my-8'><span className="fw-semibold fs-6 w-125px">인증 정보</span></div>

                        <div className='row mb-2 d-flex align-items-center'>
                            <div className="col-lg-4">
                                <label className="col-form-label fs-6 text-gray-600 fw-semibold">인증 방식</label>
                            </div>
                            <div className='col-lg-8 fv-row'>
                                <select name='authType' className='form-select form-select-sm' value={formValues.authType || 'ANONYM'} onChange={handleChange}>
                                    <option value='ANONYM'>익명 (Anonymous)</option>
                                    <option value='APIKEY'>API (Bear token)</option>
                                    <option value='IDPWD'>계정정보 (ID/PWD)</option>
                                    <option value='CERT'>인증서</option>
                                </select>
                            </div>
                        </div>

                        {(formValues.authType === 'IDPWD' || formValues.authType === 'APIKEY') && (
                            <>
                                {formValues.authType === 'IDPWD' && (
                                    <div className='row mb-2 d-flex align-items-center'>
                                        <div className="col-lg-4">
                                            <label className="col-form-label fs-6 text-gray-600 fw-semibold">인증 ID</label>
                                        </div>
                                        <div className='col-lg-8 fv-row'>
                                            <input type='text' name='authId' className='form-control form-control-sm' value={formValues.authId || ''} onChange={handleChange} />
                                        </div>
                                    </div>
                                )}

                                <div className='row mb-2 d-flex align-items-center'>
                                    <div className="col-lg-4">
                                        <label className="col-form-label fs-6 text-gray-600 fw-semibold">
                                            {formValues.authType === 'APIKEY' ? 'API Key' : '패스워드'}
                                        </label>
                                    </div>
                                    <div className='col-lg-8 fv-row'>
                                        <input type='password' name='authSecret' className='form-control form-control-sm' value={formValues.authSecret || ''} onChange={handleChange} placeholder={isEditMode ? '변경시에만 입력' : ''} />
                                    </div>
                                </div>
                            </>
                        )}

                        {formValues.authType === 'CERT' && (
                            <div className='row mb-2 d-flex align-items-center'>
                                <div className="col-lg-4">
                                    <label className="col-form-label fs-6 text-gray-600 fw-semibold">인증서</label>
                                </div>
                                <div className='col-lg-8 fv-row'>
                                    <input type='file' className='form-control form-control-sm' onChange={handleFileAuthChange} />
                                </div>
                            </div>
                        )}

                        <div className='separator separator-dotted separator-content border-dark my-8'><span className="fw-semibold fs-6 w-125px">기타 설정</span></div>

                        <div className='row mb-2 d-flex align-items-center'>
                            <div className="col-lg-4">
                                <label className="col-form-label fs-6 text-gray-600 fw-semibold">Plugin File</label>
                            </div>
                            <div className='col-lg-8 fv-row'>
                                <div
                                    className='dropzone d-flex align-items-center justify-content-center bg-light-primary border-dashed border-primary rounded p-5'
                                    style={{ cursor: 'pointer' }}
                                    onDrop={handlePluginDrop}
                                    onDragOver={handleDragOver}
                                    onClick={() => document.getElementById('pluginFile')?.click()}
                                >
                                    <input
                                        type='file'
                                        id='pluginFile'
                                        style={{ display: 'none' }}
                                        onChange={handleFilePluginChange}
                                    />
                                    {filePlugin ? (
                                        <div className="d-flex align-items-center">
                                            <KTIcon iconName='file' className='fs-2x text-primary me-3' />
                                            <span className="text-gray-800 fw-bold">{filePlugin.name}</span>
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

                        <div className='row mb-2 d-flex align-items-center'>
                            <div className="col-lg-4">
                                <label className="col-form-label fs-6 text-gray-600 fw-semibold">타임아웃 (ms)</label>
                            </div>
                            <div className='col-lg-8 fv-row'>
                                <input type='number' name='timeoutMs' className='form-control form-control-sm' value={formValues.timeoutMs || ''} onChange={handleChange} />
                            </div>
                        </div>

                        <div className='row mb-2 d-flex align-items-center'>
                            <div className="col-lg-4">
                                <label className="col-form-label fs-6 text-gray-600 fw-semibold">사용 여부</label>
                            </div>
                            <div className='col-lg-8 fv-row'>
                                <div className="form-check form-check-custom form-check-solid">
                                    <input className="form-check-input" type="checkbox" name="isActive" checked={formValues.isActive || false} onChange={handleCheckboxChange} />
                                    <label className="form-check-label">사용</label>
                                </div>
                            </div>
                        </div>

                    </KTCardBody>
                    <div className='card-footer py-5 text-center' id='kt_server_drawer_footer'>
                        <button className='btn btn-sm btn-primary' onClick={handleSubmit} disabled={loading}>
                            {loading ? '저장 중...' : '저장'}
                        </button>
                        {isEditMode && (
                            <button className='btn btn-sm btn-danger ms-2' onClick={handleDelete} disabled={loading}>
                                삭제
                            </button>
                        )}
                    </div>
                </KTCard>
            </div>
        </>
    )
}

export { ServerDrawer }
