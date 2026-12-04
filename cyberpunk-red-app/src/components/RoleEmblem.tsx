import type { ReactNode } from "react";

/**
 * Original line-art emblems, one per Role. Each emblem draws with
 * `currentColor`, so it inherits the active Role accent without any
 * masking or image loading.
 *
 * Kept inline (rather than external SVGs) because inline `mask-image`
 * styles are not applied reliably by React 19, which made the old
 * mask-based glyphs render as solid accent blocks.
 */

export const ROLE_NAMES = [
  "Solo",
  "Rockerboy",
  "Netrunner",
  "Tech",
  "Medtech",
  "Media",
  "Lawman",
  "Exec",
  "Fixer",
  "Nomad",
] as const;

const EMBLEMS: Record<string, ReactNode> = {
  Solo: (
    <>
      <circle cx="12" cy="12" r="7" />
      <circle cx="12" cy="12" r="1.7" fill="currentColor" stroke="none" />
      <path d="M12 1.8v3.4M12 18.8v3.4M1.8 12h3.4M18.8 12h3.4" />
    </>
  ),
  Rockerboy: (
    <>
      <circle cx="7.6" cy="16.4" r="4.5" />
      <circle cx="11.6" cy="12.4" r="2.2" />
      <path d="M13.2 10.8 19.6 4.4" />
      <path d="M17.9 3.1 21 6.2" />
      <path d="M7.6 16.4h.01" />
    </>
  ),
  Netrunner: (
    <>
      <path d="M5.5 10.5a6.5 6.5 0 0 1 13 0v2.2a4.3 4.3 0 0 1-4.3 4.3h-4.4a4.3 4.3 0 0 1-4.3-4.3z" />
      <path d="M5.5 10.5h13" />
      <path d="M12 17v2.4a2 2 0 0 0 2 2h1.6" />
      <circle cx="17.4" cy="21.4" r="1.3" fill="currentColor" stroke="none" />
    </>
  ),
  Tech: (
    <>
      <circle cx="9" cy="9" r="3" />
      <path d="M9 2.6v2.2M9 13.2v2.2M2.6 9h2.2M13.2 9h2.2M4.5 4.5l1.6 1.6M11.9 11.9l1.6 1.6M13.5 4.5l-1.6 1.6M6.1 11.9l-1.6 1.6" />
      <path d="m16.2 12.2-4.4 5.6h4.4l-2.2 4.4" />
    </>
  ),
  Medtech: (
    <>
      <rect x="3" y="3" width="18" height="18" rx="4.5" />
      <path d="M12 7.2v9.6M7.2 12h9.6" />
    </>
  ),
  Media: (
    <>
      <rect x="2.4" y="7" width="13.2" height="10" rx="2" />
      <path d="M15.6 11.2 21.6 8v8l-6-3.2z" />
      <path d="M6 7V5.4h4.2V7" />
      <circle cx="6" cy="12" r="1.6" />
    </>
  ),
  Lawman: (
    <>
      <path d="M12 2.4l8.2 2.6v5.8c0 5.1-3.5 8.7-8.2 10.8-4.7-2.1-8.2-5.7-8.2-10.8V5z" />
      <path
        d="m12 7.4 1.3 2.7 3 .4-2.2 2.1.5 3-2.6-1.4-2.6 1.4.5-3-2.2-2.1 3-.4z"
        fill="currentColor"
        stroke="none"
      />
    </>
  ),
  Exec: (
    <>
      <rect x="2.8" y="7.2" width="18.4" height="12.2" rx="2.2" />
      <path d="M8.8 7.2V5.6a2 2 0 0 1 2-2h2.4a2 2 0 0 1 2 2v1.6" />
      <path d="M2.8 12.2h18.4" />
    </>
  ),
  Fixer: (
    <>
      <path d="M4.4 9.6A8 8 0 0 1 18 6.3" />
      <path d="M18.6 2.6v4h-4" />
      <path d="M19.6 14.4A8 8 0 0 1 6 17.7" />
      <path d="M5.4 21.4v-4h4" />
      <circle cx="12" cy="12" r="2" />
    </>
  ),
  Nomad: (
    <>
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="3" />
      <path d="M9.4 10.9 3.4 9.2M14.6 10.9l6-1.7M12 15v6" />
    </>
  ),
};

interface Props {
  role?: string | null;
  size?: number;
  className?: string;
}

export function RoleEmblem({ role, size = 24, className = "" }: Props) {
  const body = (role && EMBLEMS[role]) || EMBLEMS.Solo;

  return (
    <svg
      className={`role-icon ${className}`.trim()}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {body}
    </svg>
  );
}
