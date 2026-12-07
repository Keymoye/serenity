const SIZES: Record<number, string> = {
  2: 'h-4 w-4',
  3: 'h-5 w-5',
  4: 'h-6 w-6',
  5: 'h-8 w-8',
};

export function Spinner({ size = 4 }: { size?: number }) {
  const cls = `${SIZES[size] ?? SIZES[4]} animate-spin motion-reduce:animate-none rounded-full border-2 border-t-transparent`;
  return <div className={cls} role="status" aria-label="Loading" aria-busy="true" />;
}