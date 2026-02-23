import { NextRequest, NextResponse } from 'next/server';
import { getAllTeachers, createTeacher } from '@/lib/db';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { writeFile } from 'fs/promises';
import { existsSync, mkdirSync } from 'fs';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';

const UPLOADS_DIR = path.join(process.cwd(), 'public', 'uploads');

function ensureUploadsDir() {
  if (!existsSync(UPLOADS_DIR)) {
    mkdirSync(UPLOADS_DIR, { recursive: true });
  }
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const letter = searchParams.get('letter') || undefined;
  const subject = searchParams.get('subject') || undefined;

  const teachers = getAllTeachers(letter, subject);
  return NextResponse.json({ teachers });
}

export async function POST(request: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    ensureUploadsDir();
    const formData = await request.formData();

    const first_name = formData.get('first_name') as string;
    const last_name = formData.get('last_name') as string;
    const email = formData.get('email') as string;
    const phone = formData.get('phone') as string;
    const room_number = formData.get('room_number') as string;
    const subjects = formData.getAll('subjects') as string[];
    const imageFile = formData.get('image') as File | null;

    let profile_image = 'placeholder.png';

    if (imageFile && imageFile.size > 0) {
      const ext = imageFile.name.split('.').pop() || 'jpg';
      const filename = `${uuidv4()}.${ext}`;
      const bytes = await imageFile.arrayBuffer();
      await writeFile(path.join(UPLOADS_DIR, filename), Buffer.from(bytes));
      profile_image = filename;
    }

    const teacher = createTeacher({
      first_name, last_name, email, phone, room_number, profile_image, subjects,
    });

    return NextResponse.json({ teacher }, { status: 201 });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Server error';
    const status = msg.includes('UNIQUE constraint') ? 409 : msg.includes('no more than 5') ? 400 : 500;
    return NextResponse.json({ error: msg.includes('UNIQUE') ? 'Email already exists' : msg }, { status });
  }
}
