import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { executeQuery } from "@/lib/db";

type CountRow = {
    totalUsers?: number | string;
    premiumUsers?: number | string;
    totalLinks?: number | string;
    totalClicks?: number | string;
};

export async function GET(request: NextRequest) {
    try {
        const authorization = await requireAdmin(request);
        if (!authorization.authorized) return authorization.response;

        const [userRows, linkRows] = await Promise.all([
            executeQuery(
                "SELECT COUNT(*) AS totalUsers, COALESCE(SUM(is_premium = 1), 0) AS premiumUsers FROM users"
            ) as Promise<CountRow[]>,
            executeQuery(
                "SELECT COUNT(*) AS totalLinks, COALESCE(SUM(clicks), 0) AS totalClicks FROM links"
            ) as Promise<CountRow[]>,
        ]);

        return NextResponse.json({
            totalUsers: Number(userRows[0]?.totalUsers ?? 0),
            premiumUsers: Number(userRows[0]?.premiumUsers ?? 0),
            totalLinks: Number(linkRows[0]?.totalLinks ?? 0),
            totalClicks: Number(linkRows[0]?.totalClicks ?? 0),
        });
    } catch (error) {
        console.error("Admin overview error:", error);
        return NextResponse.json(
            { error: "Unable to load admin overview" },
            { status: 500 }
        );
    }
}
