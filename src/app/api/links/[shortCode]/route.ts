import { NextRequest, NextResponse } from 'next/server';
import { executeQuery } from '@/lib/db';

type Props = {
    params: Promise<{ shortCode: string }>;
};

export async function GET(request: NextRequest, { params }: Props) {
    try {
        const { shortCode } = await params;

        const links = (await executeQuery(
            'SELECT original_url FROM links WHERE short_code = ?',
            [shortCode]
        )) as any[];

        if (!links || links.length <= 0) {
            return NextResponse.json(
                { error: 'Link not found' },
                { status: 404 }
            );
        }

        return NextResponse.redirect(links[0].original_url, {
            status: 301,
        });
    } catch (error) {
        console.error('Error fetching link:', error);
        return NextResponse.json(
            { error: 'An unexpected error occurred' },
            { status: 500 }
        );
    }
}
