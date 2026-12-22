import { NextRequest, NextResponse } from "next/server";
import type { ResultSetHeader, RowDataPacket } from "mysql2/promise";
import { requireAdmin } from "@/lib/admin-auth";
import { executeQuery, getConnection } from "@/lib/db";

type Props = {
    params: Promise<{ userId: string }>;
};

type UserRow = RowDataPacket & {
    id: number;
    is_premium: boolean | number;
    rank: "admin" | "member";
};

function parseUserId(value: string) {
    const id = Number(value);
    return Number.isSafeInteger(id) && id > 0 ? id : null;
}

export async function PATCH(request: NextRequest, { params }: Props) {
    try {
        const authorization = await requireAdmin(request);
        if (!authorization.authorized) return authorization.response;

        const userId = parseUserId((await params).userId);
        if (!userId) {
            return NextResponse.json({ error: "Invalid user ID" }, { status: 400 });
        }

        let body: Record<string, unknown>;
        try {
            const parsedBody: unknown = await request.json();
            if (
                typeof parsedBody !== "object" ||
                parsedBody === null ||
                Array.isArray(parsedBody)
            ) {
                return NextResponse.json(
                    { error: "Invalid request body" },
                    { status: 400 }
                );
            }
            body = parsedBody as Record<string, unknown>;
        } catch {
            return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
        }

        const hasPremium = typeof body.isPremium === "boolean";
        const hasRole = body.role === "admin" || body.role === "member";
        if (hasPremium === hasRole) {
            return NextResponse.json(
                { error: "Provide either isPremium or a valid role" },
                { status: 400 }
            );
        }

        if (hasPremium) {
            const users = (await executeQuery(
                "SELECT id, is_premium, rank FROM users WHERE id = ? LIMIT 1",
                [userId]
            )) as UserRow[];
            if (!users.length) {
                return NextResponse.json({ error: "User not found" }, { status: 404 });
            }

            await executeQuery(
                "UPDATE users SET is_premium = ? WHERE id = ?",
                [body.isPremium, userId]
            );

            return NextResponse.json({
                user: {
                    id: users[0].id,
                    isPremium: body.isPremium,
                    rank: users[0].rank,
                },
            });
        }

        const role = body.role as "admin" | "member";
        if (userId === authorization.adminId && role !== "admin") {
            return NextResponse.json(
                { error: "You cannot remove your own administrator role" },
                { status: 400 }
            );
        }

        const connection = await getConnection();
        try {
            await connection.beginTransaction();
            const [adminRows] = await connection.execute<RowDataPacket[]>(
                "SELECT id FROM users WHERE rank = 'admin' ORDER BY id FOR UPDATE"
            );
            const [userRows] = await connection.execute<UserRow[]>(
                "SELECT id, is_premium, rank FROM users WHERE id = ? FOR UPDATE",
                [userId]
            );

            if (!userRows.length) {
                await connection.rollback();
                return NextResponse.json({ error: "User not found" }, { status: 404 });
            }

            if (
                userRows[0].rank === "admin" &&
                role === "member" &&
                adminRows.length <= 1
            ) {
                await connection.rollback();
                return NextResponse.json(
                    { error: "The last administrator cannot be demoted" },
                    { status: 409 }
                );
            }

            await connection.execute(
                "UPDATE users SET rank = ? WHERE id = ?",
                [role, userId]
            );
            await connection.commit();

            return NextResponse.json({
                user: {
                    id: userRows[0].id,
                    isPremium: Boolean(userRows[0].is_premium),
                    rank: role,
                },
            });
        } catch (error) {
            await connection.rollback();
            throw error;
        } finally {
            connection.release();
        }
    } catch (error) {
        console.error("Admin user update error:", error);
        return NextResponse.json(
            { error: "Unable to update user" },
            { status: 500 }
        );
    }
}

export async function DELETE(request: NextRequest, { params }: Props) {
    try {
        const authorization = await requireAdmin(request);
        if (!authorization.authorized) return authorization.response;

        const userId = parseUserId((await params).userId);
        if (!userId) {
            return NextResponse.json({ error: "Invalid user ID" }, { status: 400 });
        }
        if (userId === authorization.adminId) {
            return NextResponse.json(
                { error: "You cannot delete your own account" },
                { status: 400 }
            );
        }

        const connection = await getConnection();
        try {
            await connection.beginTransaction();
            const [adminRows] = await connection.execute<RowDataPacket[]>(
                "SELECT id FROM users WHERE rank = 'admin' ORDER BY id FOR UPDATE"
            );
            const [userRows] = await connection.execute<UserRow[]>(
                "SELECT id, rank FROM users WHERE id = ? FOR UPDATE",
                [userId]
            );

            if (!userRows.length) {
                await connection.rollback();
                return NextResponse.json({ error: "User not found" }, { status: 404 });
            }

            if (userRows[0].rank === "admin" && adminRows.length <= 1) {
                await connection.rollback();
                return NextResponse.json(
                    { error: "The last administrator cannot be deleted" },
                    { status: 409 }
                );
            }

            const [result] = await connection.execute<ResultSetHeader>(
                "DELETE FROM users WHERE id = ?",
                [userId]
            );
            await connection.commit();

            return NextResponse.json({ deleted: result.affectedRows === 1 });
        } catch (error) {
            await connection.rollback();
            throw error;
        } finally {
            connection.release();
        }
    } catch (error) {
        console.error("Admin user deletion error:", error);
        return NextResponse.json(
            { error: "Unable to delete user" },
            { status: 500 }
        );
    }
}
