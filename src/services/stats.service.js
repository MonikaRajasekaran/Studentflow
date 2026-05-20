import { getAggregatedStats } from "./analytics.service";

/**
 * Optimized administrative statistics retrieval.
 * Uses the pre-calculated aggregation layer for near-zero latency.
 */
export async function getAdminStats(orgId) {
    return await getAggregatedStats(orgId);
}
