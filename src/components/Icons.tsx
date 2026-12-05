import type { JSX } from 'preact';

interface IconProps {
  size?: number;
}

function Svg({
  size = 20,
  children,
}: IconProps & { children: JSX.Element | JSX.Element[] }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="2.2"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
      class="icon-svg"
    >
      {children}
    </svg>
  );
}

export function IconBrandEmblem() {
  return (
    <svg
      width="36"
      height="36"
      viewBox="0 0 36 36"
      fill="none"
      aria-hidden="true"
      class="brand-emblem"
    >
      <rect width="36" height="36" rx="4" fill="#1F5C3A" stroke="#17261C" stroke-width="2" />
      <path d="M18 28V14" stroke="#F7F1E3" stroke-width="2.6" stroke-linecap="round" />
      <path d="M18 19c0-5 4-9 10-10-1 5-5 9-10 10z" fill="#E8B53A" />
      <path d="M18 22c0-4.5-3.5-7.5-8.5-8.5 1 4.5 4 7.5 8.5 8.5z" fill="#F7F1E3" />
    </svg>
  );
}

export function ClothTestDiagram() {
  const seeds = [
    true, true, false, true, true,
    true, true, true, false, true,
    false, true, true, true, true,
  ];
  return (
    <svg
      viewBox="0 0 280 120"
      class="cloth-diagram"
      role="img"
      aria-label="Illustration of wet cotton cloth germination test showing sprouted seeds with white roots and unsprouted seeds"
    >
      <rect x="4" y="4" width="272" height="112" rx="4" fill="#F7F1E3" stroke="#17261C" stroke-width="2" />
      <rect x="18" y="14" width="244" height="92" rx="3" fill="#FFFDF8" stroke="#7A4B27" stroke-width="2" stroke-dasharray="5 3" />
      {seeds.map((sprouted, i) => {
        const col = i % 5;
        const row = Math.floor(i / 5);
        const cx = 46 + col * 47;
        const cy = 32 + row * 28;
        return (
          <g key={i}>
            <ellipse cx={cx} cy={cy} rx="8" ry="5" fill="#7A4B27" stroke="#17261C" stroke-width="1.5" />
            {sprouted && (
              <path
                d={`M ${cx + 6} ${cy} Q ${cx + 14} ${cy - 4} ${cx + 19} ${cy + 4}`}
                fill="none"
                stroke="#1F5C3A"
                stroke-width="2.4"
                stroke-linecap="round"
              />
            )}
          </g>
        );
      })}
    </svg>
  );
}

export function IconCheck(props: IconProps) {
  return (
    <Svg {...props}>
      <polyline points="20 6 9 17 4 12" />
    </Svg>
  );
}

export function IconAlert(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
      <line x1="12" y1="9" x2="12" y2="13" />
      <line x1="12" y1="17" x2="12.01" y2="17" />
    </Svg>
  );
}

export function IconStop(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="12" r="9" />
      <line x1="5.6" y1="5.6" x2="18.4" y2="18.4" />
    </Svg>
  );
}

export function IconSeed(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M12 21c0-6 4-10 8-12-1 5-4 9-8 12z" />
      <path d="M12 21c0-5-3-9-7-10 1 5 3 8 7 10z" />
      <line x1="12" y1="21" x2="12" y2="10" />
    </Svg>
  );
}

export function IconRain(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M16 13a4 4 0 0 0-1-7.87A5 5 0 0 0 5.3 7.5 3.5 3.5 0 0 0 6.5 14h9.5z" />
      <line x1="8" y1="17" x2="7" y2="21" />
      <line x1="13" y1="17" x2="12" y2="21" />
      <line x1="18" y1="17" x2="17" y2="21" />
    </Svg>
  );
}

export function IconDroplet(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z" />
    </Svg>
  );
}

export function IconSun(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="12" r="4" />
      <line x1="12" y1="2" x2="12" y2="4" />
      <line x1="12" y1="20" x2="12" y2="22" />
      <line x1="4.93" y1="4.93" x2="6.34" y2="6.34" />
      <line x1="17.66" y1="17.66" x2="19.07" y2="19.07" />
      <line x1="2" y1="12" x2="4" y2="12" />
      <line x1="20" y1="12" x2="22" y2="12" />
    </Svg>
  );
}

export function IconSoil(props: IconProps) {
  return (
    <Svg {...props}>
      <rect x="3" y="13" width="18" height="7" rx="1" />
      <line x1="7" y1="16.5" x2="9" y2="16.5" />
      <line x1="13" y1="16.5" x2="16" y2="16.5" />
      <path d="M12 13V6" />
      <path d="M12 9c2-2 4-2 5-2" />
    </Svg>
  );
}

export function IconCamera(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
      <circle cx="12" cy="13" r="4" />
    </Svg>
  );
}

export function IconHand(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M18 11V6a2 2 0 0 0-4 0v4" />
      <path d="M14 10V4a2 2 0 0 0-4 0v6" />
      <path d="M10 10.5V6a2 2 0 0 0-4 0v8" />
      <path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15" />
    </Svg>
  );
}

export function IconShare(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="18" cy="5" r="3" />
      <circle cx="6" cy="12" r="3" />
      <circle cx="18" cy="19" r="3" />
      <line x1="8.6" y1="13.5" x2="15.4" y2="17.5" />
      <line x1="15.4" y1="6.5" x2="8.6" y2="10.5" />
    </Svg>
  );
}

export function IconQr(props: IconProps) {
  return (
    <Svg {...props}>
      <rect x="3" y="3" width="7" height="7" />
      <rect x="14" y="3" width="7" height="7" />
      <rect x="3" y="14" width="7" height="7" />
      <line x1="14" y1="14" x2="14" y2="21" />
      <line x1="21" y1="14" x2="21" y2="21" />
      <line x1="14" y1="18" x2="21" y2="18" />
    </Svg>
  );
}

export function IconBack(props: IconProps) {
  return (
    <Svg {...props}>
      <polyline points="15 18 9 12 15 6" />
    </Svg>
  );
}

export function IconWifi(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M5 12.55a11 11 0 0 1 14.08 0" />
      <path d="M8.53 16.11a6 6 0 0 1 6.95 0" />
      <line x1="12" y1="20" x2="12.01" y2="20" />
    </Svg>
  );
}

export function IconOffline(props: IconProps) {
  return (
    <Svg {...props}>
      <line x1="1" y1="1" x2="23" y2="23" />
      <path d="M16.72 11.06A10.94 10.94 0 0 1 19 12.55" />
      <path d="M5 12.55a10.94 10.94 0 0 1 5.17-2.39" />
      <path d="M8.53 16.11a6 6 0 0 1 6.95 0" />
      <line x1="12" y1="20" x2="12.01" y2="20" />
    </Svg>
  );
}

export function IconRetry(props: IconProps) {
  return (
    <Svg {...props}>
      <polyline points="23 4 23 10 17 10" />
      <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
    </Svg>
  );
}

export function IconSpeaker(props: IconProps) {
  return (
    <Svg {...props}>
      <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
      <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
      <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
    </Svg>
  );
}

export function IconZoom(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="11" cy="11" r="7" />
      <line x1="21" y1="21" x2="16.65" y2="16.65" />
      <line x1="11" y1="8" x2="11" y2="14" />
      <line x1="8" y1="11" x2="14" y2="11" />
    </Svg>
  );
}
