import { NextRequest, NextResponse } from "next/server";
import { executeQuery } from "@/lib/db";

type Props = {
    params: Promise<{ shortCode: string }>;
};

function getClientIp(request: NextRequest): string {
    const xff = request.headers.get("x-forwarded-for");
    if (xff) return xff.split(",")[0].trim();

    const realIp = request.headers.get("x-real-ip");
    if (realIp) return realIp;

    return "unknown";
}

export async function GET(request: NextRequest, { params }: Props) {
    try {
        const { shortCode } = await params;

        const ip = getClientIp(request);
        const userAgent = request.headers.get("user-agent") ?? "unknown";

        const links = (await executeQuery(
            `
            SELECT id, original_url
            FROM links
            WHERE short_code = ?
            LIMIT 1
            `,
            [shortCode]
        )) as any[];

        if (!links.length) {
            return NextResponse.json({ error: "Link not found" }, { status: 404 });
        }

        const link = links[0];

        const recentClick = (await executeQuery(
            `
            SELECT id
            FROM link_clicks
            WHERE link_id = ?
                AND ip = ?
                AND created_at > (NOW() - INTERVAL 10 MINUTE)
            LIMIT 1
            `,
            [link.id, ip]
        )) as any[];

        if (recentClick.length === 0) {
            await executeQuery(
                `
                INSERT INTO link_clicks (link_id, ip, user_agent)
                VALUES (?, ?, ?)
                `,
                [link.id, ip, userAgent]
            );

            await executeQuery(
                `
                UPDATE links
                SET clicks = clicks + 1
                WHERE id = ?
                `,
                [link.id]
            );
        }

        return NextResponse.json({ original_url: link.original_url }, { status: 200 });
    } catch (error) {
        console.error("Redirect error:", error);
        return NextResponse.json(
            { error: "Internal server error" },
            { status: 500 }
        );
    }
}
