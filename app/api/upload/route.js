import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';
import { dbErrorResponse } from '@/lib/db-errors';
import { withDb } from '@/lib/db-errors';

export const dynamic = 'force-dynamic';

const MAX_SIZE = 5 * 1024 * 1024;
const ALLOWED = {
  'image/png': 'image/png',
  'image/jpeg': 'image/jpeg',
  'image/gif': 'image/gif',
  'image/webp': 'image/webp',
};

export const POST = withDb(async (req) => {
  try {
    const me = await getAuthUser(req);
    if (!me) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const form = await req.formData();
    const file = form.get('file');
    if (!file || typeof file === 'string') return NextResponse.json({ error: 'No file provided' }, { status: 400 });
    if (file.size > MAX_SIZE) return NextResponse.json({ error: 'Max file size is 5MB' }, { status: 400 });
    const mime = ALLOWED[file.type];
    if (!mime) return NextResponse.json({ error: 'Only images (PNG, JPEG, GIF, WebP) are allowed' }, { status: 400 });

    const buffer = Buffer.from(await file.arrayBuffer());
    const upload = await prisma.upload.create({
      data: { mime, data: buffer.toString('base64') },
    });
    return NextResponse.json({ url: `/api/uploads/${upload.id}` });
  } catch (err) {
    return dbErrorResponse(err);
  }
});
