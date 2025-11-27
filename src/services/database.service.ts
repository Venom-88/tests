import knex from "#postgres/knex.js";
import { TariffSnapshot, WarehouseTariff, Spreadsheet } from "../types/database.types.js";
import { WBTariffsBoxData } from "../types/wb-api.types.js";
import { getLogger } from "../utils/logger.js";

const logger = getLogger("DatabaseService");

/**
 * Парсит строковое число из WB API (формат "123,45" или "-")
 */
function parseWBNumber(value: string | undefined): number | null {
    if (!value || value === "-") return null;
    const normalized = value.replace(",", ".");
    const num = parseFloat(normalized);
    return isNaN(num) ? null : num;
}

export class DatabaseService {
    /**
     * Сохранение снимка тарифов за день (Upsert)
     */
    public async saveTariffSnapshot(data: WBTariffsBoxData, date: string): Promise<void> {
        const trx = await knex.transaction();

        try {
            logger.info(`Saving tariff snapshot for date: ${date}`);

            // 1. Upsert snapshot
            const [snapshot] = await trx<TariffSnapshot>("tariff_snapshots")
                .insert({
                    fetch_date: new Date(date),
                    dt_next_box: data.dtNextBox ? new Date(data.dtNextBox) : null,
                    dt_till_max: data.dtTillMax ? new Date(data.dtTillMax) : null,
                    updated_at: new Date(),
                })
                .onConflict("fetch_date")
                .merge(["dt_next_box", "dt_till_max", "updated_at"])
                .returning("*");

            if (!snapshot) {
                throw new Error("Failed to save snapshot");
            }

            // 2. Удаляем старые тарифы для этого snapshot (чтобы перезаписать актуальными)
            await trx("warehouse_tariffs").where("snapshot_id", snapshot.id).delete();

            // 3. Подготавливаем данные для вставки
            const tariffsToInsert = data.warehouseList.map((wh) => ({
                snapshot_id: snapshot.id,
                warehouse_name: wh.warehouseName,
                box_delivery_storage_expr: wh.boxDeliveryCoefExpr, // Коэффициент доставки
                box_delivery_base: parseWBNumber(wh.boxDeliveryBase),
                box_delivery_liter: parseWBNumber(wh.boxDeliveryLiter),
                box_storage_base: parseWBNumber(wh.boxStorageBase),
                box_storage_liter: parseWBNumber(wh.boxStorageLiter),
            }));

            // 4. Вставляем тарифы (batch insert)
            if (tariffsToInsert.length > 0) {
                await trx("warehouse_tariffs").insert(tariffsToInsert);
            }

            await trx.commit();
            logger.info(`Successfully saved ${tariffsToInsert.length} tariffs for snapshot #${snapshot.id}`);
        } catch (error) {
            await trx.rollback();
            logger.error("Error saving tariff snapshot", error);
            throw error;
        }
    }

    /**
     * Получение актуальных тарифов (последний снимок)
     * Отсортированы по коэффициенту (box_delivery_storage_expr) по возрастанию
     */
    public async getLatestTariffs(): Promise<WarehouseTariff[]> {
        try {
            // Находим последний snapshot
            const lastSnapshot = await knex<TariffSnapshot>("tariff_snapshots")
                .orderBy("fetch_date", "desc")
                .first();

            if (!lastSnapshot) {
                logger.warn("No tariff snapshots found");
                return [];
            }

            // Получаем тарифы для этого snapshot
            const tariffs = await knex<WarehouseTariff>("warehouse_tariffs")
                .where("snapshot_id", lastSnapshot.id)
                .orderByRaw("CAST(NULLIF(box_delivery_storage_expr, '-') AS DECIMAL) ASC");
            // Примечание: box_delivery_storage_expr - строка, может быть "-", сортируем как числа

            return tariffs;
        } catch (error) {
            logger.error("Error fetching latest tariffs", error);
            throw error;
        }
    }

    /**
     * Получение списка ID Google таблиц
     */
    public async getAllSpreadsheetIds(): Promise<string[]> {
        try {
            const result = await knex<Spreadsheet>("spreadsheets").select("spreadsheet_id");
            return result.map((row) => row.spreadsheet_id);
        } catch (error) {
            logger.error("Error fetching spreadsheet IDs", error);
            throw error;
        }
    }
}

export const databaseService = new DatabaseService();
