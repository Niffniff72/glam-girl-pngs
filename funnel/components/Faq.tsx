import { FAQ } from '@/lib/content';

export function Faq() {
  return (
    <div className="space-y-3">
      {FAQ.map((item) => (
        <details key={item.q} className="group rounded-2xl border-2 border-plum bg-white p-5 open:shadow-retro">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-bold">
            {item.q}
            <span className="text-2xl text-glam transition group-open:rotate-45">+</span>
          </summary>
          <p className="mt-3 text-plum/80">{item.a}</p>
        </details>
      ))}
    </div>
  );
}
