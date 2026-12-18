import { Playground } from '@/components/Playground';

export default function Page() {
  return (
    <main className="px-6 pb-8 pt-14 sm:pt-16">
      <h1 className="mx-auto max-w-[980px] text-[clamp(1.9rem,3.6vw,2.6rem)] font-extrabold leading-[1.1] tracking-[-0.01em] text-ink">
        Doodle something for your calendar.
      </h1>
      <Playground />
    </main>
  );
}
