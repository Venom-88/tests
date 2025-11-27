/**
 * @param {import("knex").Knex} knex
 * @returns {Promise<void>}
 */
export async function seed(knex) {
    // ID таблиц можно передать через env переменную GOOGLE_SPREADSHEET_IDS (через запятую)
    const spreadsheetIds = process.env.GOOGLE_SPREADSHEET_IDS;

    if (!spreadsheetIds) {
        console.log("GOOGLE_SPREADSHEET_IDS not set, skipping spreadsheets seed");
        return;
    }

    const ids = spreadsheetIds
        .split(",")
        .map((id) => id.trim())
        .filter((id) => id.length > 0);

    if (ids.length === 0) {
        console.log("No valid spreadsheet IDs found");
        return;
    }

    // Добавляем таблицы (игнорируем дубликаты)
    for (const id of ids) {
        await knex("spreadsheets").insert({ spreadsheet_id: id }).onConflict(["spreadsheet_id"]).ignore();
    }

    console.log(`Added ${ids.length} spreadsheet(s) to database`);
}
