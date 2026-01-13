import { FC, lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import TopBarProgress from 'react-topbar-progress-indicator';
import { getCSSVariableValue } from '../../../_metronic/assets/ts/_utils';
import { WithChildren } from '../../../_metronic/helpers';

const DashboardPower = lazy(() => import('./DashboardPower'))

const DashboardWrapper: FC = () => {
    return (
        <SuspensedView>
            <Routes>
                <Route index element={<Navigate to='/dashboard/power' />} />
                <Route path='power' element={<DashboardPower />} />
            </Routes>
        </SuspensedView>
    )
}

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

export default DashboardWrapper
