import { useQuery } from '@tanstack/react-query';
import { FC, useMemo, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageTitle, PageLink } from '../../../../_metronic/layout/core';
import { KTCard, KTCardBody, KTIcon, KTTable, KTTableHeader } from '../../../../_metronic/helpers';
import { Company } from './core/_models';
import { getCompanies } from './core/_requests';
import { Pagination } from '../../../components/pagination/Pagination';
import { useAuth } from '../../../modules/auth';
import Swal from 'sweetalert2';

const CompanyPage: FC = () => {
	const navigate = useNavigate();
	const { currentUser } = useAuth();
	const [searchTerm, setSearchTerm] = useState('')
	const [query, setQuery] = useState('')
	const [currentPage, setCurrentPage] = useState(1)
	const [pageSize, setPageSize] = useState(10)
	const [sort, setSort] = useState<{ key: string; order: 'asc' | 'desc' }>({ key: 'companyId', order: 'asc' });

	const onSort = (sort: { key: string; order: 'asc' | 'desc' }) => {
		setSort(sort)
		setCurrentPage(1)
	}

	useEffect(() => {
		if (currentUser) {
			if (currentUser.userRole === 'MANAGER') {
				navigate(`/sys/company/${currentUser.companyId}`, { replace: true });
			} else if (currentUser.userRole !== 'ADMIN') {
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

	const { data, isLoading, isError } = useQuery({
		queryKey: ['companies', query, currentPage, pageSize, sort],
		queryFn: () => getCompanies(`page=${currentPage - 1}&size=${pageSize}&sort=${sort.key},${sort.order}&${query}`),
		placeholderData: (previousData) => previousData,
	})

	const companies = useMemo(() => data?.content || [], [data])
	const totalPage = useMemo(() => data?.totalPages || 0, [data])

	const handleNew = () => {
		navigate('/sys/company/new');
	}

	const handleRowClick = (company: Company) => {
		navigate(`/sys/company/${company.companyId}`);
	}

	const headers = useMemo(
		() => [
			{ key: 'companyName', value: '회사명', className: 'min-w-100px', sortable: true },
			{ key: 'regNo', value: '사업자번호', className: 'min-w-100px', sortable: true },
			{ key: 'ceoName', value: '대표자명', className: 'min-w-80px', sortable: true },
			{ key: 'addrMain', value: '주소', className: 'min-w-150px', sortable: false },
			{ key: 'expired', value: '만료여부', className: 'min-w-80px', sortable: true },
			{ key: 'approval', value: '승인여부', className: 'min-w-80px', sortable: true },
			{ key: 'insertDt', value: '작성일자', className: 'min-w-100px', sortable: true },
		],
		[]
	)

	const handleSearch = () => {
		setCurrentPage(1)
		setQuery(`keyword=${searchTerm}`)
	}

	const handlePageChange = (page: number) => {
		setCurrentPage(page)
	}

	return (
		<>
			<KTCard className='mb-5'>
				<KTCardBody className='d-flex justify-content-between align-items-center py-4'>
					<div className='d-flex align-items-center'>
						<div className='d-flex align-items-center position-relative my-1'>
							<KTIcon iconName='magnifier' className='fs-3 position-absolute ms-2' />
							<input
								type='text'
								className='form-control form-control-sm w-250px ps-10'
								placeholder='회사명, 사업자등록번호'
								value={searchTerm}
								onChange={(e) => setSearchTerm(e.target.value)}
								onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
							/>
						</div>
						<button type='button' className='btn btn-outline btn-sm btn-active-light-primary ms-2' onClick={handleSearch}>
							<KTIcon iconName='magnifier' className='fs-3' />
							검색
						</button>
					</div>
					<div className="card-toolbar">
						<button type='button' className='btn btn-primary btn-sm' onClick={handleNew}>
							<KTIcon iconName='plus' className='fs-3' />
							신규
						</button>
					</div>
				</KTCardBody>
			</KTCard>

			<KTCard>
				<KTCardBody className='py-5'>
					<KTTable>
						<KTTableHeader headers={headers} onSort={onSort} sort={sort} />
						<tbody className='text-gray-600 text-center border-bottom fw-bold'>
							{isLoading ? (
								<tr>
									<td colSpan={headers.length} className='text-center'>
										로딩 중...
									</td>
								</tr>
							) : isError ? (
								<tr>
									<td colSpan={headers.length} className='text-center'>
										데이터 조회 중 오류가 발생했습니다.
									</td>
								</tr>
							) : companies.length > 0 ? (
								companies.map((company) => (
									<tr key={company.companyId} onClick={() => handleRowClick(company)} style={{ cursor: 'pointer' }}>
										<td>{company.companyName}</td>
										<td>{company.regNo}</td>
										<td>{company.ceoName}</td>
										<td className='text-start'>{company.addrMain}</td>
										<td>
											<span className={`badge badge-lg badge-light-${company.expired === 'Y' ? 'danger' : 'success'}`}>
												{company.expired === 'Y' ? '만료' : '사용'}
											</span>
										</td>
										<td>
											<span className={`badge badge-lg badge-light-${company.approval === 'Y' ? 'success' : 'warning'}`}>
												{company.approval === 'Y' ? '승인' : '대기'}
											</span>
										</td>
										<td>{company.insertDt?.replace('T', ' ')}</td>
									</tr>
								))
							) : (
								<tr>
									<td colSpan={headers.length} className='text-center'>
										조회된 데이터가 없습니다.
									</td>
								</tr>
							)}
						</tbody>
					</KTTable>
					<Pagination
						currentPage={currentPage}
						totalPages={totalPage || 0}
						onPageChange={handlePageChange}
					/>
				</KTCardBody>
			</KTCard>
		</>
	)
}

const CompanyPageWrapper: FC = () => {
	return (
		<>
			<PageTitle breadcrumbs={companyBreadcrumbs}>회사 정보 관리</PageTitle>
			<CompanyPage />
		</>
	)
}

const companyBreadcrumbs: Array<PageLink> = [
	{
		title: '시스템 관리',
		path: '',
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

export default CompanyPageWrapper