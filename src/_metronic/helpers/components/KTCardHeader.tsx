import clsx from 'clsx'
import { FC } from 'react'
import { WithChildren } from '../react18MigrationHelpers'

type Props = {
    className?: string
    text?: string
    title?: string
    toolbar?: React.ReactNode
    id?: string
}

const KTCardHeader: FC<Props & WithChildren> = (props) => {
    const { className, text, title, toolbar, children, id } = props
    return (
        <div className={clsx('card-header', className)} id={id}>
            {(title || text) && (
                <h3 className='card-title fw-bolder text-gray-900'>{title || text}</h3>
            )}
            {toolbar && <div className='card-toolbar'>{toolbar}</div>}
            {children}
        </div>
    )
}

export { KTCardHeader }
