import { migrate, seed } from "#postgres/knex.js";
import { schedulerService } from "../services/scheduler.service.js";
import { Command } from "commander";
const program = new Command();

program
    .command("migrate")
    .argument("[type]", "latest|rollback|status|down|up|list")
    .argument("[arg]", "version")
    .action(async (action, arg) => {
        if (!action) return;
        if (action === "latest") await migrate.latest();
        if (action === "rollback") await migrate.rollback();
        if (action === "down") await migrate.down(arg);
        if (action === "up") await migrate.up(arg);
        if (action === "list") await migrate.list();
        if (action === "make") await migrate.make(arg);
        process.exit(0);
    });
program.command("seed [action] [arg]").action(async (action, arg) => {
    if (!action) return;
    if (action === "run") await seed.run();
    if (action === "make") await seed.make(arg);
    process.exit(0);
});

// Ручной запуск задач для тестирования
program.command("run")
    .argument("<task>", "fetch-tariffs | update-sheets | all")
    .description("Manually run scheduler tasks")
    .action(async (task) => {
        console.log(`Running task: ${task}`);
        try {
            if (task === "fetch-tariffs" || task === "all") {
                await schedulerService.runFetchTariffsJob();
            }
            if (task === "update-sheets" || task === "all") {
                await schedulerService.runUpdateSheetsJob();
            }
            console.log("Task completed");
        } catch (error) {
            console.error("Task failed:", error);
        }
        process.exit(0);
    });

program.command("default", { isDefault: true }).action(() => {});
program.parse();
