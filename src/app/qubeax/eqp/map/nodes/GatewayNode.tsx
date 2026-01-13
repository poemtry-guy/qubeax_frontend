import React from 'react';
import { Handle, Position } from 'reactflow';
import { KTIcon } from '../../../../../_metronic/helpers' // Adjusted path to _metronic
import { EqpGateway } from '../core/_models'; // Import EqpGateway
import ButtonHandle from './ButtonHandle';
import { useSensorStore } from '../../../stores/useSensorStore';

interface GatewayNodeData extends EqpGateway { // Extend EqpGateway
	iconName?: string; // Optional icon name for KTIcon
	userRole?: string;
	onAddNode?: (gateway: EqpGateway) => void;
}

interface GatewayNodeProps {
	data: GatewayNodeData;
}

const GatewayNode: React.FC<GatewayNodeProps> = ({ data }) => {
	const { gwName, status: initialStatus, iconName, userRole, gwId } = data; // Directly use properties from EqpGateway
	const gatewayStatuses = useSensorStore((state) => state.gatewayStatuses);
	const status = gwId && gatewayStatuses[gwId] ? gatewayStatuses[gwId] : initialStatus;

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
		<div className={`card bg-light-${statusColor(status)} shadow-sm min-w-125px min-h-50px position-relative border border-gray-500`}>
			{data.status === 'N' && (
				<span className="badge badge-circle badge-danger position-absolute top-0 start-100 translate-middle">
					X
				</span>
			)}
			<div className="card-body text-center px-4 py-2">
				<div className="d-flex flex-row align-items-center gap-4">
					<img src='/media/icons/ico_gateway.png' alt={gwName} className={`w-25px h-25px`} style={{ filter: `${data.status === 'N' ? 'grayscale(100%)' : 'none'}` }} />
					<div className='d-flex flex-column align-items-center flex-grow-1 fw-semibold'>
						<h3 className="card-label fs-7 mb-1">{gwName}</h3>
						<span className={`badge badge-${statusBadgeColor(status)}`}>{status == 'Y' ? 'Connected' : status == 'N' ? 'Disconnected' : 'Unknown'}</span>
					</div>
				</div>
			</div>
			<Handle type="target" position={Position.Left} />
			{userRole === 'ADMIN' ? ( // Only show add button for ADMINs
				<ButtonHandle
					type="source"
					position={Position.Right}
					onAdd={() => data.onAddNode && data.onAddNode(data)}
					style={{ top: '50%', background: '#555' }}
				/>
			) : (
				<Handle type="source" position={Position.Right} />
			)}
		</div>
	);
};

export default GatewayNode;
