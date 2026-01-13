import React, { FC, useState, useEffect } from 'react'
import { KTIcon } from '../../../../_metronic/helpers'
import { EqpGateway } from '../../eqp/map/core/_models'
import { createGateway, updateGateway, deleteGateway } from '../../eqp/map/core/_requests'
import { useAuth } from '../../../modules/auth'
import CompanySelectModal from '../../modal/CompanySelectModal'
import { Company, CompanyLocation } from '../../sys/company/core/_models'
import { getCompanyLocations, getCompanyById } from '../../sys/company/core/_requests'
import Swal from 'sweetalert2'

interface Props {
    isShow: boolean
    itemToEdit?: EqpGateway
    companyId?: number
    locationId?: number
    onSuccess?: () => void
    onClose?: () => void
}

const GatewayDrawer: FC<Props> = ({ isShow, itemToEdit, companyId, locationId, onSuccess, onClose }) => {
    const { currentUser } = useAuth()
    const isAdmin = currentUser?.userRole === 'ADMIN'

    const initialValues: EqpGateway = {
        gwSerial: '',
        gwName: '',
        gwIp: '',
        gwType: '',
        companyId: companyId,
        locationId: locationId,
        expired: 'N',
    }

    const [formValues, setFormValues] = useState<EqpGateway>(initialValues)
    const [loading, setLoading] = useState(false)
    const isEditMode = Boolean(itemToEdit)

    const [showCompanyModal, setShowCompanyModal] = useState(false)
    const [locations, setLocations] = useState<CompanyLocation[]>([])
    const [companyName, setCompanyName] = useState('')

    useEffect(() => {
        if (isShow) {
            if (isEditMode && itemToEdit) {
                setFormValues(itemToEdit)
            } else {
                setFormValues({
                    ...initialValues,
                    companyId: isAdmin ? (companyId || undefined) : currentUser?.companyId,
                    locationId: locationId
                })
            }
        }
    }, [isShow, isEditMode, itemToEdit, companyId, locationId, currentUser, isAdmin])

    useEffect(() => {
        const fetchLocations = async () => {
            if (formValues.companyId) {
                try {
                    const data = await getCompanyLocations(formValues.companyId)
                    if (Array.isArray(data)) {
                        setLocations(data)
                    } else {
                        setLocations(data.content)
                    }

                    if (!companyName) {
                        const company = await getCompanyById(formValues.companyId)
                        if (company) setCompanyName(company.companyName || '')
                    }
                } catch (error) {
                    console.error("Failed to fetch locations", error)
                    setLocations([])
                }
            } else {
                setLocations([])
                setCompanyName('')
            }
        }
        fetchLocations()
    }, [formValues.companyId])


    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value } = e.target
        setFormValues({ ...formValues, [name]: value })
    }

    const handleSwitchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, checked } = e.target
        setFormValues({ ...formValues, [name]: checked ? 'Y' : 'N' })
    }

    const handleSelectCompany = (company: Company) => {
        setFormValues({ ...formValues, companyId: company.companyId, locationId: undefined })
        setCompanyName(company.companyName || '')
    }

    const handleSubmit = async () => {
        if (!formValues.gwSerial || !formValues.gwName) {
            Swal.fire({
                text: '필수 입력값을 입력해 주세요.',
                icon: 'warning',
                confirmButtonText: '확인'
            })
            return
        }
        if (!formValues.companyId) {
            Swal.fire({
                text: '회사를 선택해 주세요.',
                icon: 'warning',
                confirmButtonText: '확인'
            })
            return
        }

        setLoading(true)
        try {
            if (isEditMode) {
                await updateGateway(formValues)
            } else {
                await createGateway(formValues)
            }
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
                text: `게이트웨이 ${isEditMode ? '수정' : '추가'}에 실패했습니다.`,
                icon: 'error',
                confirmButtonText: '확인'
            })
        } finally {
            setLoading(false)
        }
    }

    const handleDelete = async () => {
        if (!formValues.gwId) return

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
                await deleteGateway(formValues.gwId)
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

    const handleClose = () => {
        if (onClose) {
            onClose();
        }
    };


    return (
        <>
            <div
                id='kt_gateway_drawer'
                className={`bg-white drawer drawer-end ${isShow ? 'drawer-on' : ''}`}
                style={{ zIndex: 107, position: 'fixed', top: 0, right: 0, width: '500px', height: '100%', display: isShow ? 'block' : 'none' }}
            >
                <div className='card shadow-none rounded-0 w-100'>
                    <div className='card-header' id='kt_gateway_drawer_header'>
                        <h3 className='card-title fw-bolder text-gray-900'>{isEditMode ? '게이트웨이 수정' : '게이트웨이 추가'}</h3>
                        <div className='card-toolbar'>
                            <button
                                type='button'
                                className='btn btn-sm btn-icon btn-active-light-primary me-n5'
                                id='kt_gateway_drawer_close'
                                onClick={handleClose}
                            >
                                <KTIcon iconName='cross' className='fs-1' />
                            </button>
                        </div>
                    </div>
                    <div className='card-body position-relative' id='kt_gateway_drawer_body'>

                        <div className='row mb-2 d-flex align-items-center'>
                            <div className="col-lg-4">
                                <label className="col-form-label required fs-6 text-gray-600 fw-semibold">설치회사</label>
                            </div>
                            <div className='col-lg-8 fv-row'>
                                <div className='input-group'>
                                    <input type='text' className='form-control form-control-sm' value={companyName} readOnly placeholder='회사를 선택하세요' />
                                    {isAdmin && (
                                        <button className='btn btn-white btn-sm px-3' type='button' onClick={() => setShowCompanyModal(true)}>
                                            <KTIcon iconName='magnifier' className='fs-2' />
                                        </button>
                                    )}
                                </div>
                            </div>
                        </div>
                        <div className='row mb-2 d-flex align-items-center'>
                            <div className="col-lg-4">
                                <label className="col-form-label fs-6 text-gray-600 fw-semibold">설치위치</label>
                            </div>
                            <div className='col-lg-8 fv-row'>
                                <select className='form-select form-select-sm' name='locationId' value={formValues.locationId || ''} onChange={handleChange} >
                                    <option value=''>선택</option>
                                    {locations.map((loc) => (
                                        <option key={loc.locationId} value={loc.locationId}>
                                            {loc.locationName}
                                        </option>
                                    ))}
                                </select>

                            </div>
                        </div>
                        <div className='row mb-2 d-flex align-items-center'>
                            <div className="col-lg-4">
                                <label className="col-form-label fs-6 text-gray-600 fw-semibold">Serial No.</label>
                            </div>
                            <div className='col-lg-8 fv-row'>
                                <input type='text' className='form-control form-control-solid form-control-sm' name='gwSerial' value={formValues.gwSerial || ''} onChange={handleChange} readOnly={isEditMode} />
                            </div>
                        </div>
                        <div className='row mb-2 d-flex align-items-center'>
                            <div className="col-lg-4">
                                <label className="col-form-label required fs-6 text-gray-600 fw-semibold">게이트웨이 명</label>
                            </div>
                            <div className='col-lg-8 fv-row'>
                                <input type='text' className='form-control form-control-sm' name='gwName' value={formValues.gwName || ''} onChange={handleChange} />
                            </div>
                        </div>

                        <div className='row mb-2 d-flex align-items-center'>
                            <div className="col-lg-4">
                                <label className="col-form-label fs-6 text-gray-600 fw-semibold">만료여부</label>
                            </div>
                            <div className='col-lg-8 fv-row'>
                                <div className='form-check form-switch form-check-custom form-check-solid'>
                                    <input
                                        className='form-check-input'
                                        type='checkbox'
                                        name='expired'
                                        checked={formValues.expired === 'Y'}
                                        onChange={handleSwitchChange}
                                    />
                                </div>
                            </div>
                        </div>
                    </div>
                    <div className='card-footer py-5 text-center' id='kt_gateway_drawer_footer'>
                        <button className='btn btn-primary btn-sm' onClick={handleSubmit} disabled={loading}>
                            {loading ? '저장중...' : '저장'}
                        </button>
                        {isEditMode && (
                            <button className='btn btn-danger btn-sm ms-2' onClick={handleDelete} disabled={loading}>
                                삭제
                            </button>
                        )}
                    </div>
                </div>
            </div>
            {isShow && <div style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', backgroundColor: 'rgba(0, 0, 0, 0.4)', zIndex: 106 }} onClick={onClose}></div>}

            <CompanySelectModal
                show={showCompanyModal}
                handleClose={() => setShowCompanyModal(false)}
                onSelectCompany={handleSelectCompany}
            />
        </>
    )
}

export { GatewayDrawer }