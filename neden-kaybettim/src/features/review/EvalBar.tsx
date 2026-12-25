type EvalBarProps = {
  whitePercent: number | null;
  orientation: 'white' | 'black';
  caption: string;
};

export function EvalBar({ whitePercent, orientation, caption }: EvalBarProps) {
  const known = whitePercent !== null;
  const white = known ? Math.max(2, Math.min(98, whitePercent)) : 50;
  const fromTop = orientation === 'black';

  return (
    <div
      className="relative h-auto w-3 shrink-0 self-stretch overflow-hidden rounded-sm bg-[#2a241c]"
      role="img"
      aria-label={caption}
      title={caption}
    >
      <div
        className="absolute inset-x-0 bg-[#f4efe6]"
        style={{
          height: `${white}%`,
          top: fromTop ? 0 : undefined,
          bottom: fromTop ? undefined : 0,
        }}
      />
    </div>
  );
}
