// Реальная структура ответа WB API
export interface WBApiResponse {
    response: {
        data: WBTariffsBoxData;
    };
}

export interface WBTariffsBoxData {
    dtNextBox: string;
    dtTillMax: string;
    warehouseList: WBWarehouseTariff[];
}

export interface WBWarehouseTariff {
    warehouseName: string;
    boxDeliveryCoefExpr: string; // Коэффициент доставки (было boxDeliveryAndStorageExpr)
    boxDeliveryBase: string; // API возвращает строки!
    boxDeliveryLiter: string;
    boxStorageBase: string;
    boxStorageCoefExpr: string; // Коэффициент хранения
    boxStorageLiter: string;
    geoName?: string;
    // Marketplace поля (могут быть "-")
    boxDeliveryMarketplaceBase?: string;
    boxDeliveryMarketplaceCoefExpr?: string;
    boxDeliveryMarketplaceLiter?: string;
}
