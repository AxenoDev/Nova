import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { executeQuery } from "@/lib/db";

type LinkRow = {
    id: number;
    short_code: string;
    original_url: string;
    custom: boolean | number;
    is_private: boolean | number;
    clicks: number;
    created_at: string | Date;
    username: string | null;
    email: string | null;
};

export async function GET(request: NextRequest) {
    try {
        const authorization = await requireAdmin(request);
        if (!authorization.authorized) return authorization.response;

        const search = request.nextUrl.searchParams.get("q")?.trim().slice(0, 200) ?? "";
        const links = (await executeQuery(
            search
                ? `SELECT l.id, l.short_code, l.original_url, l.custom, l.is_private,
                          l.clicks, l.created_at, u.username, u.email
                   FROM links AS l
                   LEFT JOIN users AS u ON u.id = l.user_id
                   WHERE l.short_code LIKE ? OR l.original_url LIKE ?
                      OR u.username LIKE ? OR u.email LIKE ?
                   ORDER BY l.created_at DESC
                   LIMIT 100`
                : `SELECT l.id, l.short_code, l.original_url, l.custom, l.is_private,
                          l.clicks, l.created_at, u.username, u.email
                   FROM links AS l
                   LEFT JOIN users AS u ON u.id = l.user_id
                   ORDER BY l.created_at DESC
                   LIMIT 100`,
            search
                ? [`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`]
                : undefined
        )) as LinkRow[];

        return NextResponse.json({
            links: links.map((link) => ({
                id: link.id,
                shortCode: link.short_code,
                originalUrl: link.original_url,
                custom: Boolean(link.custom),
                isPrivate: Boolean(link.is_private),
                clicks: Number(link.clicks),
                createdAt: link.created_at,
                username: link.username,
                email: link.email,
            })),
            limit: 100,
        });
    } catch (error) {
        console.error("Admin links error:", error);
        return NextResponse.json(
            { error: "Unable to load links" },
            { status: 500 }
        );
    }
}
