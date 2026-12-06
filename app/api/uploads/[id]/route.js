import { prisma } from '@/lib/prisma';
import { withDb } from '@/lib/db-errors';

export const dynamic = 'force-dynamic';

export const GET = withDb(async (req, { params }) => {
  const upload = await prisma.upload.findUnique({ where: { id: params.id } });
  if (!upload) return new Response('Not found', { status: 404 });
  const bytes = Buffer.from(upload.data, 'base64');
  return new Response(bytes, {
    headers: {
      'Content-Type': upload.mime,
      'Cache-Control': 'public, max-age=31536000, immutable',
    },
  });
});
