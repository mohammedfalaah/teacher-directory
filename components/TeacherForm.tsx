'use client';
import { useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import type { Teacher } from '@/lib/db';

interface Props {
  teacher?: Teacher;
  isEdit?: boolean;
}

export default function TeacherForm({ teacher, isEdit }: Props) {
  const router = useRouter();
  const [formData, setFormData] = useState({
    first_name: teacher?.first_name || '',
    last_name: teacher?.last_name || '',
    email: teacher?.email || '',
    phone: teacher?.phone || '',
    room_number: teacher?.room_number || '',
  });
  const [subjects, setSubjects] = useState<string[]>(teacher?.subjects || []);
  const [subjectInput, setSubjectInput] = useState('');
  const [imagePreview, setImagePreview] = useState<string | null>(
    teacher?.profile_image ? `/uploads/${teacher.profile_image}` : null
  );
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [alert, setAlert] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
    setErrors(prev => ({ ...prev, [e.target.name]: '' }));
  };

  const addSubject = () => {
    const trimmed = subjectInput.trim();
    if (!trimmed) return;
    if (subjects.length >= 5) { setErrors(prev => ({ ...prev, subjects: 'Maximum 5 subjects' })); return; }
    if (subjects.some(s => s.toLowerCase() === trimmed.toLowerCase())) return;
    setSubjects(prev => [...prev, trimmed]);
    setSubjectInput('');
    setErrors(prev => ({ ...prev, subjects: '' }));
  };

  const removeSubject = (s: string) => setSubjects(prev => prev.filter(x => x !== s));

  const handleImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageFile(file);
    const reader = new FileReader();
    reader.onload = (ev) => setImagePreview(ev.target?.result as string);
    reader.readAsDataURL(file);
  };

  const validate = () => {
    const newErrors: Record<string, string> = {};
    if (!formData.first_name.trim()) newErrors.first_name = 'First name is required';
    if (!formData.last_name.trim()) newErrors.last_name = 'Last name is required';
    if (!formData.email.trim()) newErrors.email = 'Email is required';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) newErrors.email = 'Invalid email format';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setSaving(true);

    const fd = new FormData();
    Object.entries(formData).forEach(([k, v]) => fd.append(k, v));
    subjects.forEach(s => fd.append('subjects', s));
    if (imageFile) fd.append('image', imageFile);

    const url = isEdit ? `/api/teachers/${teacher!.id}` : '/api/teachers';
    const method = isEdit ? 'PUT' : 'POST';

    const res = await fetch(url, { method, body: fd });
    const data = await res.json();

    if (res.ok) {
      setAlert({ type: 'success', message: isEdit ? 'Teacher updated!' : 'Teacher added!' });
      setTimeout(() => router.push(`/teachers/${data.teacher.id}`), 1000);
    } else {
      setAlert({ type: 'error', message: data.error || 'Something went wrong' });
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      {alert && (
        <div className={`alert alert-${alert.type}`}>
          {alert.type === 'success' ? '✅' : '❌'} {alert.message}
        </div>
      )}

      {/* Image Upload */}
      <div className="form-group" style={{ marginBottom: 24 }}>
        <label className="form-label">Profile Photo</label>
        <div className="image-upload-area" onClick={() => fileInputRef.current?.click()}>
          <input ref={fileInputRef} type="file" accept="image/*" onChange={handleImage} style={{ display: 'none' }} />
          {imagePreview ? (
//             <img
//   src={teacher.profile_image 
//         ? `/uploads/${teacher.profile_image}` 
//         : '/uploads/placeholder.png'}
//   alt={`${teacher.first_name} ${teacher.last_name}`}
//   className="teacher-card-image"
//   onError={(e) => {
//     const target = e.target as HTMLImageElement;
//     target.onerror = null; // 🛑 stop loop
//     target.src = '/uploads/placeholder.png';
//   }}
// />
<img
  src={imagePreview || '/placeholder.png'}
  alt="Preview"
  className="image-preview"
  onError={(e) => {
    const target = e.target as HTMLImageElement;
    target.onerror = null;   // 🛑 VERY IMPORTANT
    target.src = '/placeholder.png';
  }}
/>          ) : (
            <div style={{ fontSize: '2rem', marginBottom: 8 }}></div>
          )}
          <div className="image-upload-text">
            <strong>Click to upload</strong> or drag and drop
            <br />PNG, JPG up to 5MB
          </div>
        </div>
      </div>

      <div className="form-grid">
        <div className="form-group">
          <label className="form-label">First Name *</label>
          <input
            className={`form-input ${errors.first_name ? 'error' : ''}`}
            name="first_name"
            value={formData.first_name}
            onChange={handleChange}
            placeholder="Jane"
          />
          {errors.first_name && <span className="form-error">{errors.first_name}</span>}
        </div>

        <div className="form-group">
          <label className="form-label">Last Name *</label>
          <input
            className={`form-input ${errors.last_name ? 'error' : ''}`}
            name="last_name"
            value={formData.last_name}
            onChange={handleChange}
            placeholder="Smith"
          />
          {errors.last_name && <span className="form-error">{errors.last_name}</span>}
        </div>

        <div className="form-group full">
          <label className="form-label">Email Address *</label>
          <input
            className={`form-input ${errors.email ? 'error' : ''}`}
            name="email"
            type="email"
            value={formData.email}
            onChange={handleChange}
            placeholder="jane.smith@school.edu"
          />
          {errors.email && <span className="form-error">{errors.email}</span>}
        </div>

        <div className="form-group">
          <label className="form-label">Phone Number</label>
          <input
            className="form-input"
            name="phone"
            value={formData.phone}
            onChange={handleChange}
            placeholder="+1 (555) 000-0000"
          />
        </div>

        <div className="form-group">
          <label className="form-label">Room Number</label>
          <input
            className="form-input"
            name="room_number"
            value={formData.room_number}
            onChange={handleChange}
            placeholder="e.g. 204B"
          />
        </div>

        <div className="form-group full">
          <label className="form-label">Subjects Taught ({subjects.length}/5)</label>
          <div className="subjects-input-area">
            <div className="subjects-tags">
              {subjects.map(s => (
                <span key={s} className="subject-tag-removable">
                  {s}
                  <button type="button" className="subject-remove-btn" onClick={() => removeSubject(s)}>×</button>
                </span>
              ))}
            </div>
            {subjects.length < 5 && (
              <div className="subject-add-row">
                <input
                  className="form-input"
                  value={subjectInput}
                  onChange={e => setSubjectInput(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addSubject(); } }}
                  placeholder="Type a subject and press Enter or Add"
                />
                <button type="button" className="btn btn-outline btn-sm" onClick={addSubject}>Add</button>
              </div>
            )}
            {errors.subjects && <span className="form-error">{errors.subjects}</span>}
          </div>
        </div>
      </div>

      <div className="form-actions">
        <button type="submit" className="btn btn-primary" disabled={saving}>
          {saving ? '⏳ Saving...' : isEdit ? '💾 Save Changes' : '➕ Add Teacher'}
        </button>
        <button type="button" className="btn btn-outline" onClick={() => router.back()}>
          Cancel
        </button>
      </div>
    </form>
  );
}
