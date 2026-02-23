import { NextRequest, NextResponse } from 'next/server';
import { getTeacherById, updateTeacher, deleteTeacher } from '@/lib/db';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { writeFile } from 'fs/promises';
import { existsSync, mkdirSync } from 'fs';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';

const UPLOADS_DIR = path.join(process.cwd(), 'public', 'uploads');

function ensureUploadsDir() {
  if (!existsSync(UPLOADS_DIR)) mkdirSync(UPLOADS_DIR, { recursive: true });
}

interface RouteParams { params: { id: string } }

export async function GET(_: NextRequest, { params }: RouteParams) {
  const id = parseInt(params.id);
  if (isNaN(id)) return NextResponse.json({ error: 'Invalid ID' }, { status: 400 });

  const teacher = getTeacherById(id);
  if (!teacher) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  return NextResponse.json({ teacher });
}

export async function PUT(request: NextRequest, { params }: RouteParams) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const id = parseInt(params.id);
  if (isNaN(id)) return NextResponse.json({ error: 'Invalid ID' }, { status: 400 });

  try {
    ensureUploadsDir();
    const formData = await request.formData();

    const updates: Record<string, unknown> = {};
    ['first_name', 'last_name', 'email', 'phone', 'room_number'].forEach(field => {
      const val = formData.get(field);
      if (val !== null) updates[field] = val as string;
    });

    const subjects = formData.getAll('subjects') as string[];
    updates.subjects = subjects;

    const imageFile = formData.get('image') as File | null;
    if (imageFile && imageFile.size > 0) {
      const ext = imageFile.name.split('.').pop() || 'jpg';
      const filename = `${uuidv4()}.${ext}`;
      const bytes = await imageFile.arrayBuffer();
      await writeFile(path.join(UPLOADS_DIR, filename), Buffer.from(bytes));
      updates.profile_image = filename;
    }

    const teacher = updateTeacher(id, updates as Parameters<typeof updateTeacher>[1]);
    if (!teacher) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    return NextResponse.json({ teacher });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Server error';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export async function DELETE(_: NextRequest, { params }: RouteParams) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const id = parseInt(params.id);
  if (isNaN(id)) return NextResponse.json({ error: 'Invalid ID' }, { status: 400 });

  const deleted = deleteTeacher(id);
  if (!deleted) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  return NextResponse.json({ success: true });
}
