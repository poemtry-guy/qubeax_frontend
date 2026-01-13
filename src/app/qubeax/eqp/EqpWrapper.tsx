import { FC, lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import TopBarProgress from 'react-topbar-progress-indicator';
import { getCSSVariableValue } from '../../../_metronic/assets/ts/_utils';
import { WithChildren } from '../../../_metronic/helpers';

const MapPage = lazy(() => import('./map/MapPage'))
const GatewayPage = lazy(() => import('./map/GatewayPage'))
const ServerPage = lazy(() => import('./server/ServerPage'))
const ThresholdPage = lazy(() => import('./map/ThresholdPage'))
const AutocontrolPage = lazy(() => import('./automation/AutomationPage'))

const EqpWrapper: FC = () => {
    return (
        <SuspensedView>
            <Routes>
                <Route index element={<Navigate to='/eqp/map' />} />
                <Route path='map' element={<MapPage />} />
                <Route path='gateway' element={<GatewayPage />} />
                <Route path='server' element={<ServerPage />} />
                <Route path='threshold' element={<ThresholdPage />} />
                <Route path='autocontrol' element={<AutocontrolPage />} />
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

export default EqpWrapper;
