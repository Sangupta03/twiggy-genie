// Our logo: a kitchen ticket with a leaf on it.

export function Brand() {
  return (
    <span className="flex items-center gap-2.5 font-heading text-lg font-bold">
      <svg viewBox="0 0 32 36" className="h-9 w-8 shrink-0" aria-hidden>
        <path d="M2 4a4 4 0 0 1 4-4h20a4 4 0 0 1 4 4v32l-4.7-4-4.6 4-4.7-4-4.7 4-4.6-4L2 36z" fill="#f2b705" />
        <path d="M9 21C8 12 14 7 24 7c0 10-5 16-13 15.500z" fill="#0b3b29" />
        <path d="M8 25c2-6 6-10 11-13" fill="none" stroke="#f2b705" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
      <span className="whitespace-nowrap max-sm:in-[header]:sr-only">Twiggy Genie</span>
    </span>
  );
}
