import axios from "axios";
import env from "#config/env/env.js";
import { WarehouseTariff } from "../types/database.types.js";
import { databaseService } from "./database.service.js";
import { getLogger } from "../utils/logger.js";

const logger = getLogger("GoogleSheetsService");

export class GoogleSheetsService {
    private readonly appsScriptUrl: string;

    constructor() {
        this.appsScriptUrl = env.GOOGLE_APPS_SCRIPT_URL;
    }

    /**
     * Обновление всех таблиц актуальными тарифами
     */
    public async updateAllSheetsWithTariffs(tariffs: WarehouseTariff[]): Promise<void> {
        try {
            const spreadsheetIds = await databaseService.getAllSpreadsheetIds();

            if (spreadsheetIds.length === 0) {
                logger.warn("No spreadsheet IDs found in database");
                return;
            }

            logger.info(`Found ${spreadsheetIds.length} spreadsheets to update`);

            // Подготовка данных для отправки (заголовки + строки)
            const header = [
                "Склад",
                "Коэффициент",
                "Доставка (База)",
                "Доставка (Литр)",
                "Хранение (База)",
                "Хранение (Литр)"
            ];

            const rows = tariffs.map(t => [
                t.warehouse_name,
                t.box_delivery_storage_expr,
                t.box_delivery_base,
                t.box_delivery_liter,
                t.box_storage_base,
                t.box_storage_liter
            ]);

            const data = [header, ...rows];

            // Обновляем каждую таблицу
            for (const spreadsheetId of spreadsheetIds) {
                await this.updateSheet(spreadsheetId, data);
            }

            logger.info("All spreadsheets updated successfully");
        } catch (error) {
            logger.error("Error updating spreadsheets", error);
            throw error;
        }
    }

    /**
     * Отправка данных в конкретную таблицу через Apps Script
     */
    private async updateSheet(spreadsheetId: string, data: any[][]): Promise<void> {
        try {
            logger.info(`Updating spreadsheet: ${spreadsheetId}`);

            const payload = {
                spreadsheetId: spreadsheetId,
                sheetName: "stocks_coefs",
                data: data
            };

            // Apps Script Web App ожидает POST запрос. 
            // Важно: Apps Script может возвращать 302 редирект, axios обычно следует за ним.
            const response = await axios.post(this.appsScriptUrl, payload, {
                headers: {
                    "Content-Type": "application/json"
                }
            });

            if (response.data && response.data.success) {
                logger.info(`Successfully updated spreadsheet ${spreadsheetId}`);
            } else {
                logger.warn(`Apps Script returned error for ${spreadsheetId}:`, response.data);
            }
        } catch (error) {
            if (axios.isAxiosError(error)) {
                logger.error(`Failed to update spreadsheet ${spreadsheetId}: ${error.message}`, error.response?.data);
            } else {
                logger.error(`Failed to update spreadsheet ${spreadsheetId}`, error);
            }
            // Не прерываем цикл обновлений из-за одной ошибки
        }
    }
}

export const googleSheetsService = new GoogleSheetsService();
