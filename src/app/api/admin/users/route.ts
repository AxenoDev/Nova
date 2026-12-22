import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { executeQuery } from "@/lib/db";

type UserRow = {
    id: number;
    username: string;
    email: string;
    is_premium: boolean | number;
    rank: "admin" | "member";
    created_at: string | Date;
};

export async function GET(request: NextRequest) {
    try {
        const authorization = await requireAdmin(request);
        if (!authorization.authorized) return authorization.response;

        const search = request.nextUrl.searchParams.get("q")?.trim().slice(0, 100) ?? "";
        const users = (await executeQuery(
            search
                ? `SELECT id, username, email, is_premium, rank, created_at
                   FROM users
                   WHERE username LIKE ? OR email LIKE ?
                   ORDER BY created_at DESC
                   LIMIT 100`
                : `SELECT id, username, email, is_premium, rank, created_at
                   FROM users
                   ORDER BY created_at DESC
                   LIMIT 100`,
            search ? [`%${search}%`, `%${search}%`] : undefined
        )) as UserRow[];

        return NextResponse.json({
            users: users.map((user) => ({
                id: user.id,
                username: user.username,
                email: user.email,
                isPremium: Boolean(user.is_premium),
                rank: user.rank,
                createdAt: user.created_at,
            })),
            limit: 100,
        });
    } catch (error) {
        console.error("Admin users error:", error);
        return NextResponse.json(
            { error: "Unable to load users" },
            { status: 500 }
        );
    }
}
