import { NextRequest, NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';
import { executeQuery } from '@/lib/db';

export async function GET(request: NextRequest) {
    try {
        const token = request.cookies.get('auth_token')?.value;

        if (!token) {
            return NextResponse.json({ user: null }, { status: 200 });
        }

        const decoded: any = jwt.verify(
            token,
            process.env.JWT_SECRET || 'secret'
        );

        const users = (await executeQuery(
            'SELECT id, username, email, is_premium, rank, created_at, updated_at FROM users WHERE id = ?',
            [decoded.id]
        )) as any[];

        if (!users || users.length === 0) {
            return NextResponse.json({ user: null }, { status: 200 });
        }

        return NextResponse.json(
            {
                user: {
                    id: users[0].id,
                    username: users[0].username,
                    email: users[0].email,
                    isPremium: Boolean(users[0].is_premium),
                    rank: users[0].rank,
                    created_at: users[0].created_at,
                    updated_at: users[0].updated_at,
                },
            },
            { status: 200 }
        );
    } catch (error) {
        return NextResponse.json({ user: null }, { status: 200 });
    }
}
