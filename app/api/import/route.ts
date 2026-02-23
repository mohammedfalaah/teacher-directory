import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { createTeacher } from '@/lib/db';
import { parse } from 'csv-parse/sync';
import { existsSync, mkdirSync, readdirSync } from 'fs';
import path from 'path';

const UPLOADS_DIR = path.join(process.cwd(), 'public', 'uploads');

export async function POST(request: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  if (!existsSync(UPLOADS_DIR)) {
    mkdirSync(UPLOADS_DIR, { recursive: true });
  }

  try {
    const formData = await request.formData();
    const csvFile = formData.get('csv') as File;

    if (!csvFile) {
      return NextResponse.json({ error: 'No CSV file provided' }, { status: 400 });
    }

    const csvText = await csvFile.text();

    const records = parse(csvText, {
      columns: true,
      skip_empty_lines: true,
      trim: true,
    });

    const uploadFiles = readdirSync(UPLOADS_DIR);

    const results: any[] = [];
    let successCount = 0;
    let errorCount = 0;

    for (let i = 0; i < records.length; i++) {
      const record = records[i];
      const rowNum = i + 2;

      const first_name = record["First Name"]?.trim() || "";
      const last_name = record["Last Name"]?.trim() || "";
      const email = record["Email Address"]?.trim() || "";
      const phone = record["Phone Number"]?.trim() || "";
      const room_number = record["Room Number"]?.trim() || "";
      const subjectsRaw = record["Subjects taught"] || "";
      const profilePicRaw = record["Profile picture"]?.trim();

      const name = `${first_name} ${last_name}`.trim();

      try {
        if (!email) {
          throw new Error("Email is required");
        }

        const subjects = subjectsRaw
          .split(',')
          .map((s: string) => s.trim())
          .filter(Boolean)
          .slice(0, 5);

        // 🔥 Case-insensitive image matching
        let profile_image = "placeholder.png";

        if (profilePicRaw) {
          const match = uploadFiles.find(
            (file) => file.toLowerCase() === profilePicRaw.toLowerCase()
          );

          if (match) {
            profile_image = match;
          }
        }

        createTeacher({
          first_name,
          last_name,
          email,
          phone,
          room_number,
          profile_image,
          subjects,
        });

        results.push({ row: rowNum, name, status: "success" });
        successCount++;

      } catch (err: any) {
        results.push({
          row: rowNum,
          name: name || `Row ${rowNum}`,
          status: "error",
          message: err.message?.includes("UNIQUE")
            ? "Email already exists"
            : err.message,
        });
        errorCount++;
      }
    }

    return NextResponse.json({
      results,
      success: successCount,
      errors: errorCount,
    });

  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}