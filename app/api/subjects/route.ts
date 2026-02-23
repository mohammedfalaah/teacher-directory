import { NextResponse } from 'next/server';
import { getAllSubjects } from '@/lib/db';

export async function GET() {
  const subjectRows = getAllSubjects();
  return NextResponse.json({ subjects: subjectRows.map(s => s.name) });
}
