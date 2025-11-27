import knex, { migrate, seed } from "#postgres/knex.js";
import { schedulerService } from "./services/scheduler.service.js";
import { getLogger } from "./utils/logger.js";

const logger = getLogger("App");

logger.info("Starting application...");

await migrate.latest();
await seed.run();

logger.info("Migrations and seeds completed");

// Запуск планировщика
schedulerService.start();

logger.info("Scheduler started. Application is running.");

// Graceful shutdown
async function shutdown(signal: string): Promise<void> {
    logger.info(`${signal} received. Shutting down gracefully...`);
    
    // Останавливаем планировщик
    schedulerService.stop();
    
    // Закрываем пул соединений с БД
    await knex.destroy();
    
    logger.info("Cleanup completed. Exiting.");
    process.exit(0);
}

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));