import type { ReactNode } from "react";

function Icon({ className = "w-4 h-4", children }: { className?: string; children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={`inline-block flex-shrink-0 ${className}`}
    >
      {children}
    </svg>
  );
}

export function LastSeenIcon({ className }: { className?: string }) {
  return (
    <Icon className={className}>
      <path d="M1 12c2.6-5 6.5-7.5 11-7.5S20.4 7 23 12c-2.6 5-6.5 7.5-11 7.5S3.6 17 1 12z" />
      <path d="M12 8.5V12l2.5 1.8" />
    </Icon>
  );
}

export function CameraIcon({ className }: { className?: string }) {
  return (
    <Icon className={className}>
      <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
      <circle cx="12" cy="13" r="4" />
    </Icon>
  );
}

export function PersonIcon({ className }: { className?: string }) {
  return (
    <Icon className={className}>
      <circle cx="12" cy="7.5" r="4" />
      <path d="M4 21c0-4.4 3.6-7.5 8-7.5s8 3.1 8 7.5" />
    </Icon>
  );
}

export function CommunityIcon({ className }: { className?: string }) {
  return (
    <Icon className={className}>
      <circle cx="9" cy="8" r="3.5" />
      <path d="M2 20c0-3.9 3.1-6.5 7-6.5s7 2.6 7 6.5" />
      <path d="M16 4.8a3.5 3.5 0 0 1 0 6.4M18.5 14.2c2.1.9 3.5 3 3.5 5.8" />
    </Icon>
  );
}

export function GemIcon({ className }: { className?: string }) {
  return (
    <Icon className={className}>
      <path d="M6 3.5h12l4 6-10 11.5L2 9.5z" />
      <path d="M2 9.5h20M9 9.5l3 11 3-11-3-6z" />
    </Icon>
  );
}

export function MediaIcon({ className }: { className?: string }) {
  return (
    <Icon className={className}>
      <rect x="2" y="4" width="20" height="16" rx="3" />
      <path d="M10 8.5v7l5.5-3.5z" />
    </Icon>
  );
}

export function NoteIcon({ className }: { className?: string }) {
  return (
    <Icon className={className}>
      <path d="M14 2.5H6a2 2 0 0 0-2 2v15a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-11z" />
      <path d="M14 2.5v6h6M8 13h8M8 17h5" />
    </Icon>
  );
}

export function LocateIcon({ className }: { className?: string }) {
  return (
    <Icon className={className}>
      <path d="M21 3 3 11.2l8.3 1.5L12.8 21z" fill="currentColor" />
    </Icon>
  );
}

export function SearchIcon({ className }: { className?: string }) {
  return (
    <Icon className={className}>
      <circle cx="11" cy="11" r="7" />
      <path d="m16.5 16.5 4.5 4.5" />
    </Icon>
  );
}
