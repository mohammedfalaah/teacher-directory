import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { redirect } from 'next/navigation';
import ImportClient from '@/components/ImportClient';

export default async function ImportPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect('/login');

  return (
    <div className="form-page" style={{ maxWidth: 800 }}>
      <div className="form-card">
        <h1 className="form-title">Import Teachers</h1>
        <p className="form-subtitle">
          Upload a CSV file to bulk import teachers. Images should be uploaded in a ZIP file or placed in the uploads directory.
        </p>

        <div style={{ background: 'var(--cream)', borderRadius: 10, padding: '16px 20px', marginBottom: 28, fontSize: '0.88rem', color: 'var(--text-light)' }}>
          <strong style={{ color: 'var(--navy)', display: 'block', marginBottom: 8 }}>📋 CSV Format Required:</strong>
          <code style={{ fontFamily: 'monospace', fontSize: '0.82rem', color: 'var(--text)' }}>
            first_name, last_name, email, phone, room_number, subjects, profile_image
          </code>
          <br /><br />
          Subjects should be pipe-separated: <code>Math|Science|Physics</code><br />
          Profile image should be the filename only: <code>jane_smith.jpg</code>
        </div>

        <ImportClient />
      </div>
    </div>
  );
}
