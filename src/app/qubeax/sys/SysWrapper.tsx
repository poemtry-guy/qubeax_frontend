import { FC, lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import TopBarProgress from 'react-topbar-progress-indicator';
import { getCSSVariableValue } from '../../../_metronic/assets/ts/_utils';
import { WithChildren } from '../../../_metronic/helpers';

const CompanyPage = lazy(() => import('./company/CompanyPage'))
const CompanyDetailPage = lazy(() => import('./company/CompanyDetailPage'))
const MenuPage = lazy(() => import('./menus/MenuPage'))
const UserPage = lazy(() => import('./user/UserPage'))
const UserDetailPage = lazy(() => import('./user/UserDetailPage'))
const CodePage = lazy(() => import('./code/CodePage'))

const SystemWrapper: FC = () => {
	return (
		<SuspensedView>
			<Routes>
				<Route index element={<Navigate to='/sys/code' />} />
				<Route path='code' element={<CodePage />} />
				<Route path='company' element={<CompanyPage />} />
				<Route path='company/new' element={<CompanyDetailPage />} />
				<Route path='company/:id' element={<CompanyDetailPage />} />
				<Route path='menu' element={<MenuPage />} />
				<Route path='user' element={<UserPage />} />
				<Route path='user/new' element={<UserDetailPage />} />
				<Route path='user/:id' element={<UserDetailPage />} />
				<Route path='userdetail/:id' element={<UserDetailPage />} />
			</Routes>
		</SuspensedView>
	);
};

const SuspensedView: FC<WithChildren> = ({ children }) => {
	const baseColor = getCSSVariableValue('--bs-primary');
	TopBarProgress.config({
		barColors: {
			'0': baseColor,
		},
		barThickness: 1,
		shadowBlur: 5,
	});
	return <Suspense fallback={<TopBarProgress />}>{children}</Suspense>;
};

export default SystemWrapper;
