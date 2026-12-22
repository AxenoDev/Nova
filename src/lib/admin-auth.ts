import { NextRequest, NextResponse } from "next/server";
import jwt from "jsonwebtoken";
import { executeQuery } from "@/lib/db";

type AdminUserRow = {
    id: number;
    rank: "admin" | "member";
};

export type AdminAuthorization =
    | { authorized: true; adminId: number }
    | { authorized: false; response: NextResponse };

export async function requireAdmin(
    request: NextRequest
): Promise<AdminAuthorization> {
    const token = request.cookies.get("auth_token")?.value;

    if (!token) {
        return {
            authorized: false,
            response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
        };
    }

    let payload: jwt.JwtPayload;
    try {
        const verified = jwt.verify(token, process.env.JWT_SECRET || "secret");
        if (typeof verified === "string" || typeof verified.id !== "number") {
            return {
                authorized: false,
                response: NextResponse.json({ error: "Invalid token" }, { status: 401 }),
            };
        }
        payload = verified;
    } catch {
        return {
            authorized: false,
            response: NextResponse.json({ error: "Invalid token" }, { status: 401 }),
        };
    }

    const users = (await executeQuery(
        "SELECT id, rank FROM users WHERE id = ? LIMIT 1",
        [payload.id]
    )) as AdminUserRow[];

    if (!users.length) {
        return {
            authorized: false,
            response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
        };
    }

    if (users[0].rank !== "admin") {
        return {
            authorized: false,
            response: NextResponse.json({ error: "Forbidden" }, { status: 403 }),
        };
    }

    return { authorized: true, adminId: users[0].id };
}
