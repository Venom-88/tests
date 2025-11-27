export interface TariffSnapshot {
    id: number;
    fetch_date: Date;
    dt_next_box: Date | null;
    dt_till_max: Date | null;
    created_at: Date;
    updated_at: Date;
}

export interface WarehouseTariff {
    id: number;
    snapshot_id: number;
    warehouse_name: string;
    box_delivery_storage_expr: string;
    box_delivery_base: number | null;
    box_delivery_liter: number | null;
    box_storage_base: number | null;
    box_storage_liter: number | null;
}

export interface Spreadsheet {
    spreadsheet_id: string;
}
