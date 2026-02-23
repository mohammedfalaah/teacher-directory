'use client';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useState } from 'react';

export default function TeacherProfileActions({ teacherId }: { teacherId: number }) {
  const { data: session } = useSession();
  const router = useRouter();
  const [deleting, setDeleting] = useState(false);

  if (!session) return null;

  const handleDelete = async () => {
    if (!confirm('Are you sure you want to delete this teacher?')) return;
    setDeleting(true);
    const res = await fetch(`/api/teachers/${teacherId}`, { method: 'DELETE' });
    if (res.ok) {
      router.push('/');
      router.refresh();
    } else {
      alert('Failed to delete teacher');
      setDeleting(false);
    }
  };

  return (
    <div className="profile-actions">
      <Link href={`/teachers/${teacherId}/edit`} className="btn btn-primary">
        Edit Profile
      </Link>
      <button className="btn btn-danger" onClick={handleDelete} disabled={deleting}>
        {deleting ? 'Deleting...' : ' Delete'}
      </button>
    </div>
  );
}
