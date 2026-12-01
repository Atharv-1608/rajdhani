export function initialsOf(name: string) {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const letters = words.length > 1 ? [words[0], words[words.length - 1]] : words;
  return letters.map((w) => w[0]?.toUpperCase()).join("");
}

export function Avatar({ name, className = "size-10 text-sm" }: { name: string; className?: string }) {
  return (
    <span
      aria-hidden
      className={`inline-grid shrink-0 place-items-center rounded-full border border-line bg-wash font-medium tracking-tight text-ink ${className}`}
    >
      {initialsOf(name)}
    </span>
  );
}
