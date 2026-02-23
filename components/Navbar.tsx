'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useSession, signOut } from 'next-auth/react';

export default function Navbar() {
  const pathname = usePathname();
  const { data: session } = useSession();

  return (
    <nav className="navbar">
      <Link href="/" className="navbar-brand">
        <span className="navbar-brand-text">Staff Directory</span>
      </Link>

      <div className="navbar-links">
        <Link href="/" className={`navbar-link ${pathname === '/' ? 'active' : ''}`}>
          Directory
        </Link>
        {session && (
          <>
            <Link href="/teachers/new" className={`navbar-link ${pathname === '/teachers/new' ? 'active' : ''}`}>
              Add Teacher
            </Link>
            <Link href="/import" className={`navbar-link ${pathname === '/import' ? 'active' : ''}`}>
              Import
            </Link>
          </>
        )}
        {session ? (
          <button className="navbar-btn" onClick={() => signOut({ callbackUrl: '/' })}>
            Sign Out
          </button>
        ) : (
          <Link href="/login" className="navbar-btn">
            Sign In
          </Link>
        )}
      </div>
    </nav>
  );
}
