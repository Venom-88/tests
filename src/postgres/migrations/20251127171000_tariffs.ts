import { Knex } from "knex";

export async function up(knex: Knex): Promise<void> {
    // Таблица снимков тарифов (общая информация за день)
    await knex.schema.createTable("tariff_snapshots", (table) => {
        table.increments("id").primary();
        table.date("fetch_date").notNullable().unique(); // Дата, за которую получены тарифы
        table.date("dt_next_box").nullable(); // Дата следующей поставки
        table.date("dt_till_max").nullable(); // Максимальная дата
        table.timestamps(true, true); // created_at, updated_at
    });

    // Таблица тарифов по складам
    await knex.schema.createTable("warehouse_tariffs", (table) => {
        table.increments("id").primary();
        table.integer("snapshot_id").unsigned().notNullable()
            .references("id").inTable("tariff_snapshots").onDelete("CASCADE");
        
        table.string("warehouse_name").notNullable();
        table.string("box_delivery_storage_expr").notNullable(); // Коэффициент
        table.decimal("box_delivery_base", 10, 2).nullable();
        table.decimal("box_delivery_liter", 10, 2).nullable();
        table.decimal("box_storage_base", 10, 2).nullable();
        table.decimal("box_storage_liter", 10, 2).nullable();

        // Индексы
        table.index(["snapshot_id"]);
        table.unique(["snapshot_id", "warehouse_name"]); // Уникальность склада в рамках одного снимка
    });
}

export async function down(knex: Knex): Promise<void> {
    await knex.schema.dropTableIfExists("warehouse_tariffs");
    await knex.schema.dropTableIfExists("tariff_snapshots");
}
