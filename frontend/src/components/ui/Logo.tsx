import { useId } from "react";

/** Logo « micro-montagne » : les monts du Fouta Djallon dans la tête du micro. */
export function LogoSymbole({ className = "h-9 w-9", clair = false }: { className?: string; clair?: boolean }) {
  const id = useId();
  const trait = clair ? "#F6F1E7" : "#14231B";
  return (
    <svg viewBox="0 0 200 200" className={className} aria-hidden="true">
      <defs>
        <clipPath id={id}>
          <rect x="68" y="18" width="64" height="96" rx="32" />
        </clipPath>
      </defs>
      <rect x="68" y="18" width="64" height="96" rx="32" fill="#FFC629" />
      <g clipPath={`url(#${id})`}>
        <polygon points="56,116 84,64 98,84 118,48 146,116" fill="#2E5A43" />
        <polygon points="109,62 118,48 127,62" fill="#F6F1E7" />
      </g>
      <g stroke={trait} strokeWidth="10" fill="none" strokeLinecap="round">
        <path d="M52 82 v8 a48 48 0 0 0 96 0 v-8" />
        <line x1="100" y1="138" x2="100" y2="168" />
        <line x1="74" y1="174" x2="126" y2="174" />
      </g>
    </svg>
  );
}

export function Logo({ clair = false }: { clair?: boolean }) {
  return (
    <span className="flex items-center gap-2.5">
      <LogoSymbole clair={clair} />
      <span className="font-titre text-lg leading-none font-bold tracking-tight">
        Lelou <span className={clair ? "text-projecteur" : "text-colline"}>Slam</span>
      </span>
    </span>
  );
}
