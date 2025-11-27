import axios from "axios";
import env from "#config/env/env.js";
import { WBApiResponse, WBTariffsBoxData } from "../types/wb-api.types.js";
import { getLogger } from "../utils/logger.js";

const logger = getLogger("WBApiService");

export class WBApiService {
    private readonly baseUrl: string;
    private readonly token: string;

    constructor() {
        this.baseUrl = env.WB_API_URL;
        this.token = env.WB_API_TOKEN;
    }

    /**
     * Получение тарифов на короба
     * GET /api/v1/tariffs/box
     */
    public async fetchBoxTariffs(date: string): Promise<WBTariffsBoxData> {
        logger.info(`Fetching box tariffs for date: ${date}`);

        const response = await axios.get<WBApiResponse>(`${this.baseUrl}/api/v1/tariffs/box`, {
            headers: {
                Authorization: `Bearer ${this.token}`,
            },
            params: {
                date: date,
            },
            timeout: 30000,
        });

        logger.info(`Successfully fetched tariffs: ${response.data.response.data.warehouseList.length} warehouses`);
        return response.data.response.data;
    }
}

export const wbApiService = new WBApiService();
