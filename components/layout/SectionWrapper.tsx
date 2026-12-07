interface SectionWrapperProps {
  children: React.ReactNode;
  variant?: 'default' | 'muted' | 'cream' | 'narrow';
}

export function SectionWrapper({ children, variant = 'default' }: SectionWrapperProps) {
  const bg = variant === 'muted' ? 'bg-stone-50' : variant === 'cream' ? 'bg-spa-cream' : '';
  const width = variant === 'narrow' ? 'max-w-content' : 'max-w-wide';
  return (
    <section className={`${bg} mx-auto ${width} px-4 py-10`}>{children}</section>
  );
}