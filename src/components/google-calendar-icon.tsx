/**
 * The Google Calendar logo in its own colors. Shown beside a teammate's name once they've connected
 * Google Calendar. Drawn as inline SVG so it needs no image file.
 */
type GoogleCalendarIconProps = {
  className?: string;
};

export default function GoogleCalendarIcon({ className }: GoogleCalendarIconProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 48 48"
      role="img"
      aria-label="Google Calendar connected"
      xmlns="http://www.w3.org/2000/svg"
    >
      <rect x="6" y="8" width="36" height="34" rx="4" fill="#FFFFFF" stroke="#DADCE0" strokeWidth="1.5" />
      <path d="M6 14a6 6 0 0 1 6-6h24a6 6 0 0 1 6 6v5H6z" fill="#4285F4" />
      <rect x="6" y="36" width="36" height="6" rx="0" fill="#1A73E8" />
      <text x="24" y="36" textAnchor="middle" fontFamily="Arial, sans-serif" fontSize="17" fontWeight="700" fill="#4285F4">
        31
      </text>
    </svg>
  );
}
