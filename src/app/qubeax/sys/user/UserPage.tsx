import { useQuery } from '@tanstack/react-query';
import { FC, useMemo, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageTitle, PageLink } from '../../../../_metronic/layout/core';
import { KTCard, KTCardBody, KTIcon, KTTable, KTTableHeader } from '../../../../_metronic/helpers';
import { User } from './core/_models';
import { getUsers } from './core/_requests';
import { Pagination } from '../../../components/pagination/Pagination';

const UserPage: FC = () => {
    const navigate = useNavigate();
	const [searchTerm, setSearchTerm] = useState('')
	const [query, setQuery] = useState('')
	const [currentPage, setCurrentPage] = useState(1)
	const [pageSize, setPageSize] = useState(10)
    const [sort, setSort] = useState<{key: string; order: 'asc' | 'desc'}>({key: 'userId', order: 'asc'});

    const onSort = (sort: {key: string; order: 'asc' | 'desc'}) => {
        setSort(sort)
        setCurrentPage(1)
    }

	const { data, isLoading, isError } = useQuery({
		queryKey: ['users', query, currentPage, pageSize, sort],
		queryFn: () => getUsers(`page=${currentPage - 1}&size=${pageSize}&sort=${sort.key},${sort.order}&${query}`),
		placeholderData: (previousData) => previousData,
	})

	const users = useMemo(() => data?.content || [], [data])
	const totalPage = useMemo(() => data?.totalPages || 0, [data])

	const handleNew = () => {
		navigate('/sys/user/new');
	}

	const handleRowClick = (user: User) => {
		navigate(`/sys/user/${user.userId}`);
	}

	const headers = useMemo(
		() => [
			{ key: 'companyId', value: '회사', className: 'min-w-100px', sortable: true }, // Should be companyName
			{ key: 'loginId', value: '로그인ID', className: 'min-w-100px', sortable: true },
			{ key: 'name', value: '이름', className: 'min-w-100px', sortable: true },
			{ key: 'email', value: '이메일', className: 'min-w-150px', sortable: true },
			{ key: 'userRole', value: '권한', className: 'min-w-80px', sortable: true },
			{ key: 'expired', value: '만료여부', className: 'min-w-80px', sortable: true },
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
								placeholder='로그인ID, 이름, 이메일'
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
							) : users.length > 0 ? (
								users.map((user) => (
									<tr key={user.userId} onClick={() => handleRowClick(user)} style={{ cursor: 'pointer' }}>
										<td>{user.companyName}</td>
										<td>{user.loginId}</td>
										<td>{user.name}</td>
										<td>{user.email}</td>
										<td>{user.userRole}</td>
										<td>
											<span className={`badge badge-lg badge-light-${user.expired === 'Y' ? 'danger' : 'success'}`}>
												{user.expired === 'Y' ? '만료' : '사용'}
											</span>
										</td>
										<td>{user.insertDt?.replace('T', ' ')}</td>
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

const UserPageWrapper: FC = () => {
	return (
		<>
			<PageTitle breadcrumbs={userBreadcrumbs}>사용자 관리</PageTitle>
			<UserPage />
		</>
	)
}

const userBreadcrumbs: Array<PageLink> = [
	{
		title: '시스템 관리',
		path: '/sys',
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

export default UserPageWrapper
