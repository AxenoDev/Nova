import { NextRequest, NextResponse } from "next/server";
import jwt from "jsonwebtoken";
import { executeQuery } from "@/lib/db";

export async function GET(request: NextRequest) {
    try {
        const token = request.cookies.get("auth_token")?.value;

        if (!token) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        let userId: number;

        try {
            const decoded = jwt.verify(
                token,
                process.env.JWT_SECRET || "secret"
            ) as { id: number };

            userId = decoded.id;
        } catch {
            return NextResponse.json({ error: "Invalid token" }, { status: 401 });
        }

        console.log("Fetching links for user ID:", userId);

        const links = await executeQuery(
            `
      SELECT 
        id,
        original_url,
        short_code,
        custom,
        clicks,
        created_at
      FROM links
      WHERE user_id = ?
      ORDER BY created_at DESC
      `,
            [userId]
        );

        return NextResponse.json({ links });
    } catch (error) {
        console.error("Dashboard links error:", error);
        return NextResponse.json(
            { error: "Unexpected error" },
            { status: 500 }
        );
    }
}
