import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { FC, useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { PageTitle, PageLink } from '../../../../_metronic/layout/core';
import { KTCard, KTCardBody, KTIcon } from '../../../../_metronic/helpers';
import { Company, initialCompany } from './core/_models';
import { getCompanyById, createCompany, updateCompany, deleteCompany } from './core/_requests';
import Swal from 'sweetalert2';
import { useLayout } from '../../../../_metronic/layout/core'; // Import useLayout
import DaumPostcode from 'react-daum-postcode';
import { Modal } from 'react-bootstrap';
import CompanyLocationList from './CompanyLocationList';
import { useAuth } from '../../../modules/auth';

const CompanyDetailPage: FC = () => {
	const { id } = useParams<{ id: string }>();
	const navigate = useNavigate();
	const queryClient = useQueryClient();
	const { setPageContentClass } = useLayout(); // Use useLayout to get the setter
	const { currentUser } = useAuth();

	useEffect(() => {
		if (currentUser) {
			if (currentUser.userRole !== 'ADMIN' && currentUser.userRole !== 'MANAGER') {
				Swal.fire({
					text: "접근 권한이 없습니다.",
					icon: "error",
					buttonsStyling: false,
					confirmButtonText: "확인",
					customClass: {
						confirmButton: "btn btn-primary"
					}
				}).then(() => {
					navigate(-1);
				});
			}
		}
	}, [currentUser, navigate]);

	useEffect(() => {
		setPageContentClass('container'); // Set the class when component mounts
		return () => {
			setPageContentClass(''); // Clean up when component unmounts
		};
	}, [setPageContentClass]);

	const [formData, setFormData] = useState<Company>(initialCompany);
	const [errors, setErrors] = useState<{ [key: string]: string }>({});
	const [showPostcodeModal, setShowPostcodeModal] = useState(false);
	const [activeTab, setActiveTab] = useState('info');

	const numericId = id ? parseInt(id, 10) : undefined;
	const isNew = !numericId || isNaN(numericId)

	const { data: companyData, isLoading } = useQuery({
		queryKey: ['company', numericId],
		queryFn: () => (numericId ? getCompanyById(numericId) : Promise.resolve(undefined)),
		enabled: !!numericId && !isNaN(numericId),
	});

	useEffect(() => {
		if (isNew) {
			setFormData(initialCompany)
		} else if (companyData) {
			setFormData(companyData)
		}
	}, [isNew, companyData])

	const createMutation = useMutation({
		mutationFn: createCompany,
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ['companies'] });
			Swal.fire({
				title: '저장되었습니다.',
				icon: 'success',
				confirmButtonText: '확인',
			}).then(() => {
				navigate('/sys/company');
			});
		},
		onError: (error: any) => {
			const message = error.response?.data?.message || '저장 중 오류가 발생했습니다.';
			Swal.fire({
				title: '오류',
				text: message,
				icon: 'error',
				confirmButtonText: '확인',
			});
		},
	});

	const updateMutation = useMutation({
		mutationFn: updateCompany,
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ['companies'] });
			Swal.fire({
				title: '저장되었습니다.',
				icon: 'success',
				confirmButtonText: '확인',
			}).then(() => {
				navigate('/sys/company');
			});
		},
		onError: (error: any) => {
			const message = error.response?.data?.message || '수정 중 오류가 발생했습니다.';
			Swal.fire({
				title: '오류',
				text: message,
				icon: 'error',
				confirmButtonText: '확인',
			});
		},
	});

	const deleteMutation = useMutation({
		mutationFn: deleteCompany,
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ['companies'] });
			Swal.fire({
				title: '삭제되었습니다.',
				icon: 'success',
				confirmButtonText: '확인',
			}).then(() => {
				navigate('/sys/company');
			});
		},
		onError: (error: any) => {
			const message = error.response?.data?.message || '삭제 중 오류가 발생했습니다.';
			Swal.fire({
				title: '오류',
				text: message,
				icon: 'error',
				confirmButtonText: '확인',
			});
		},
	});

	const validate = (dataToValidate: Company) => { // Accept formData as argument
		const newErrors: { [key: string]: string } = {};

		if (!dataToValidate.companyName) newErrors.companyName = '회사명은 필수입니다.';

		if (!dataToValidate.regNo) {
			newErrors.regNo = '사업자번호는 필수입니다.';
		} else if (!/^\d{3}-\d{2}-\d{5}$/.test(dataToValidate.regNo)) {
			newErrors.regNo = '사업자번호 형식이 올바르지 않습니다. (000-00-00000)';
		}

		if (dataToValidate.corpNo && !/^\d{6}-\d{7}$/.test(dataToValidate.corpNo)) {
			newErrors.corpNo = '법인번호 형식이 올바르지 않습니다. (000000-0000000)';
		}
		if (!dataToValidate.ceoName) newErrors.ceoName = '대표자명은 필수입니다.';

		if (!dataToValidate.phone) {
			newErrors.phone = '전화번호는 필수입니다.';
		} else if (!/^\d{2,3}-\d{3,4}-\d{4}$/.test(dataToValidate.phone)) {
			newErrors.phone = '전화번호 형식이 올바르지 않습니다. (000-000(0)-0000)';
		}

		if (!dataToValidate.contactEmail) {
			newErrors.contactEmail = '이메일은 필수입니다.';
		} else if (!/^[\w-.]+@([\w-]+\.)+[\w-]{2,4}$/.test(dataToValidate.contactEmail)) {
			newErrors.contactEmail = '이메일 형식이 올바르지 않습니다.';
		}

		// Required fields
		if (!dataToValidate.zipcode) newErrors.zipcode = '우편번호는 필수입니다.';
		if (!dataToValidate.addrMain) newErrors.addrMain = '주소는 필수입니다.';

		setErrors(newErrors);
		return Object.keys(newErrors).length === 0;
	};

	const handleFormChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
		const { name, value } = e.target;
		setFormData({ ...formData, [name]: value });
		if (errors[name]) {
			setErrors({ ...errors, [name]: '' });
		}
	};

	const handleSwitchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
		const { name, checked } = e.target;
		setFormData({ ...formData, [name]: checked ? 'Y' : 'N' });
	};

	const formatRegNo = (value: string | undefined): string | undefined => {
		if (!value) return value;
		const cleaned = value.replace(/[^0-9]/g, '');
		if (cleaned.length === 10) { // 3-2-5 format
			return cleaned.replace(/(\d{3})(\d{2})(\d{5})/, '$1-$2-$3');
		}
		return value; // Return original if not 10 digits
	};

	const formatCorpNo = (value: string | undefined): string | undefined => {
		if (!value) return value;
		const cleaned = value.replace(/[^0-9]/g, '');
		if (cleaned.length === 13) { // 6-7 format
			return cleaned.replace(/(\d{6})(\d{7})/, '$1-$2');
		}
		return value; // Return original if not 13 digits
	};

	const formatPhone = (value: string | undefined): string | undefined => {
		if (!value) return value;
		const cleaned = value.replace(/[^0-9]/g, '');
		if (cleaned.length === 10) { // e.g., 02-1234-5678 or 010-123-4567 (will default to 3-3-4 if possible)
			if (cleaned.startsWith('02')) { // Seoul number
				return cleaned.replace(/(\d{2})(\d{4})(\d{4})/, '$1-$2-$3');
			}
			return cleaned.replace(/(\d{3})(\d{3})(\d{4})/, '$1-$2-$3');
		} else if (cleaned.length === 11) { // e.g., 010-1234-5678
			return cleaned.replace(/(\d{3})(\d{4})(\d{4})/, '$1-$2-$3');
		}
		return value;
	};

	const handlePostcodeComplete = (data: any) => {
		let fullAddress = data.address;
		let extraAddress = '';

		if (data.addressType === 'R') {
			if (data.bname !== '') {
				extraAddress += data.bname;
			}
			if (data.buildingName !== '') {
				extraAddress += (extraAddress !== '' ? `, ${data.buildingName}` : data.buildingName);
			}
			fullAddress += (extraAddress !== '' ? ` (${extraAddress})` : '');
		}

		setFormData({
			...formData,
			zipcode: data.zonecode,
			addrMain: fullAddress,
			addrSub: '', // Clear sub address for new selection
		});
		setShowPostcodeModal(false); // Close modal
	};

	const handleSave = () => {
		// Reformat fields before validation and saving
		const dataToSave = {
			...formData,
			regNo: formatRegNo(formData.regNo),
			corpNo: formatCorpNo(formData.corpNo),
			phone: formatPhone(formData.phone),
			fax: formatPhone(formData.fax), // Assuming fax also needs formatting
		};

		if (validate(dataToSave)) { // Pass reformatted data to validate
			// If validation passes, update formData state with reformatted values
			// to ensure UI reflects formatted values if user stays on page.
			setFormData(dataToSave);
			if (id) {
				updateMutation.mutate(dataToSave); // Use reformatted data
			} else {
				createMutation.mutate(dataToSave); // Use reformatted data
			}
		}
	};

	const handleDelete = () => {
		if (id) {
			Swal.fire({
				title: '삭제 확인',
				text: '관련 데이터가 모두 삭제됩니다. 삭제하시겠습니까?',
				icon: 'warning',
				showCancelButton: true,
				confirmButtonText: '삭제',
				cancelButtonText: '취소',
				customClass: {
					confirmButton: 'btn btn-danger',
					cancelButton: 'btn btn-light',
				},
			}).then((result) => {
				if (result.isConfirmed) {
					deleteMutation.mutate(parseInt(id, 10));
				}
			});
		}
	};

	if (isLoading && id) {
		return <div>Loading...</div>;
	}

	return (
		<>
			<div className='d-flex flex-wrap flex-stack mb-5'>
				<div className='d-flex align-items-center gap-2 gap-lg-2'>
					{currentUser?.userRole !== 'MANAGER' && (
						<button type='button' className='btn btn-sm p-0' onClick={() => navigate(-1)}>
							<KTIcon iconName='left' className='fs-2qx' />
						</button>
					)}
					<h3 className='fw-bold my-2'>회사정보 ({id ? '수정' : '추가'})</h3>
				</div>
				<div className='d-flex align-items-center gap-2 gap-lg-2'>
					<button type='button' className='btn btn-sm btn-primary' onClick={handleSave}>
						<KTIcon iconName='file-up' className='fs-3' />
						저장
					</button>
					{id && currentUser?.userRole !== 'MANAGER' && (
						<button type='button' className='btn btn-sm btn-danger' onClick={handleDelete}>
							<KTIcon iconName='trash' className='fs-3' />
							삭제
						</button>
					)}
					{currentUser?.userRole !== 'MANAGER' && (
						<button type='button' className='btn btn-sm btn-light' onClick={() => navigate(-1)}>
							<KTIcon iconName='cross-circle' className='fs-3' />
							취소
						</button>
					)}
				</div>
			</div>

			<div className='row'>
				<div className='col-lg-3'>
					{/* # 회사 기본 정보 및 이미지 업로드 */}
					<KTCard>
						<KTCardBody>
							<div className='d-flex flex-center flex-column'>
								<div className="">
									<img
										// src={formData.fileLogo || '/media/avatars/blank.png'}
										src={'/media/avatars/blank.png'}
										alt='Company Logo'
										className='w-150px h-150px mb-3'
									/>
								</div>
								<div className="">
									<img
										// src={formData.fileLogo || '/media/avatars/blank.png'}
										src={'/media/avatars/blank.png'}
										alt='Company Logo'
										className='w-150px h-150px mb-3'
									/>
								</div>
								<span className='fs-4 text-gray-800 text-hover-primary fw-bold mb-0'>
									{formData.companyName || '회사명 없음'}
								</span>
								<span className='fs-5 fw-semibold text-muted mb-6'>
									{formData.companyNameEn || '-'}
								</span>
							</div>
						</KTCardBody>
					</KTCard>
				</div>
				<div className='col-lg-9'>
					<KTCard>
						<div className='card-header'>
							<ul className='nav nav-stretch nav-line-tabs nav-line-tabs-2x border-transparent fs-5 fw-bold'>
								<li className='nav-item'>
									<a
										className={`nav-link text-active-primary pb-0 ${activeTab === 'info' ? 'active' : ''}`}
										onClick={() => setActiveTab('info')}
										style={{ cursor: 'pointer' }}
									>
										회사 정보
									</a>
								</li>
								<li className='nav-item'>
									<a
										className={`nav-link text-active-primary pb-0 ${activeTab === 'menu' ? 'active' : ''}`}
										onClick={() => setActiveTab('menu')}
										style={{ cursor: 'pointer' }}
									>
										메뉴 정보
									</a>
								</li>
								{id && (
									<li className='nav-item'>
										<a
											className={`nav-link text-active-primary pb-0 ${activeTab === 'location' ? 'active' : ''}`}
											onClick={() => setActiveTab('location')}
											style={{ cursor: 'pointer' }}
										>
											공장/지점
										</a>
									</li>
								)}
							</ul>
						</div>
						<KTCardBody>
							{activeTab === 'info' && (
								<>
									<div className='row mb-2 d-flex align-items-center'>
										<div className="col-lg-2">
											<label className="col-form-label required fs-6 text-gray-600 fw-semibold">회사명</label>
										</div>
										<div className='col-lg-4 fv-row'>
											<input type='text' name='companyName' className={`form-control form-control-sm ${errors.companyName ? 'is-invalid' : ''}`} value={formData.companyName || ''} onChange={handleFormChange} />
											{errors.companyName && <div className='fv-plugins-message-container invalid-feedback'>{errors.companyName}</div>}
										</div>
										<div className="col-lg-2">
											<label className="col-form-label fs-6 text-gray-600 fw-semibold">회사 영문명</label>
										</div>
										<div className='col-lg-4 fv-row'>
											<input type='text' name='companyNameEn' className='form-control form-control-sm' value={formData.companyNameEn || ''} onChange={handleFormChange} />
										</div>
									</div>
									<div className='row mb-2 d-flex align-items-center'>
										<div className="col-lg-2">
											<label className="col-form-label required fs-6 text-gray-600 fw-semibold">법인여부</label>
										</div>
										<div className='col-lg-4 fv-row'>
											<select name='companyType' className='form-select form-select-sm' value={formData.companyType || 'C'} onChange={handleFormChange}>
												<option value='C'>법인</option>
												<option value='P'>개인</option>
											</select>
										</div>
										<div className="col-lg-2">
											<label className="col-form-label required fs-6 text-gray-600 fw-semibold">대표자명</label>
										</div>
										<div className='col-lg-4 fv-row'>
											<input type='text' name='ceoName' className={`form-control form-control-sm ${errors.ceoName ? 'is-invalid' : ''}`} value={formData.ceoName || ''} onChange={handleFormChange} />
											{errors.ceoName && <div className='fv-plugins-message-container invalid-feedback'>{errors.ceoName}</div>}
										</div>
									</div>
									<div className='row mb-2 d-flex align-items-center'>
										<div className="col-lg-2">
											<label className="col-form-label required fs-6 text-gray-600 fw-semibold">사업자번호</label>
										</div>
										<div className='col-lg-4 fv-row'>
											<input type='text' name='regNo' className={`form-control form-control-sm ${errors.regNo ? 'is-invalid' : ''}`} value={formData.regNo || ''} onChange={handleFormChange} />
											{errors.regNo && <div className='fv-plugins-message-container invalid-feedback'>{errors.regNo}</div>}
										</div>
										<div className="col-lg-2">
											<label className="col-form-label fs-6 text-gray-600 fw-semibold">법인번호</label>
										</div>
										<div className='col-lg-4 fv-row'>
											<input type='text' name='corpNo' className={`form-control form-control-sm ${errors.corpNo ? 'is-invalid' : ''}`} value={formData.corpNo || ''} onChange={handleFormChange} />
											{errors.corpNo && <div className='fv-plugins-message-container invalid-feedback'>{errors.corpNo}</div>}
										</div>
									</div>
									<div className='row mb-2 d-flex align-items-center'>
										<div className="col-lg-2">
											<label className="col-form-label fs-6 text-gray-600 fw-semibold">업종</label>
										</div>
										<div className='col-lg-4 fv-row'>
											<input type='text' name='bizCategory' className='form-control form-control-sm' value={formData.bizCategory || ''} onChange={handleFormChange} />
										</div>
										<div className="col-lg-2">
											<label className="col-form-label fs-6 text-gray-600 fw-semibold">업태</label>
										</div>
										<div className='col-lg-4 fv-row'>
											<input type='text' name='bizType' className='form-control form-control-sm' value={formData.bizType || ''} onChange={handleFormChange} />
										</div>
									</div>
									<div className='row mb-2 d-flex align-items-center'>
										<div className="col-lg-2">
											<label className="col-form-label required fs-6 text-gray-600 fw-semibold">전화번호</label>
										</div>
										<div className='col-lg-4 fv-row'>
											<input type='text' name='phone' className={`form-control form-control-sm ${errors.phone ? 'is-invalid' : ''}`} value={formData.phone || ''} onChange={handleFormChange} />
											{errors.phone && <div className='fv-plugins-message-container invalid-feedback'>{errors.phone}</div>}
										</div>
										<div className="col-lg-2">
											<label className="col-form-label fs-6 text-gray-600 fw-semibold">팩스번호</label>
										</div>
										<div className='col-lg-4 fv-row'>
											<input type='text' name='fax' className='form-control form-control-sm' value={formData.fax || ''} onChange={handleFormChange} />
										</div>
									</div>
									<div className='row mb-2 d-flex align-items-center'>
										<div className="col-lg-2">
											<label className="col-form-label required fs-6 text-gray-600 fw-semibold">연락처 이메일</label>
										</div>
										<div className='col-lg-4 fv-row'>
											<input type='text' name='contactEmail' className={`form-control form-control-sm ${errors.contactEmail ? 'is-invalid' : ''}`} value={formData.contactEmail || ''} onChange={handleFormChange} />
											{errors.contactEmail && <div className='fv-plugins-message-container invalid-feedback'>{errors.contactEmail}</div>}
										</div>
										<div className="col-lg-2">
											<label className="col-form-label fs-6 text-gray-600 fw-semibold">계산서 이메일</label>
										</div>
										<div className='col-lg-4 fv-row'>
											<input type='text' name='billEmail' className='form-control form-control-sm' value={formData.billEmail || ''} onChange={handleFormChange} />
										</div>
									</div>
									<div className='row mb-2 d-flex align-items-center'>
										<div className="col-lg-2">
											<label className="col-form-label fs-6 text-gray-600 fw-semibold">우편번호</label>
										</div>
										<div className='col-lg-4 fv-row'>
											<div className='input-group'>
												<input type='text' name='zipcode' className='form-control form-control-sm form-control-solid' value={formData.zipcode || ''} onChange={handleFormChange} readOnly />
												<button className='btn btn-white btn-sm px-3' type='button' onClick={() => setShowPostcodeModal(true)}>
													<KTIcon iconName='magnifier' className='fs-3' />
												</button>
											</div>
											{errors.zipcode && <div className='fv-plugins-message-container invalid-feedback'>{errors.zipcode}</div>}
										</div>
									</div>
									<div className='row mb-2 d-flex align-items-center'>
										<div className="col-lg-2">
											<label className="col-form-label fs-6 text-gray-600 fw-semibold">주소</label>
										</div>
										<div className='col-lg-10 fv-row'>
											<input type='text' name='addrMain' className='form-control form-control-sm form-control-solid' value={formData.addrMain || ''} onChange={handleFormChange} readOnly />
											{errors.addrMain && <div className='fv-plugins-message-container invalid-feedback'>{errors.addrMain}</div>}
										</div>
									</div>
									<div className='row mb-2 d-flex align-items-center'>
										<div className="col-lg-2">
											<label className="col-form-label fs-6 text-gray-600 fw-semibold">상세주소</label>
										</div>
										<div className='col-lg-10 fv-row'>
											<input type='text' name='addrSub' className='form-control form-control-sm' value={formData.addrSub || ''} onChange={handleFormChange} />
										</div>
									</div>
									<div className='row mb-2 d-flex align-items-center'>
										<div className="col-lg-2">
											<label className="col-form-label fs-6 text-gray-600 fw-semibold">웹사이트</label>
										</div>
										<div className='col-lg-10 fv-row'>
											<input type='text' name='website' className='form-control form-control-sm' value={formData.website || ''} onChange={handleFormChange} />
										</div>
									</div>
									<div className='row mb-2 d-flex align-items-center'>
										<div className="col-lg-2">
											<label className="col-form-label fs-6 text-gray-600 fw-semibold">메모</label>
										</div>
										<div className='col-lg-10 fv-row'>
											<textarea name='memo' className='form-control form-control-sm' rows={3} value={formData.memo || ''} onChange={handleFormChange} />
										</div>
									</div>
									{currentUser?.userRole === 'ADMIN' && (
										<div className='row mb-2 d-flex align-items-center'>
											<div className="col-lg-2">
												<label className="col-form-label fs-6 text-gray-600 fw-semibold">만료여부</label>
											</div>
											<div className='col-lg-4 fv-row'>
												<div className='form-check form-switch form-check-custom form-check-solid'>
													<input className='form-check-input' type='checkbox' name='expired' id='expiredSwitch' checked={formData.expired === 'Y'} onChange={handleSwitchChange} />
													<label className='form-check-label' htmlFor='expiredSwitch'>
														{formData.expired === 'Y' ? '만료' : '사용'}
													</label>
												</div>
											</div>
											<div className="col-lg-2">
												<label className="col-form-label fs-6 text-gray-600 fw-semibold">승인여부</label>
											</div>
											<div className='col-lg-4 fv-row'>
												<div className='form-check form-switch form-check-custom form-check-solid'>
													<input className='form-check-input' type='checkbox' name='approval' id='approvalSwitch' checked={formData.approval === 'Y'} onChange={handleSwitchChange} />
													<label className='form-check-label' htmlFor='approvalSwitch'>
														{formData.approval === 'Y' ? '승인' : '대기'}
													</label>
												</div>
											</div>
										</div>
									)}
								</>
							)}
							{activeTab === 'location' && numericId && (
								<CompanyLocationList companyId={numericId} />
							)}
						</KTCardBody>
					</KTCard>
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
		</>
	);
};


const CompanyDetailPageWrapper: FC = () => {
	const { id } = useParams<{ id: string }>()
	const pageTitle = id ? '회사 정보 수정' : '회사 정보 추가'
	return (
		<>
			<PageTitle breadcrumbs={companyBreadcrumbs}>{pageTitle}</PageTitle>
			<CompanyDetailPage />
		</>
	)
}

const companyBreadcrumbs: Array<PageLink> = [
	{
		title: '시스템 관리',
		path: '/sys/company',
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


export default CompanyDetailPageWrapper;
