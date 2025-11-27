import cron from "node-cron";
import type { ScheduledTask } from "node-cron";
import env from "#config/env/env.js";
import { wbApiService } from "./wb-api.service.js";
import { databaseService } from "./database.service.js";
import { googleSheetsService } from "./google-sheets.service.js";
import { getLogger } from "../utils/logger.js";
import { withRetry } from "../utils/retry.js";

const logger = getLogger("SchedulerService");

export class SchedulerService {
    private tasks: ScheduledTask[] = [];

    /**
     * Запуск всех задач по расписанию
     */
    public start(): void {
        logger.info("Starting scheduler...");

        // Задача 1: Получение тарифов WB и сохранение в БД
        logger.info(`Scheduling tariff fetch job: ${env.CRON_FETCH_TARIFFS}`);
        const fetchTask = cron.schedule(env.CRON_FETCH_TARIFFS, async () => {
            await this.runFetchTariffsJob();
        });
        this.tasks.push(fetchTask);

        // Задача 2: Обновление Google Sheets
        logger.info(`Scheduling sheets update job: ${env.CRON_UPDATE_SHEETS}`);
        const updateTask = cron.schedule(env.CRON_UPDATE_SHEETS, async () => {
            await this.runUpdateSheetsJob();
        });
        this.tasks.push(updateTask);
    }

    /**
     * Остановка всех задач
     */
    public stop(): void {
        logger.info("Stopping scheduler...");
        for (const task of this.tasks) {
            task.stop();
        }
        this.tasks = [];
        logger.info("Scheduler stopped");
    }

    /**
     * Выполнение задачи получения тарифов
     */
    public async runFetchTariffsJob(): Promise<void> {
        try {
            logger.info("Running fetch tariffs job...");
            const today = new Date().toISOString().split("T")[0]; // YYYY-MM-DD

            // 1. Получаем тарифы с retry
            const tariffsData = await withRetry(() => wbApiService.fetchBoxTariffs(today), { maxAttempts: 3, delayMs: 5000 });

            // 2. Сохраняем в БД
            await databaseService.saveTariffSnapshot(tariffsData, today);

            logger.info("Fetch tariffs job completed successfully");
        } catch (error) {
            logger.error("Fetch tariffs job failed", error);
        }
    }

    /**
     * Выполнение задачи обновления Google Sheets
     */
    public async runUpdateSheetsJob(): Promise<void> {
        try {
            logger.info("Running update sheets job...");

            // 1. Получаем актуальные тарифы из БД
            const tariffs = await databaseService.getLatestTariffs();

            if (tariffs.length === 0) {
                logger.warn("No tariffs found to update sheets");
                return;
            }

            // 2. Обновляем таблицы
            await googleSheetsService.updateAllSheetsWithTariffs(tariffs);

            logger.info("Update sheets job completed successfully");
        } catch (error) {
            logger.error("Update sheets job failed", error);
        }
    }
}

export const schedulerService = new SchedulerService();
