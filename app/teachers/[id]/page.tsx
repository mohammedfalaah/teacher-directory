import { notFound } from 'next/navigation';
import Link from 'next/link';
import { getTeacherById } from '@/lib/db';
import TeacherProfileActions from '@/components/TeacherProfileActions';

interface Props { params: { id: string } }

export default async function TeacherProfilePage({ params }: Props) {
  const id = parseInt(params.id);
  if (isNaN(id)) notFound();

  const teacher = getTeacherById(id);
  if (!teacher) notFound();

  return (
    <div className="profile-page">
      <Link href="/" className="profile-back">
        ← Back to Directory
      </Link>

      <div className="profile-card">
        <div className="profile-header">
          <img
            src={`/uploads/${teacher.profile_image}`}
            alt={`${teacher.first_name} ${teacher.last_name}`}
            className="profile-avatar"
            onError={undefined}
          />
          <div className="profile-header-info">
            <div className="profile-name">{teacher.first_name} {teacher.last_name}</div>
            <div className="profile-meta">
              {teacher.email && (
                <div className="profile-meta-item">
                  <span className="profile-meta-icon">✉️</span>
                  <a href={`mailto:${teacher.email}`} style={{ color: 'rgba(255,255,255,0.8)', textDecoration: 'none' }}>
                    {teacher.email}
                  </a>
                </div>
              )}
              {teacher.phone && (
                <div className="profile-meta-item">
                  <span className="profile-meta-icon">📞</span>
                  <a href={`tel:${teacher.phone}`} style={{ color: 'rgba(255,255,255,0.8)', textDecoration: 'none' }}>
                    {teacher.phone}
                  </a>
                </div>
              )}
              {teacher.room_number && (
                <div className="profile-meta-item">
                  <span className="profile-meta-icon"></span>
                  Room {teacher.room_number}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="profile-body">
          {(teacher.subjects || []).length > 0 && (
            <div className="profile-section">
              <div className="profile-section-title">Subjects Taught</div>
              <div className="profile-subjects">
                {(teacher.subjects || []).map(s => (
                  <span key={s} className="profile-subject-tag">{s}</span>
                ))}
              </div>
            </div>
          )}

          <div className="profile-section">
            <div className="profile-section-title">Contact Information</div>
            <p style={{ color: 'var(--text-light)', fontSize: '0.95rem', lineHeight: 1.7 }}>
              {teacher.email && <>Email: <strong>{teacher.email}</strong><br /></>}
              {teacher.phone && <>Phone: <strong>{teacher.phone}</strong><br /></>}
              {teacher.room_number && <>Room: <strong>{teacher.room_number}</strong></>}
            </p>
          </div>

          <TeacherProfileActions teacherId={teacher.id} />
        </div>
      </div>
    </div>
  );
}
