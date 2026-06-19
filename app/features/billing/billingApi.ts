import { apiClient } from "~/api/client";

export type CreateSubscriptionPayload = {
    workspaceId: string;
    plan: "PRO" | "ENTERPRISE";
    billingCycle: "MONTHLY" | "QUARTERLY" | "YEARLY";
};

export const billingApi = {
    createSubscription: async (
        payload: CreateSubscriptionPayload
    ) => {
        const res = await apiClient.post(
            "/api/billing/subscriptions",
            payload
        );

        return res.data.data;
    },
};