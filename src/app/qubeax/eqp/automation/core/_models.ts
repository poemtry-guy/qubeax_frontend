
export interface EqpAutomation {
    autoId?: string;
    companyId: number;
    autoName: string;
    isActive: string; // 'Y' | 'N'
    conditionJson: string; // JSON string
    actionJson: string; // JSON string
    description?: string;
    lastExecDt?: string;
    insertDt?: string;
    insertUser?: number;
    updateDt?: string;
    updateUser?: number;
}


// Interfaces for UI state helper (not strictly DB models but useful)
export interface AutomationCondition {
    type: 'GROUP' | 'ITEM';
    operator?: 'AND' | 'OR' | '>' | '<' | '=' | '!=';
    children?: AutomationCondition[];
    sensor_id?: string;
    value?: number | string;
}

export interface AutomationAction {
    control_id: string;
    value: string | number;
    delay_sec?: number;
}
