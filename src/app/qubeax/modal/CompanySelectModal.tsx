import { FC, useState, useMemo } from 'react';
import { Modal } from 'react-bootstrap';
import { useQuery } from '@tanstack/react-query';
import { KTIcon, KTTable, KTTableHeader } from '../../../_metronic/helpers';
import { Pagination } from '../../components/pagination/Pagination';
import { Company } from '../sys/company/core/_models';
import { getCompanies } from '../sys/company/core/_requests';

type Props = {
	show: boolean;
	handleClose: () => void;
	onSelectCompany: (company: Company) => void;
};

const CompanySelectModal: FC<Props> = ({ show, handleClose, onSelectCompany }) => {
	const [searchTerm, setSearchTerm] = useState('');
	const [query, setQuery] = useState('');
	const [currentPage, setCurrentPage] = useState(1);
	const [pageSize, setPageSize] = useState(10);
	const [sort, setSort] = useState<{ key: string; order: 'asc' | 'desc' }>({ key: 'companyId', order: 'asc' });

	const { data, isLoading, isError } = useQuery({
		queryKey: ['companies', query, currentPage, pageSize, sort],
		queryFn: () => getCompanies(`page=${currentPage - 1}&size=${pageSize}&sort=${sort.key},${sort.order}&${query}`),
		placeholderData: (previousData) => previousData,
	});

	const companies = useMemo(() => data?.content || [], [data]);
	const totalPage = useMemo(() => data?.totalPages || 0, [data]);

	const headers = useMemo(
		() => [
			{ key: 'companyName', value: '회사명', className: 'min-w-100px', sortable: true },
			{ key: 'regNo', value: '사업자번호', className: 'min-w-100px', sortable: true },
			{ key: 'ceoName', value: '대표자명', className: 'min-w-80px', sortable: true },
		],
		[]
	);

	const handleSearch = () => {
		setCurrentPage(1);
		setQuery(`keyword=${searchTerm}`);
	};

	const handlePageChange = (page: number) => {
		setCurrentPage(page);
	};

	const handleRowClick = (company: Company) => {
		onSelectCompany(company);
		handleClose();
	};

	return (
		<Modal show={show} onHide={handleClose} size='lg' centered>
			<Modal.Header closeButton>
				<Modal.Title>회사 선택</Modal.Title>
			</Modal.Header>
			<Modal.Body>
				<div className='d-flex align-items-center justify-content-end mb-5'>
					<div className='d-flex align-items-center position-relative my-1'>
						<KTIcon iconName='magnifier' className='fs-3 position-absolute ms-2' />
						<input
							type='text'
							className='form-control form-control-sm ps-10'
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

				<KTTable>
					<KTTableHeader headers={headers} onSort={setSort} sort={sort} />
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
			</Modal.Body>
			<Modal.Footer>
				<button type='button' className='btn btn-sm btn-light' onClick={handleClose}>
					닫기
				</button>
			</Modal.Footer>
		</Modal>
	);
};

export default CompanySelectModal;
