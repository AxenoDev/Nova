export interface User {
    id: number;
    username: string;
    email: string;
    isPremium: boolean;
    rank: 'member' | 'admin';
    created_at: string;
    updated_at: string;
}