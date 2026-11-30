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

export function UserIcon(props: IconProps) {
  return (
    <Line {...props}>
      <circle cx="12" cy="8.5" r="4" />
      <path d="M4.5 20c1.2-3.6 4-5.5 7.5-5.5s6.3 1.9 7.5 5.5" />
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
