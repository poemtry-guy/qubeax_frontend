import { FC, lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { MasterLayout } from '../../_metronic/layout/MasterLayout'
import TopBarProgress from 'react-topbar-progress-indicator'
import { getCSSVariableValue } from '../../_metronic/assets/ts/_utils'
import { WithChildren } from '../../_metronic/helpers'

const PrivateRoutes = () => {
	const DashboardPage = lazy(() => import('../qubeax/dashboard/DashboardWrapper'))
	const SystemPage = lazy(() => import('../qubeax/sys/SysWrapper'))
	const EqpPage = lazy(() => import('../qubeax/eqp/EqpWrapper'))
	const FilePage = lazy(() => import('../qubeax/sys/FileWrapper'))
	const LogPage = lazy(() => import('../qubeax/logs/LogWrapper'))
	const StatPage = lazy(() => import('../qubeax/stat/StatWrapper'))

	return (
		<Routes>
			<Route element={<MasterLayout />}>
				{/* Redirect to Dashboard after success login/registartion */}
				<Route path='auth/*' element={<Navigate to='/dashboard/power' />} />
				{/* Lazy Modules */}
				{/* Pages */}
				<Route
					path='dashboard/*'
					element={
						<SuspensedView>
							<DashboardPage />
						</SuspensedView>
					}
				/>
				<Route
					path='eqp/*'
					element={
						<SuspensedView>
							<EqpPage />
						</SuspensedView>
					}
				/>
				<Route
					path='sys/*'
					element={
						<SuspensedView>
							<SystemPage />
						</SuspensedView>
					}
				/>
				<Route
					path='file/*'
					element={
						<SuspensedView>
							<FilePage />
						</SuspensedView>
					}
				/>
				<Route
					path='log/*'
					element={
						<SuspensedView>
							<LogPage />
						</SuspensedView>
					}
				/>
				<Route
					path='stat/*'
					element={
						<SuspensedView>
							<StatPage />
						</SuspensedView>
					}
				/>
				{/* Page Not Found */}
				<Route path='*' element={<Navigate to='/error/404' />} />
			</Route>
		</Routes>
	)
}

const SuspensedView: FC<WithChildren> = ({ children }) => {
	const baseColor = getCSSVariableValue('--bs-primary')
	TopBarProgress.config({
		barColors: {
			'0': baseColor,
		},
		barThickness: 1,
		shadowBlur: 5,
	})
	return <Suspense fallback={<TopBarProgress />}>{children}</Suspense>
}

export { PrivateRoutes }
