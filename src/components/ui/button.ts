const base =
  "inline-flex items-center justify-center gap-2 rounded-full font-medium whitespace-nowrap transition-[background-color,border-color,color,scale] duration-200 ease-spring active:scale-[0.98] disabled:pointer-events-none disabled:opacity-60";

const variants = {
  primary: "bg-accent text-white hover:bg-accent-strong",
  /* Dusk's soft grey pill: present, but never competing with the primary. */
  quiet: "bg-[#efefed] text-ink hover:bg-line",
  outline: "border border-line-strong bg-surface text-ink hover:border-ink",
  ghost: "text-ink-2 hover:bg-wash hover:text-ink",
  danger: "bg-danger text-white hover:bg-[#8a2f2d]",
};

const sizes = {
  sm: "min-h-9 px-4 text-sm",
  md: "min-h-11 px-5 text-[15px]",
  lg: "min-h-12 px-6 text-base",
};

export function buttonClasses(
  variant: keyof typeof variants = "primary",
  size: keyof typeof sizes = "md",
) {
  return `${base} ${variants[variant]} ${sizes[size]}`;
}
