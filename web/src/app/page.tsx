import { Playground } from '@/components/Playground';

export default function Page() {
  return (
    <main className="px-6 pb-8 pt-14 sm:pt-16">
      <h1 className="text-center text-[clamp(2.1rem,4.6vw,3.2rem)] font-extrabold leading-[1.1] tracking-[-0.01em] text-ink">
        Doodle something for your calendar.
      </h1>
      <Playground />
    </main>
  );
}
