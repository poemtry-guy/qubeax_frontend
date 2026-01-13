import { useIntl } from 'react-intl'
import { KTIcon } from '../../../helpers'
import { AsideMenuItemWithSub } from './AsideMenuItemWithSub'
import { AsideMenuItem } from './AsideMenuItem'
import { useAuth } from '../../../../app/modules/auth/core/Auth' // Added import

export function AsideMenuMain() {
	const intl = useIntl()
	const { currentUser } = useAuth()
	const isAdmin = currentUser?.userRole === 'ADMIN'
	const isManager = currentUser?.userRole === 'MANAGER'
	const isUser = currentUser?.userRole === 'USER'

	return (
		<>
			<AsideMenuItem
				to={isAdmin ? '/dashboard' : '/dashboard'}
				icon='element-11'
				title={intl.formatMessage({ id: 'MENU.DASHBOARD' })}
			/>
			<AsideMenuItem
				to={isAdmin ? '/dashboard/power' : '/dashboard/power'}
				icon='flash-circle'
				title='전력량'
			/>

			<div className='menu-item'>
				<div className='menu-content pt-8 pb-2'>
					<span className='menu-section text-muted text-uppercase fs-8 ls-1'>시스템</span>
				</div>
			</div>

			<AsideMenuItemWithSub to='/eqp' title='설비정보' icon='abstract-26'>
				<AsideMenuItem to='/eqp/map' title='설비구성' hasBullet={true} />
				<AsideMenuItem to='/eqp/gateway' title='게이트웨이' hasBullet={true} />
				<AsideMenuItem to='/eqp/node' title='설비정보' hasBullet={true} />
				<AsideMenuItem to='/eqp/server' title='연동서버' hasBullet={true} />
				<AsideMenuItem to='/eqp/threshold' title='임계치설정' hasBullet={true} />
				<AsideMenuItem to='/eqp/autocontrol' title='자동제어설정' hasBullet={true} />
			</AsideMenuItemWithSub>

			{isAdmin && (
				<AsideMenuItemWithSub to='/file' title='배포파일' icon='update-file'>
					<AsideMenuItem to='/file/module' title='GW 모듈' hasBullet={true} />
					<AsideMenuItem to='/file/plugin' title='Plugin 파일' hasBullet={true} />
				</AsideMenuItemWithSub>
			)}

			<AsideMenuItemWithSub to='/sys' title='기본정보' icon='people'>
				<AsideMenuItem to='/sys/company' title='회사 정보' hasBullet={true} />
				<AsideMenuItem to='/sys/user' title='사용자 관리' hasBullet={true} />
				<AsideMenuItem to='/sys/code' title='코드 관리' hasBullet={true} />
				<AsideMenuItem to='/sys/design' title='대시보드 디자인' hasBullet={true} />
				<AsideMenuItem to='/sys/apikey' title='API Key' hasBullet={true} />
				<AsideMenuItem to={`/sys/userdetail/${currentUser?.userId}`} title='계정관리' hasBullet={true} />
			</AsideMenuItemWithSub>


			<div className='menu-item'>
				<div className='menu-content pt-8 pb-2'>
					<span className='menu-section text-muted text-uppercase fs-8 ls-1'>이력 및 통계</span>
				</div>
			</div>
			<AsideMenuItemWithSub to='/log' title='이력관리' icon='abstract-14'>
				<AsideMenuItem to='/log/control' title='제어이력' hasBullet={true} />
				<AsideMenuItem to='/log/data' title='데이터' hasBullet={true} />
				<AsideMenuItem to='/log/event' title='이벤트' hasBullet={true} />
				<AsideMenuItem to='/log/error' title='오류' hasBullet={true} />
				<AsideMenuItem to='/log/alarm' title='알람' hasBullet={true} />
			</AsideMenuItemWithSub>

			<AsideMenuItemWithSub to='/stat' title='통계' icon='graph-4'>
				<AsideMenuItem to='/stat/timeseries' title='시계열' hasBullet={true} />
				<AsideMenuItem to='/stat/trend' title='트렌드' hasBullet={true} />
				<AsideMenuItem to='/stat/compare' title='비교' hasBullet={true} />
			</AsideMenuItemWithSub>

		</>
	)
}
