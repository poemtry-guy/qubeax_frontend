import { FC, lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import TopBarProgress from 'react-topbar-progress-indicator'
import { getCSSVariableValue } from '../../../_metronic/assets/ts/_utils'
import { WithChildren } from '../../../_metronic/helpers'

const TimeSeriesPage = lazy(() => import('./TimeSeriesPage'))
const TrendStatPage = lazy(() => import('./TrendStatPage'))
const CompareStatPage = lazy(() => import('./CompareStatPage'))

const StatWrapper: FC = () => {
    return (
        <SuspensedView>
            <Routes>
                <Route index element={<Navigate to='/stat/timeseries' />} />
                <Route path='timeseries' element={<TimeSeriesPage />} />
                <Route path='trend' element={<TrendStatPage />} />
                <Route path='compare' element={<CompareStatPage />} />
            </Routes>
        </SuspensedView>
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

export default StatWrapper
