import React, { CSSProperties } from 'react';
import { Handle, HandleProps } from 'reactflow';
import { KTIcon } from '../../../../../_metronic/helpers';

interface ButtonHandleProps extends HandleProps {
    onAdd?: (event: React.MouseEvent) => void;
    style?: CSSProperties;
}

const ButtonHandle: React.FC<ButtonHandleProps> = ({ onAdd, style, ...props }) => {
    return (
        <>
            <Handle
                {...props}
                style={{
                    ...style,
                    width: '7px',
                    height: '7px',
                    background: '#555',
                }}
            />
            <div
                id='kt_node_drawer_toggle'
                className="btn btn-icon btn-xs btn-circle btn-white border border-secondary shadow-sm"
                style={{
                    position: 'absolute',
                    top: '50%',
                    right: '-25px', // Position it to the right of the handle
                    transform: 'translateY(-50%)',
                    width: '20px',
                    height: '20px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    zIndex: 10,
                }}
                onClick={(e) => {
                    e.stopPropagation();
                    if (onAdd) onAdd(e);
                }}
            >
                <KTIcon iconName='plus' className='fs-5 text-primary' />
            </div>
        </>
    );
};

export default ButtonHandle;
