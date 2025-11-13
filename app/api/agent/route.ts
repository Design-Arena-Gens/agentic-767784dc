import { NextRequest, NextResponse } from 'next/server';
import { processAgentTurn } from '@/lib/agent';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  try {
    const contentType = req.headers.get('content-type') || '';

    if (contentType.includes('application/json')) {
      const body = await req.json();
      const { messages, session, attachmentsMeta } = body ?? {};
      const { reply, updatedSession, quickReplies } = processAgentTurn(messages ?? [], session ?? {}, attachmentsMeta ?? []);
      return NextResponse.json({ message: reply, session: updatedSession, quickReplies });
    }

    if (contentType.includes('multipart/form-data')) {
      const formData = await req.formData();
      const messages = JSON.parse((formData.get('messages') as string) || '[]');
      const session = JSON.parse((formData.get('session') as string) || '{}');
      const files = Array.from(formData.getAll('files')) as File[];
      const attachmentsMeta = files.map((f) => ({ name: (f as any).name, size: (f as any).size }));
      const { reply, updatedSession, quickReplies } = processAgentTurn(messages, session, attachmentsMeta);
      return NextResponse.json({ message: reply, session: updatedSession, quickReplies });
    }

    return NextResponse.json({ error: 'Unsupported content type' }, { status: 400 });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Unexpected error' }, { status: 500 });
  }
}
