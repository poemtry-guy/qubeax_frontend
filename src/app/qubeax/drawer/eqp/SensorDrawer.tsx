import React, { FC, useState, useEffect } from 'react'
import { KTIcon, KTCard, KTCardBody, KTCardHeader } from '../../../../_metronic/helpers'
import { EqpSensor } from '../../eqp/map/core/_models'
import { createSensor, updateSensor, deleteSensor } from '../../eqp/map/core/_requests'
import { getCodes } from '../../sys/code/core/_requests'
import { Code } from '../../sys/code/core/_models'
import { ThresholdModal } from '../../modal/ThresholdModal'
import Swal from 'sweetalert2'

interface Props {
    isShow: boolean
    itemToEdit?: EqpSensor
    nodeId?: string
    onSuccess?: () => void
    onClose?: () => void
}

const SensorDrawer: FC<Props> = ({ isShow, itemToEdit, nodeId, onSuccess, onClose }) => {
    const initialValues: EqpSensor = {
        sensorName: '',
        sensorType: '',
        nodeId: nodeId,
        valueType: 'integer', // Default
        isPower: 'N',
        isConnect: 'N'
    }

    const [formValues, setFormValues] = useState<EqpSensor>(initialValues)
    const [loading, setLoading] = useState(false)
    const [errors, setErrors] = useState<{ [key: string]: string }>({})
    const isEditMode = Boolean(itemToEdit);
    const [showThresholdModal, setShowThresholdModal] = useState(false)

    const [sensorTypes, setSensorTypes] = useState<Code[]>([])
    const [sensorCodes, setSensorCodes] = useState<Code[]>([])

    useEffect(() => {
        if (isShow) {
            if (isEditMode && itemToEdit) {
                setFormValues(itemToEdit);
            } else {
                setFormValues({ ...initialValues, nodeId: nodeId });
            }
            setErrors({});
        }
    }, [isShow, isEditMode, itemToEdit, nodeId]);

    useEffect(() => {
        const fetchCodes = async () => {
            try {
                const fetchedSensorTypes = await getCodes('grpCode=FACILITY&parentCode=SN_TYPE');
                setSensorTypes(fetchedSensorTypes);
            } catch (e) {
                console.error(e);
            }
        }
        fetchCodes()
    }, [])

    useEffect(() => {
        const fetchSensorCodes = async () => {
            if (formValues.sensorType) {
                try {
                    const fetchedSensorCodes = await getCodes(`grpCode=FACILITY&parentCode=${formValues.sensorType}`);
                    setSensorCodes(fetchedSensorCodes);
                } catch (e) {
                    console.error(e);
                    setSensorCodes([]);
                }
            } else {
                setSensorCodes([]);
            }
        }
        fetchSensorCodes();
    }, [formValues.sensorType])

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value } = e.target
        let updatedValues = { ...formValues, [name]: value };

        if (name === 'sensorCd') {
            const selectedCode = sensorCodes.find(c => c.code === value);
            if (selectedCode) {
                updatedValues.unit = selectedCode.extVal || '';
                updatedValues.valueType = selectedCode.extVal3 || 'integer';
                if (updatedValues.valueType === 'float' && selectedCode.extVal2) {
                    updatedValues.fpoint = Number(selectedCode.extVal2);
                } else {
                    updatedValues.fpoint = 0;
                }

                if (!updatedValues.sensorName) {
                    updatedValues.sensorName = selectedCode.codeNameKo || '';
                }
            }
        }

        setFormValues(updatedValues)
    }

    const handleSubmit = async () => {
        const newErrors: { [key: string]: string } = {}
        if (!formValues.sensorName) newErrors.sensorName = '센서명은 필수입니다.'
        if (!formValues.sensorType) newErrors.sensorType = '센서타입은 필수입니다.'
        if (!formValues.sensorCd) newErrors.sensorCd = '센서코드는 필수입니다.'
        if (!formValues.valueType) newErrors.valueType = '값 타입은 필수입니다.'
        if (!formValues.address) newErrors.address = '데이터 Address는 필수입니다.'

        if (Object.keys(newErrors).length > 0) {
            setErrors(newErrors)
            return
        }

        setLoading(true)
        try {
            if (isEditMode) {
                await updateSensor(formValues)
            } else {
                await createSensor(formValues)
            }
            setErrors({})
            await Swal.fire({
                text: '저장되었습니다.',
                icon: 'success',
                confirmButtonText: '확인'
            })
            if (onSuccess) onSuccess()
            if (onClose) onClose()
        } catch (error) {
            console.error(error)
            Swal.fire({
                text: `센서 ${isEditMode ? '수정' : '추가'}에 실패했습니다.`,
                icon: 'error',
                confirmButtonText: '확인'
            })
        } finally {
            setLoading(false)
        }
    }

    const handleDelete = async () => {
        if (!formValues.sensorId) return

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
                await deleteSensor(formValues.sensorId)
                await Swal.fire({
                    text: '삭제되었습니다.',
                    icon: 'success',
                    confirmButtonText: '확인'
                })
                if (onSuccess) onSuccess()
                if (onClose) onClose()
            } catch (error) {
                console.error(error)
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
            <div
                id='kt_sensor_drawer'
                className={`bg-white drawer drawer-end ${isShow ? 'drawer-on' : ''}`}
                style={{ zIndex: 107, position: 'fixed', top: 0, right: 0, width: '500px', height: '100%', display: isShow ? 'block' : 'none' }}
            >
                <KTCard className='shadow-none rounded-0 w-100'>
                    <KTCardHeader
                        text={isEditMode ? 'Sensor 수정' : 'Sensor 추가'}
                        className='w-100'
                        id='kt_sensor_drawer_header'
                        toolbar={
                            <button
                                type='button'
                                className='btn btn-sm btn-icon btn-active-light-primary me-n5'
                                id='kt_sensor_drawer_close'
                                onClick={() => onClose && onClose()}
                            >
                                <KTIcon iconName='cross' className='fs-1' />
                            </button>
                        }
                    />
                    <KTCardBody className='position-relative' scroll={true} height={800}>
                        <div className='row mb-2 d-flex align-items-center'>
                            <div className="col-lg-4">
                                <label className="col-form-label required fs-6 text-gray-600 fw-semibold">센서 타입</label>
                            </div>
                            <div className='col-lg-8 fv-row'>
                                <select
                                    name='sensorType'
                                    className={`form-select form-select-sm ${errors.sensorType ? 'is-invalid' : ''}`}
                                    value={formValues.sensorType || ''}
                                    onChange={handleChange}
                                >
                                    <option value=''>선택</option>
                                    {sensorTypes.map((type) => (
                                        <option key={type.code} value={type.code}>
                                            {type.codeNameKo}
                                        </option>
                                    ))}
                                </select>
                                {errors.sensorType && <div className='fv-plugins-message-container invalid-feedback'>{errors.sensorType}</div>}
                            </div>
                        </div>

                        <div className='row mb-2 d-flex align-items-center'>
                            <div className="col-lg-4">
                                <label className="col-form-label required fs-6 text-gray-600 fw-semibold">센서코드</label>
                            </div>
                            <div className='col-lg-8 fv-row'>
                                <select
                                    name='sensorCd'
                                    className='form-select form-select-sm'
                                    value={formValues.sensorCd || ''}
                                    onChange={handleChange}
                                >
                                    <option value=''>선택</option>
                                    {sensorCodes.map((code) => (
                                        <option key={code.code} value={code.code}>
                                            {code.codeNameKo}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        <div className='row mb-2 d-flex align-items-center'>
                            <div className="col-lg-4">
                                <label className="col-form-label required fs-6 text-gray-600 fw-semibold">센서명</label>
                            </div>
                            <div className='col-lg-8 fv-row'>
                                <input type='text' name='sensorName' className={`form-control form-control-sm ${errors.sensorName ? 'is-invalid' : ''}`} value={formValues.sensorName || ''} onChange={handleChange} />
                                {errors.sensorName && <div className='fv-plugins-message-container invalid-feedback'>{errors.sensorName}</div>}
                            </div>
                        </div>

                        <div className='separator separator-dotted separator-content border-dark my-8'><span className="fw-semibold fs-6 w-125px">상세정보</span></div>

                        <div className='row mb-2 d-flex align-items-center'>
                            <div className="col-lg-4">
                                <label className="col-form-label fs-6 text-gray-600 fw-semibold">단위</label>
                            </div>
                            <div className='col-lg-8 fv-row'>
                                <input type='text' name='unit' className='form-control form-control-sm' value={formValues.unit || ''} onChange={handleChange} />
                            </div>
                        </div>

                        <div className='row mb-2 d-flex align-items-center'>
                            <div className="col-lg-4">
                                <label className="col-form-labe required fs-6 text-gray-600 fw-semibold">값 타입</label>
                            </div>
                            <div className='col-lg-8 fv-row'>
                                <select name='valueType' className='form-select form-select-sm' value={formValues.valueType || ''} onChange={handleChange}>
                                    <option value='integer'>Integer</option>
                                    <option value='boolean'>Boolean</option>
                                    <option value='float'>Float</option>
                                    <option value='string'>String</option>
                                </select>
                            </div>
                        </div>

                        {formValues.valueType === 'float' && (
                            <div className='row mb-2 d-flex align-items-center'>
                                <div className="col-lg-4">
                                    <label className="col-form-label fs-6 text-gray-600 fw-semibold">소수점 자리수</label>
                                </div>
                                <div className='col-lg-8 fv-row'>
                                    <input type='number' name='fpoint' className='form-control form-control-sm' value={formValues.fpoint || ''} onChange={handleChange} />
                                </div>
                            </div>
                        )}

                        <div className='row mb-2 d-flex align-items-center'>
                            <div className="col-lg-4">
                                <label className="col-form-label fs-6 text-gray-600 fw-semibold">데이터 레지스터</label>
                            </div>
                            <div className='col-lg-8 fv-row'>
                                <select name='dataReg' className='form-select form-select-sm' value={formValues.dataReg || ''} onChange={handleChange}>
                                    <option value='coil'>Coil</option>
                                    <option value='input'>Discrete Inputs</option>
                                    <option value='iregister'>Input Register</option>
                                    <option value='hregister'>Holding Register</option>
                                </select>
                            </div>
                        </div>

                        <div className='row mb-2 d-flex align-items-center'>
                            <div className="col-lg-4">
                                <label className="col-form-label required fs-6 text-gray-600 fw-semibold">데이터 Address</label>
                            </div>
                            <div className='col-lg-8 fv-row'>
                                <input type='text' name='address' className='form-control form-control-sm' value={formValues.address || ''} onChange={handleChange} />
                            </div>
                        </div>

                        <div className='row mb-2 d-flex align-items-center'>
                            <div className="col-lg-4">
                                <label className="col-form-label fs-6 text-gray-600 fw-semibold">데이터 표현식</label>
                            </div>
                            <div className='col-lg-8 fv-row'>
                                <input type='text' name='dataExpression' className='form-control form-control-sm' value={formValues.dataExpression || ''} onChange={handleChange} />
                            </div>
                        </div>

                        <div className='separator separator-dotted separator-content border-dark my-8'><span className="fw-semibold fs-6 w-125px">상태 정보</span></div>

                        <div className='row mb-2 d-flex align-items-center'>
                            <div className="col-lg-4">
                                <label className="col-form-label fs-6 text-gray-600 fw-semibold">전원상태 센서 여부</label>
                            </div>
                            <div className='col-lg-8 fv-row'>
                                <div className="form-check form-check-custom form-check-solid">
                                    <input
                                        className="form-check-input"
                                        type="checkbox"
                                        name="isPower"
                                        checked={formValues.isPower === 'Y'}
                                        onChange={(e) => setFormValues({ ...formValues, isPower: e.target.checked ? 'Y' : 'N' })}
                                    />
                                    <label className="form-check-label text-gray-600">
                                        사용
                                    </label>
                                </div>
                            </div>
                        </div>

                        <div className='row mb-2 d-flex align-items-center'>
                            <div className="col-lg-4">
                                <label className="col-form-label fs-6 text-gray-600 fw-semibold">연결상태 센서 여부</label>
                            </div>
                            <div className='col-lg-8 fv-row'>
                                <div className="form-check form-check-custom form-check-solid">
                                    <input
                                        className="form-check-input"
                                        type="checkbox"
                                        name="isConnect"
                                        checked={formValues.isConnect === 'Y'}
                                        onChange={(e) => setFormValues({ ...formValues, isConnect: e.target.checked ? 'Y' : 'N' })}
                                    />
                                    <label className="form-check-label text-gray-600">
                                        사용
                                    </label>
                                </div>
                            </div>
                        </div>

                        <div className='row mt-5'>
                            <div className='col-lg-12 text-end'>
                                <button type='button' className='btn btn-sm btn-light-primary' onClick={() => {
                                    if (!formValues.sensorId) {
                                        Swal.fire({
                                            text: '먼저 센서를 저장해야 임계치를 설정할 수 있습니다.',
                                            icon: 'warning',
                                            confirmButtonText: '확인'
                                        })
                                        return
                                    }
                                    setShowThresholdModal(true)
                                }}>
                                    <KTIcon iconName='setting-2' className='fs-3' />
                                    임계치 설정
                                </button>
                            </div>
                        </div>

                    </KTCardBody>
                    <div className='card-footer py-5 text-center' id='kt_sensor_drawer_footer'>
                        <button className='btn btn-sm btn-primary' onClick={handleSubmit} disabled={loading}>
                            {loading ? '저장중...' : '저장'}
                        </button>
                        {isEditMode && (
                            <button className='btn btn-sm btn-danger ms-2' onClick={handleDelete} disabled={loading}>
                                삭제
                            </button>
                        )}
                    </div>
                </KTCard>
            </div>
            {isShow && <div style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', backgroundColor: 'rgba(0, 0, 0, 0.4)', zIndex: 106 }} onClick={onClose}></div>}

            {formValues.sensorId && (
                <ThresholdModal
                    show={showThresholdModal}
                    handleClose={() => setShowThresholdModal(false)}
                    sensor={formValues}
                />
            )}
        </>
    )
}

export { SensorDrawer }
