import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { redirect } from 'next/navigation';
import TeacherForm from '@/components/TeacherForm';

export default async function NewTeacherPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect('/login');

  return (
    <div className="form-page">
      <div className="form-card">
        <h1 className="form-title">Add New Teacher</h1>
        <p className="form-subtitle">Fill in the details below to add a teacher to the directory</p>
        <TeacherForm />
      </div>
    </div>
  );
}
