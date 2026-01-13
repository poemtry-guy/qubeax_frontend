
import { FC } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../../../app/modules/auth'
import { Languages } from './Languages'
import { toAbsoluteUrl } from '../../../helpers'
import { useQuery } from '@tanstack/react-query'

const HeaderUserMenu: FC = () => {
	const { currentUser, logout } = useAuth()

	// const { data: alarmCount } = useQuery<number>({
	//     queryKey: ['alarmCount'],
	//     queryFn: () => getAlarmCount(),
	//     refetchInterval: 60000, // Refetch every 60 seconds
	// })

	return (
		<div
			className='menu menu-sub menu-sub-dropdown menu-column menu-rounded menu-gray-800 menu-state-bg menu-state-primary fw-bold py-4 fs-6 w-275px'
			data-kt-menu='true'
			data-popper-placement='bottom-start'
		>
			<div className='menu-item px-3'>
				<div className='menu-content d-flex align-items-center px-3'>
					<div className='symbol symbol-50px me-5'>
						<div className="symbol-label fs-2 fw-bold bg-info text-inverse-info">{currentUser?.name.substring(0, 1)}</div>
					</div>

					<div className='d-flex flex-column'>
						<div className='fw-bolder d-flex align-items-center fs-5'>
							{currentUser?.name}
							<span className='badge badge-light-success fw-bolder fs-8 px-2 py-1 ms-2'>{currentUser?.userRole}</span>
						</div>
						<a href='#' className='fw-bold text-muted text-hover-primary fs-7'>
							{currentUser?.companyName}
						</a>
					</div>
				</div>
			</div>

			<div className='separator my-2'></div>

			<div className='menu-item px-5'>
				<Link to={`/sys/userdetail/${currentUser?.userId}`} className='menu-link px-5'>
					사용자 계정
				</Link>
			</div>

			{/* <div className='menu-item px-5'>
				<Link to={'/log/alarm'} className='menu-link px-5'>
					<span className='menu-text'>알람</span>
                    {alarmCount !== undefined && alarmCount > 0 && (
					<span className='menu-badge'>
						<span className='badge badge-light-danger badge-circle fw-bolder fs-7'>{alarmCount}</span>
					</span>
                    )}
				</Link>
			</div> */}

			<div className='menu-item px-5'>
				<a onClick={logout} className='menu-link px-5'>
					로그아웃
				</a>
			</div>
		</div>
	)
}

export { HeaderUserMenu }
