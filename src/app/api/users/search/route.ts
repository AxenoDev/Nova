import { NextRequest, NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';
import { executeQuery } from '@/lib/db';

export async function GET(request: NextRequest) {
    try {
        const token = request.cookies.get('auth_token')?.value;

        if (!token) {
            return NextResponse.json(
                { error: 'Authentication required' },
                { status: 401 }
            );
        }

        try {
            jwt.verify(token, process.env.JWT_SECRET || 'secret');
        } catch (error) {
            return NextResponse.json(
                { error: 'Invalid authentication' },
                { status: 401 }
            );
        }

        const { searchParams } = new URL(request.url);
        const query = searchParams.get('q');

        if (!query || query.length < 2) {
            return NextResponse.json({ users: [] }, { status: 200 });
        }

        const users = (await executeQuery(
            `
            SELECT id, email, username
            FROM users
            WHERE (email LIKE ? OR username LIKE ?)
            LIMIT 10
            `,
            [`%${query}%`, `%${query}%`]
        )) as any[];

        return NextResponse.json(
            {
                users: users.map((u) => ({
                    id: u.id,
                    email: u.email,
                    username: u.username,
                })),
            },
            { status: 200 }
        );
    } catch (error) {
        console.error('Error searching users:', error);
        return NextResponse.json(
            { error: 'An unexpected error occurred' },
            { status: 500 }
        );
    }
}