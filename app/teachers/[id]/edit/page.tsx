import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { redirect, notFound } from 'next/navigation';
import { getTeacherById } from '@/lib/db';
import TeacherForm from '@/components/TeacherForm';

interface Props { params: { id: string } }

export default async function EditTeacherPage({ params }: Props) {
  const session = await getServerSession(authOptions);
  if (!session) redirect('/login');

  const id = parseInt(params.id);
  if (isNaN(id)) notFound();

  const teacher = getTeacherById(id);
  if (!teacher) notFound();

  return (
    <div className="form-page">
      <div className="form-card">
        <h1 className="form-title">Edit Teacher</h1>
        <p className="form-subtitle">Update {teacher.first_name} {teacher.last_name}&apos;s profile</p>
        <TeacherForm teacher={teacher} isEdit />
      </div>
    </div>
  );
}
