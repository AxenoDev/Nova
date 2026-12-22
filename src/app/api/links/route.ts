import { NextRequest, NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { executeQuery } from '@/lib/db';
import { isBlockedDomain } from '@/lib/utils';
import { nanoid } from 'nanoid';

export async function POST(request: NextRequest) {
    try {
        const token = request.cookies.get('auth_token')?.value;
        const { url, customLink, password, isPrivate, sharedEmails } = await request.json();

        let userId: number | null = null;
        let isPremium = false;
        let decoded: jwt.JwtPayload | null = null;

        if (token) {
            try {
                const payload = jwt.verify(
                    token,
                    process.env.JWT_SECRET || 'secret'
                );
                if (typeof payload !== 'string') decoded = payload;
            } catch {
                decoded = null;
            }
        }

        if (typeof decoded?.id === 'number') {
            const users = (await executeQuery(
                'SELECT id, is_premium FROM users WHERE id = ?',
                [decoded.id]
            )) as { id: number; is_premium: boolean | number }[];

            if (users.length > 0) {
                userId = users[0].id;
                isPremium = Boolean(users[0].is_premium);
            }
        }

        if (!url || !url.trim()) {
            return NextResponse.json(
                { error: 'Please enter a valid URL.' },
                { status: 400 }
            );
        }

        if (url.length < 5) {
            return NextResponse.json(
                { error: 'URL is too short.' },
                { status: 400 }
            );
        }

        if (!url.startsWith('http://') && !url.startsWith('https://')) {
            return NextResponse.json(
                { error: 'URL must start with http:// or https://' },
                { status: 400 }
            );
        }

        const urlRegex = /^(https?:\/\/)?([\w-]+(\.[\w-]+)+)(:[0-9]{1,5})?(\/\S*)?$/;
        if (!urlRegex.test(url)) {
            return NextResponse.json(
                { error: 'Please enter a valid URL.' },
                { status: 400 }
            );
        }

        if (await isBlockedDomain(url)) {
            return NextResponse.json(
                { error: 'The provided URL is from a blocked domain.' },
                { status: 400 }
            );
        }

        if (customLink && !/^[a-zA-Z0-9-_]+$/.test(customLink)) {
            return NextResponse.json(
                { error: 'Custom link can only contain letters, numbers, hyphens, and underscores.' },
                { status: 400 }
            );
        }

        if (customLink && customLink.length < 3) {
            return NextResponse.json(
                { error: 'Custom link must be at least 3 characters long.' },
                { status: 400 }
            );
        }

        if (customLink && customLink.length > 30) {
            return NextResponse.json(
                { error: 'Custom link cannot exceed 30 characters.' },
                { status: 400 }
            );
        }

        if (!isPremium && customLink) {
            return NextResponse.json(
                { error: 'Custom links are available for Premium members only.' },
                { status: 403 }
            );
        }

        if (password && password.length < 4) {
            return NextResponse.json(
                { error: 'Password must be at least 4 characters long.' },
                { status: 400 }
            );
        }

        if (isPrivate && !userId) {
            return NextResponse.json(
                { error: 'You must be logged in to create private links.' },
                { status: 401 }
            );
        }

        if (isPrivate && (!sharedEmails || sharedEmails.length === 0)) {
            return NextResponse.json(
                { error: 'Please provide at least one email address to share with.' },
                { status: 400 }
            );
        }

        if (isPrivate && sharedEmails) {
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            for (const email of sharedEmails) {
                if (!emailRegex.test(email)) {
                    return NextResponse.json(
                        { error: `Invalid email format: ${email}` },
                        { status: 400 }
                    );
                }
            }
        }

        const existingLinks = (await executeQuery(
            'SELECT short_code, custom FROM links WHERE original_url = ? AND user_id = ? AND password_hash IS NULL AND is_private = 0 LIMIT 1',
            [url.trim(), userId]
        )) as any[];

        if (existingLinks && existingLinks.length > 0) {
            return NextResponse.json(
                {
                    short_code: existingLinks[0].short_code,
                    custom: existingLinks[0].custom,
                },
                { status: 200 }
            );
        }

        if (customLink) {
            const existingCustom = (await executeQuery(
                'SELECT id FROM links WHERE short_code = ? LIMIT 1',
                [customLink]
            )) as any[];

            if (existingCustom && existingCustom.length > 0) {
                return NextResponse.json(
                    { error: 'This custom link is already taken.' },
                    { status: 409 }
                );
            }
        }

        const shortCode = customLink || nanoid(6);

        let passwordHash = null;
        if (password) {
            passwordHash = await bcrypt.hash(password, 10);
        }

        const result = await executeQuery(
            'INSERT INTO links (original_url, short_code, custom, user_id, password_hash, is_private) VALUES (?, ?, ?, ?, ?, ?)',
            [url.trim(), shortCode, !!customLink, userId, passwordHash, !!isPrivate]
        ) as any;

        const linkId = result.insertId;

        if (isPrivate && sharedEmails && sharedEmails.length > 0) {
            const shareValues = sharedEmails.map((email: string) => [linkId, email.toLowerCase().trim()]);

            for (const [lid, email] of shareValues) {
                await executeQuery(
                    'INSERT INTO link_shares (link_id, shared_with_email) VALUES (?, ?)',
                    [lid, email]
                );
            }
        }

        return NextResponse.json(
            {
                short_code: shortCode,
                custom: !!customLink,
                protected: !!password || !!isPrivate,
            },
            { status: 201 }
        );
    } catch (error) {
        console.error('Error creating link:', error);
        return NextResponse.json(
            { error: 'An unexpected error occurred' },
            { status: 500 }
        );
    }
}