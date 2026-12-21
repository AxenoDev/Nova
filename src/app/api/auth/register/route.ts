import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { executeQuery } from '@/lib/db';
import { isValidEmail, isDisposableEmail } from '@/lib/utils';

export async function POST(request: NextRequest) {
    try {
        const { email, password, username } = await request.json();

        if (!email || !password || !username) {
            return NextResponse.json(
                { error: 'Please fill in all required fields' },
                { status: 400 }
            );
        }

        if (!isValidEmail(email)) {
            return NextResponse.json(
                { error: 'Please enter a valid email address' },
                { status: 400 }
            );
        }

        if (await isDisposableEmail(email)) {
            return NextResponse.json(
                { error: 'Disposable email addresses are not allowed.' },
                { status: 400 }
            );
        }

        const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;
        if (!passwordRegex.test(password)) {
            return NextResponse.json(
                {
                    error:
                        'Password must be at least 8 characters long and include uppercase, lowercase, number.',
                },
                { status: 400 }
            );
        }

        const existingUsers = (await executeQuery(
            'SELECT id FROM users WHERE email = ? OR username = ?',
            [email, username]
        )) as any[];

        if (existingUsers && existingUsers.length > 0) {
            return NextResponse.json(
                { error: 'Email or username already exists' },
                { status: 409 }
            );
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        await executeQuery(
            'INSERT INTO users (username, email, password) VALUES (?, ?, ?)',
            [username, email, hashedPassword]
        );

        const users = (await executeQuery(
            'SELECT id, username, email, is_premium FROM users WHERE email = ?',
            [email]
        )) as any[];

        const user = users[0];

        const token = jwt.sign(
            {
                id: user.id,
                email: user.email,
                username: user.username,
                is_premium: user.is_premium,
            },
            process.env.JWT_SECRET || 'secret',
            { expiresIn: '30d' }
        );

        const response = NextResponse.json(
            {
                message: 'User registered successfully',
                user: {
                    id: user.id,
                    username: user.username,
                    email: user.email,
                    is_premium: user.is_premium,
                },
            },
            { status: 201 }
        );

        response.cookies.set('auth_token', token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            maxAge: 30 * 24 * 60 * 60, // 30 days
        });

        return response;
    } catch (error) {
        console.error('Registration error:', error);
        return NextResponse.json(
            { error: 'An unexpected error occurred' },
            { status: 500 }
        );
    }
}
