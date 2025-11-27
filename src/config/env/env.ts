import dotenv from "dotenv";
import { z } from "zod";
import cron from "node-cron";
dotenv.config();

// Валидатор cron-выражений
const cronSchema = z.string().refine(
    (val) => cron.validate(val),
    { message: "Invalid cron expression" }
);

const envSchema = z.object({
    NODE_ENV: z.enum(["development", "production"]).optional(),
    POSTGRES_HOST: z.string().optional(),
    POSTGRES_PORT: z
        .string()
        .regex(/^[0-9]+$/, "POSTGRES_PORT must be a number")
        .transform((value) => parseInt(value)),
    POSTGRES_DB: z.string().min(1, "POSTGRES_DB is required"),
    POSTGRES_USER: z.string().min(1, "POSTGRES_USER is required"),
    POSTGRES_PASSWORD: z.string().min(1, "POSTGRES_PASSWORD is required"),
    APP_PORT: z
        .string()
        .regex(/^[0-9]+$/)
        .transform((value) => parseInt(value))
        .optional(),
    WB_API_TOKEN: z.string().min(1, "WB_API_TOKEN is required"),
    WB_API_URL: z.string().url().default("https://common-api.wildberries.ru"),
    GOOGLE_APPS_SCRIPT_URL: z.string().url("GOOGLE_APPS_SCRIPT_URL must be a valid URL"),
    CRON_FETCH_TARIFFS: cronSchema.default("0 * * * *"),
    CRON_UPDATE_SHEETS: cronSchema.default("5 * * * *"),
    // ID Google таблиц через запятую (опционально, можно добавить через seed)
    GOOGLE_SPREADSHEET_IDS: z.string().optional(),
});

const env = envSchema.parse({
    POSTGRES_HOST: process.env.POSTGRES_HOST,
    POSTGRES_PORT: process.env.POSTGRES_PORT,
    POSTGRES_DB: process.env.POSTGRES_DB,
    POSTGRES_USER: process.env.POSTGRES_USER,
    POSTGRES_PASSWORD: process.env.POSTGRES_PASSWORD,
    NODE_ENV: process.env.NODE_ENV,
    APP_PORT: process.env.APP_PORT,
    WB_API_TOKEN: process.env.WB_API_TOKEN,
    WB_API_URL: process.env.WB_API_URL,
    GOOGLE_APPS_SCRIPT_URL: process.env.GOOGLE_APPS_SCRIPT_URL,
    CRON_FETCH_TARIFFS: process.env.CRON_FETCH_TARIFFS,
    CRON_UPDATE_SHEETS: process.env.CRON_UPDATE_SHEETS,
    GOOGLE_SPREADSHEET_IDS: process.env.GOOGLE_SPREADSHEET_IDS,
});

export default env;
