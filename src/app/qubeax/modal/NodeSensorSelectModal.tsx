import { FC } from 'react';
import { Modal, Button } from 'react-bootstrap';
import { KTIcon } from '../../../_metronic/helpers';
import { NodeSensorSelection, NodeSensorSelector, SelectionTarget, DisplayMode } from '../components/NodeSensorSelector';
import { EqpNode, EqpSensor, EqpControl } from '../eqp/map/core/_models';

type Props = {
    show: boolean;
    handleClose: () => void;
    onSelect: (selection: NodeSensorSelection) => void;
    companyId?: number;
    locationId?: number;
    title?: string;
    displayMode?: DisplayMode;
    selectableTargets?: SelectionTarget[];
    multiSelect?: boolean;
    selectedIds?: string[];
}

export const NodeSensorSelectModal: FC<Props> = ({
    show,
    handleClose,
    onSelect,
    companyId,
    locationId,
    title = '설비 선택',
    displayMode,
    selectableTargets,
    multiSelect = true,
    selectedIds
}) => {

    const handleSelection = (selection: NodeSensorSelection) => {
        onSelect(selection);
        if (!multiSelect) {
            handleClose();
        }
    };

    return (
        <Modal show={show} onHide={handleClose} size='lg'>
            <Modal.Header closeButton>
                <Modal.Title>{title}</Modal.Title>
            </Modal.Header>
            <Modal.Body>
                <NodeSensorSelector
                    companyId={companyId}
                    locationId={locationId}
                    onSelect={handleSelection}
                    displayMode={displayMode} // Or pass via props if needed
                    selectableTargets={selectableTargets}
                    height='400px'
                    selectedIds={selectedIds}
                />
            </Modal.Body>
            {multiSelect && (
                <Modal.Footer>
                    <Button variant='primary' onClick={handleClose}>
                        닫기
                    </Button>
                </Modal.Footer>
            )}
        </Modal>
    );
};
