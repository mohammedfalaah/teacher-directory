'use client';
import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import type { Teacher } from '@/lib/db';

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

export default function HomePage() {
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [subjects, setSubjects] = useState<string[]>([]);
  const [letterFilter, setLetterFilter] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('');
  const [loading, setLoading] = useState(true);

  const fetchTeachers = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (letterFilter) params.set('letter', letterFilter);
    if (subjectFilter) params.set('subject', subjectFilter);
    const res = await fetch(`/api/teachers?${params.toString()}`);
    const data = await res.json();
    setTeachers(data.teachers || []);
    setLoading(false);
  }, [letterFilter, subjectFilter]);

  useEffect(() => {
    fetchTeachers();
  }, [fetchTeachers]);

  useEffect(() => {
    fetch('/api/subjects').then(r => r.json()).then(d => setSubjects(d.subjects || []));
  }, []);

  const clearFilters = () => {
    setLetterFilter('');
    setSubjectFilter('');
  };

  return (
    <>
      <div className="page-header">
        <h1>Our Teaching Staff</h1>
        <div className="gold-line" />
        <p>Meet the dedicated educators shaping tomorrow</p>
      </div>

      <div className="filters-bar">
        <span className="filter-label">Filter by:</span>
        <div className="letter-filters">
          {ALPHABET.map(letter => (
            <button
              key={letter}
              className={`letter-btn ${letterFilter === letter ? 'active' : ''}`}
              onClick={() => setLetterFilter(letterFilter === letter ? '' : letter)}
            >
              {letter}
            </button>
          ))}
        </div>

        <select
          className="subject-select"
          value={subjectFilter}
          onChange={e => setSubjectFilter(e.target.value)}
        >
          <option value="">All Subjects</option>
          {subjects.map(s => <option key={s} value={s}>{s}</option>)}
        </select>

        {(letterFilter || subjectFilter) && (
          <button className="clear-btn" onClick={clearFilters}>✕ Clear</button>
        )}

        <span className="filter-count">
          {loading ? '...' : `${teachers.length} teacher${teachers.length !== 1 ? 's' : ''}`}
        </span>
      </div>

      {loading ? (
        <div className="loading-grid">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="skeleton">
              <div className="skeleton-image" />
              <div className="skeleton-body">
                <div className="skeleton-line" />
                <div className="skeleton-line short" />
                <div className="skeleton-line shorter" />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="teacher-grid">
          {teachers.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon"></div>
              <h3>No teachers found</h3>
              <p>Try adjusting your filters</p>
            </div>
          ) : (
            teachers.map((teacher, i) => (
              <Link
                key={teacher.id}
                href={`/teachers/${teacher.id}`}
                className="teacher-card"
                style={{ animationDelay: `${i * 0.05}s` }}
              >
                <img
  src={teacher.profile_image 
        ? `/uploads/${teacher.profile_image}` 
        : '/placeholder.png'}
  alt={`${teacher.first_name} ${teacher.last_name}`}
  className="teacher-card-image"
  onError={(e) => {
    const target = e.target as HTMLImageElement;
    target.onerror = null; // 🛑 stop loop
    target.src = '/placeholder.png';
  }}
/>
                <div className="teacher-card-body">
                  <div className="teacher-card-name">{teacher.last_name}, {teacher.first_name}</div>
                  {teacher.room_number && (
                    <div className="teacher-card-room">
                       Room {teacher.room_number}
                    </div>
                  )}
                  <div className="teacher-card-subjects">
                    {(teacher.subjects || []).slice(0, 3).map(s => (
                      <span key={s} className="subject-tag">{s}</span>
                    ))}
                    {(teacher.subjects || []).length > 3 && (
                      <span className="subject-tag gold">+{(teacher.subjects || []).length - 3} more</span>
                    )}
                  </div>
                </div>
              </Link>
            ))
          )}
        </div>
      )}
    </>
  );
}
