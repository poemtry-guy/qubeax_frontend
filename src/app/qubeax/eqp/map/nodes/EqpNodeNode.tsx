import React from 'react';
import { Handle, Position } from 'reactflow';
import { KTIcon } from '../../../../../_metronic/helpers';
import { EqpNode } from '../core/_models';
import ButtonHandle from './ButtonHandle'; // Import ButtonHandle
import { useSensorStore } from '../../../stores/useSensorStore';

interface EqpNodeData extends EqpNode {
	userRole?: string;
	onAddChild?: (event: React.MouseEvent, node: EqpNode) => void; // Callback for adding a child to this node
}

interface EqpNodeNodeProps {
	data: EqpNodeData;
}

const EqpNodeNode: React.FC<EqpNodeNodeProps> = ({ data }) => {
	const { nodeName, status: initialStatus, userRole, nodeId, netType } = data;
	const nodeStatuses = useSensorStore((state) => state.nodeStatuses);
	const status = nodeId && nodeStatuses[nodeId] ? nodeStatuses[nodeId] : initialStatus;
	const isNetworked = !!netType;

	const statusColor = (s: string | undefined) => { // status can be undefined now
		switch (s) {
			case 'Y': return 'white'; // Active
			case 'N': return 'danger'; // Disconnected
			default: return 'secondary'; // Unknown or other status
		}
	};

	const statusBadgeColor = (s: string | undefined) => { // status can be undefined now
		switch (s) {
			case 'Y': return 'success'; // Active
			case 'N': return 'danger'; // Disconnected
			default: return 'secondary'; // Unknown or other status
		}
	};

	return (
		<div className={`card bg-light-${isNetworked ? statusColor(status) : 'secondary'} shadow-sm min-w-125px min-h-50px position-relative border border-gray-500`}>
			{/* Badge for disconnected status, if applicable */}
			{isNetworked && status === 'N' && (
				<span className="badge badge-circle badge-danger position-absolute top-0 start-100 translate-middle">
					X
				</span>
			)}
			<div className="card-body text-center px-4 py-2">
				<div className="d-flex flex-row align-items-center gap-4">
					{/* <KTIcon iconName="element-11" className={`w-25px h-25px fs-2x`} style={{ filter: `${status === 'N' ? 'grayscale(100%)' : 'none'}` }} /> */}
					<img src='/media/icons/ico_plc.png' alt={nodeName} className={`w-25px h-25px`} style={{ filter: `${isNetworked && status === 'N' ? 'grayscale(100%)' : 'none'}` }} />
					<div className='d-flex flex-column align-items-center flex-grow-1 fw-semibold'>
						<h3 className="card-label fs-7 mb-1">{nodeName || 'Unnamed Node'}</h3>
						{isNetworked && (
							<span className={`badge badge-${statusBadgeColor(status)}`}>{status === 'Y' ? 'Active' : status === 'N' ? 'Disconnected' : 'Unknown'}</span>
						)}
					</div>
				</div>
			</div>
			<Handle type="target" position={Position.Left} />
			{userRole === 'ADMIN' ? ( // Only show add button for ADMINs
				<ButtonHandle
					type="source"
					position={Position.Right}
					onAdd={(e) => data.onAddChild && data.onAddChild(e, data)} // Assuming onAddChild will be passed
					style={{ top: '50%', background: '#555' }}
				/>
			) : (
				<Handle type="source" position={Position.Right} />
			)}
		</div>
	);
};

export default EqpNodeNode;
