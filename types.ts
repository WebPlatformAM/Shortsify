export enum SubscriptionPlan {
    MONTHLY = 'monthly',
    YEARLY = 'yearly',
}

export interface User {
    uid: string;
    email: string | null;
    isSubscribed: boolean;
    usageCount: number;
}