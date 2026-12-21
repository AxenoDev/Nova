import { NextRequest, NextResponse } from "next/server";
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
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
            SELECT id, original_url, password_hash, is_private, user_id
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

        // Check if link is private
        if (link.is_private) {
            const token = request.cookies.get('auth_token')?.value;

            if (!token) {
                return NextResponse.json(
                    {
                        error: "Authentication required",
                        requiresAuth: true,
                        isPrivate: true
                    },
                    { status: 401 }
                );
            }

            let userEmail = null;
            try {
                const decoded: any = jwt.verify(
                    token,
                    process.env.JWT_SECRET || 'secret'
                );
                userEmail = decoded.email;
            } catch (error) {
                return NextResponse.json(
                    {
                        error: "Invalid authentication",
                        requiresAuth: true,
                        isPrivate: true
                    },
                    { status: 401 }
                );
            }

            // Check if user has access (either owner or in shared list)
            const shares = (await executeQuery(
                `
                SELECT id FROM link_shares
                WHERE link_id = ? AND shared_with_email = ?
                LIMIT 1
                `,
                [link.id, userEmail.toLowerCase()]
            )) as any[];

            const ownerResult = await executeQuery(
                'SELECT id FROM users WHERE id = ? AND email = ? LIMIT 1',
                [link.user_id, userEmail]
            );
            const isOwner = link.user_id && userEmail && Array.isArray(ownerResult) && ownerResult.length > 0;

            if (!isOwner && shares.length === 0) {
                return NextResponse.json(
                    {
                        error: "Access denied. This is a private link.",
                        isPrivate: true,
                        accessDenied: true
                    },
                    { status: 403 }
                );
            }
        }

        if (link.password_hash) {
            const providedPassword = request.headers.get('x-link-password');

            if (!providedPassword) {
                return NextResponse.json(
                    {
                        error: "Password required",
                        requiresPassword: true
                    },
                    { status: 401 }
                );
            }

            const isPasswordValid = await bcrypt.compare(providedPassword, link.password_hash);

            if (!isPasswordValid) {
                return NextResponse.json(
                    {
                        error: "Invalid password",
                        requiresPassword: true
                    },
                    { status: 401 }
                );
            }
        }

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