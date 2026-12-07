interface TestimonialProps {
  quote: string;
  author: string;
}

export function Testimonial({ quote, author }: TestimonialProps) {
  return (
    <div className="rounded-xl bg-stone-50 p-4 text-sm text-stone-700">
      {quote}
      <p className="mt-2 text-xs text-stone-500">— {author}</p>
    </div>
  );
}
