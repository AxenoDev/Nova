import { NextRequest, NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';
import { executeQuery } from '@/lib/db';
import { isBlockedDomain } from '@/lib/utils';
import { nanoid } from 'nanoid';

export async function POST(request: NextRequest) {
    try {
        const token = request.cookies.get('auth_token')?.value;
        const { url, customLink } = await request.json();

        let userId = null;
        let isPremium = false;

        if (token) {
            try {
                const decoded: any = jwt.verify(
                    token,
                    process.env.JWT_SECRET || 'secret'
                );
                userId = decoded.id;
                isPremium = decoded.is_premium;
            } catch (error) { }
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

        const existingLinks = (await executeQuery(
            'SELECT short_code, custom FROM links WHERE original_url = ? LIMIT 1',
            [url.trim()]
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

        await executeQuery(
            'INSERT INTO links (original_url, short_code, custom, user_id) VALUES (?, ?, ?, ?)',
            [url.trim(), shortCode, !!customLink, userId]
        );

        return NextResponse.json(
            {
                short_code: shortCode,
                custom: !!customLink,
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
