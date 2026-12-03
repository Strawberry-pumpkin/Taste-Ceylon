import type { SVGProps } from "react";

/** 1.6-stroke line icons (no emoji). Size with `size-*` classes; colour follows `currentColor`. */
type IconProps = SVGProps<SVGSVGElement>;

function Line({ children, ...props }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      {children}
    </svg>
  );
}

export function GlobeIcon(props: IconProps) {
  return (
    <Line {...props}>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3c2.5 2.7 3.8 5.7 3.8 9s-1.3 6.3-3.8 9c-2.5-2.7-3.8-5.7-3.8-9S9.5 5.7 12 3Z" />
    </Line>
  );
}

export function CameraIcon(props: IconProps) {
  return (
    <Line {...props}>
      <path d="M4 8.5A1.5 1.5 0 0 1 5.5 7h2.2l1.4-2h5.8l1.4 2h2.2A1.5 1.5 0 0 1 20 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5Z" />
      <circle cx="12" cy="13" r="3.5" />
    </Line>
  );
}

export function UploadIcon(props: IconProps) {
  return (
    <Line {...props}>
      <path d="M12 15V4.5M7.5 9 12 4.5 16.5 9M5 14.5V18a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-3.5" />
    </Line>
  );
}

export function SparkleIcon(props: IconProps) {
  return (
    <Line {...props}>
      <path d="M10.5 4c.7 4 2.3 5.6 6.3 6.3-4 .7-5.6 2.3-6.3 6.3-.7-4-2.3-5.6-6.3-6.3 4-.7 5.6-2.3 6.3-6.3Z" />
      <path d="M18 15.5c.3 1.6.9 2.2 2.5 2.5-1.6.3-2.2.9-2.5 2.5-.3-1.6-.9-2.2-2.5-2.5 1.6-.3 2.2-.9 2.5-2.5Z" />
    </Line>
  );
}

export function SearchIcon(props: IconProps) {
  return (
    <Line {...props}>
      <circle cx="11" cy="11" r="6.5" />
      <path d="m16 16 4 4" />
    </Line>
  );
}

export function ClockIcon(props: IconProps) {
  return (
    <Line {...props}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </Line>
  );
}

export function CloseIcon(props: IconProps) {
  return (
    <Line {...props}>
      <path d="m6.5 6.5 11 11M17.5 6.5l-11 11" />
    </Line>
  );
}

export function ChevronLeftIcon(props: IconProps) {
  return (
    <Line {...props}>
      <path d="m14.5 5.5-6.5 6.5 6.5 6.5" />
    </Line>
  );
}

export function MinusIcon(props: IconProps) {
  return (
    <Line {...props}>
      <path d="M5.5 12h13" />
    </Line>
  );
}

export function PlusIcon(props: IconProps) {
  return (
    <Line {...props}>
      <path d="M12 5.5v13M5.5 12h13" />
    </Line>
  );
}

export function UsersIcon(props: IconProps) {
  return (
    <Line {...props}>
      <circle cx="9" cy="8.5" r="3.5" />
      <path d="M3 19.5c.6-3.2 3-5 6-5s5.4 1.8 6 5" />
      <path d="M15.5 5.3a3.5 3.5 0 0 1 0 6.4M17.5 14.8c1.8.7 3.1 2.3 3.5 4.7" />
    </Line>
  );
}

/** Save / saved. Pass `fill="currentColor"` for the saved state. */
export function HeartIcon(props: IconProps) {
  return (
    <Line {...props}>
      <path d="M12 19.5s-7-4.3-7-9.6A3.9 3.9 0 0 1 8.9 6c1.3 0 2.4.6 3.1 1.6.7-1 1.8-1.6 3.1-1.6A3.9 3.9 0 0 1 19 9.9c0 5.3-7 9.6-7 9.6Z" />
    </Line>
  );
}

export function StarIcon(props: IconProps) {
  return (
    <Line {...props}>
      <path d="m12 3.8 2.5 5.1 5.6.8-4 3.9 1 5.6-5.1-2.6-5 2.6.9-5.6-4-3.9 5.6-.8Z" />
    </Line>
  );
}

export function CalendarIcon(props: IconProps) {
  return (
    <Line {...props}>
      <rect x="4" y="5.5" width="16" height="14.5" rx="2" />
      <path d="M4 10h16M8.5 3.5v4M15.5 3.5v4" />
    </Line>
  );
}

export function CheckIcon(props: IconProps) {
  return (
    <Line {...props}>
      <path d="m5 12.5 4.5 4.5L19 7.5" />
    </Line>
  );
}

export function ChevronRightIcon(props: IconProps) {
  return (
    <Line {...props}>
      <path d="m9.5 6 6 6-6 6" />
    </Line>
  );
}

export function ChefHatIcon(props: IconProps) {
  return (
    <Line {...props}>
      <path d="M7 14.5A4 4 0 0 1 8 6.6a4.5 4.5 0 0 1 8 0 4 4 0 0 1 1 7.9V20H7Z" />
      <path d="M7 17h10" />
    </Line>
  );
}

export function HomeIcon(props: IconProps) {
  return (
    <Line {...props}>
      <path d="M4 10.5 12 4l8 6.5V19a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1Z" />
    </Line>
  );
}

export function BookIcon(props: IconProps) {
  return (
    <Line {...props}>
      <path d="M5 4.5A1.5 1.5 0 0 1 6.5 3H19v15H6.5A1.5 1.5 0 0 0 5 19.5Zm0 15A1.5 1.5 0 0 0 6.5 21H19v-3" />
      <path d="M9 7.5h6" />
    </Line>
  );
}

export function ScanIcon(props: IconProps) {
  return (
    <Line {...props}>
      <path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2" />
      <circle cx="12" cy="12" r="3.5" />
    </Line>
  );
}

export function VideoIcon(props: IconProps) {
  return (
    <Line {...props}>
      <rect x="3" y="6" width="13" height="12" rx="2" />
      <path d="m16 10.5 5-3v9l-5-3" />
    </Line>
  );
}

export function VideoOffIcon(props: IconProps) {
  return (
    <Line {...props}>
      <path d="M10.5 6H14a2 2 0 0 1 2 2v2.5l5-3v9l-4.5-2.7" />
      <path d="M16 16a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h1" />
      <path d="m3 3 18 18" />
    </Line>
  );
}

export function UserIcon(props: IconProps) {
  return (
    <Line {...props}>
      <circle cx="12" cy="8.5" r="4" />
      <path d="M4.5 20c1.2-3.6 4-5.5 7.5-5.5s6.3 1.9 7.5 5.5" />
    </Line>
  );
}

export function MenuIcon(props: IconProps) {
  return (
    <Line {...props}>
      <path d="M5 7.5h14M5 12h14M5 16.5h14" />
    </Line>
  );
}

export function LockIcon(props: IconProps) {
  return (
    <Line {...props}>
      <rect x="5.5" y="10.5" width="13" height="9.5" rx="1.5" />
      <path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" />
    </Line>
  );
}

/** Paper plane: help and contact. */
export function SendIcon(props: IconProps) {
  return (
    <Line {...props}>
      <path d="M20 4 4 10.5l6.5 3 3 6.5Z" />
    </Line>
  );
}

export function DownloadIcon(props: IconProps) {
  return (
    <Line {...props}>
      <path d="M12 4.5V15M7.5 10.5 12 15l4.5-4.5M5 14.5V18a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-3.5" />
    </Line>
  );
}

/** iOS-style share: box with an arrow up out of it. */
export function ShareIcon(props: IconProps) {
  return (
    <Line {...props}>
      <path d="M12 3.5V14M8 7.5l4-4 4 4M8.5 10H7a2 2 0 0 0-2 2v6.5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V12a2 2 0 0 0-2-2h-1.5" />
    </Line>
  );
}

export function MicIcon(props: IconProps) {
  return (
    <Line {...props}>
      <rect x="9" y="3.5" width="6" height="11" rx="3" />
      <path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3" />
    </Line>
  );
}

export function MicOffIcon(props: IconProps) {
  return (
    <Line {...props}>
      <path d="M9 9v2.5a3 3 0 0 0 5.12 2.12" />
      <path d="M15 9.34V6.5a3 3 0 0 0-5.94-.6" />
      <path d="M5.5 11.5a6.5 6.5 0 0 0 11 4.65" />
      <path d="M18.5 11.5c0 .9-.18 1.77-.52 2.56" />
      <path d="M12 18v3" />
      <path d="m3 3 18 18" />
    </Line>
  );
}

export function HandIcon(props: IconProps) {
  return (
    <Line {...props}>
      <path d="M8 12.5V6a1.5 1.5 0 0 1 3 0v5-6.5a1.5 1.5 0 0 1 3 0V11 6a1.5 1.5 0 0 1 3 0v8.5a6.5 6.5 0 0 1-6.5 6.5c-2.4 0-3.8-1.1-5-3l-2.2-3.6a1.5 1.5 0 0 1 2.5-1.6Z" />
    </Line>
  );
}

/** Handset: leave or end the call. */
export function PhoneIcon(props: IconProps) {
  return (
    <Line {...props}>
      <path d="M6.5 4h3L11 8.5 9 10a11 11 0 0 0 5 5l1.5-2 4.5 1.5v3a2 2 0 0 1-2.2 2A15.5 15.5 0 0 1 4.5 6.2 2 2 0 0 1 6.5 4Z" />
    </Line>
  );
}

/** Rasa mark: a white serving cloche on a leaf disc. */
export function RasaMark(props: IconProps) {
  return (
    <svg viewBox="0 0 36 36" aria-hidden="true" focusable="false" {...props}>
      <circle cx="18" cy="18" r="18" className="fill-leaf" />
      <path d="M9.5 21.5a8.5 8.5 0 0 1 17 0Z" className="fill-on-dark" />
      <rect x="8" y="22.5" width="20" height="2.4" rx="1.2" className="fill-on-dark" />
      <circle cx="18" cy="11.6" r="1.5" className="fill-on-dark" />
    </svg>
  );
}
