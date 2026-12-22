import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { executeQuery } from "@/lib/db";

type Props = {
    params: Promise<{ linkId: string }>;
};

export async function DELETE(request: NextRequest, { params }: Props) {
    try {
        const authorization = await requireAdmin(request);
        if (!authorization.authorized) return authorization.response;

        const linkId = Number((await params).linkId);
        if (!Number.isSafeInteger(linkId) || linkId < 1) {
            return NextResponse.json({ error: "Invalid link ID" }, { status: 400 });
        }

        const result = (await executeQuery(
            "DELETE FROM links WHERE id = ?",
            [linkId]
        )) as { affectedRows: number };

        if (result.affectedRows === 0) {
            return NextResponse.json({ error: "Link not found" }, { status: 404 });
        }

        return NextResponse.json({ deleted: true });
    } catch (error) {
        console.error("Admin link deletion error:", error);
        return NextResponse.json(
            { error: "Unable to delete link" },
            { status: 500 }
        );
    }
}
