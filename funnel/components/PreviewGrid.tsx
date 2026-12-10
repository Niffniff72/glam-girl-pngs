import Image from 'next/image';

const PLACEHOLDERS = [
  { emoji: '🌅', bg: 'bg-tangerine' },
  { emoji: '🍒', bg: 'bg-blush' },
  { emoji: '🪩', bg: 'bg-teal' },
  { emoji: '💋', bg: 'bg-mustard' },
  { emoji: '🌼', bg: 'bg-glam' },
  { emoji: '🛼', bg: 'bg-blush' },
  { emoji: '🕶️', bg: 'bg-mustard' },
  { emoji: '🌈', bg: 'bg-tangerine' },
];

// Shows real previews when you add them in lib/content.ts, colorful tiles until then.
export function PreviewGrid({ images, count = 8 }: { images: { src: string; alt: string }[]; count?: number }) {
  const tiles = images.length > 0 ? images.slice(0, count) : null;
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
      {tiles
        ? tiles.map((img) => (
            <div key={img.src} className="relative aspect-square overflow-hidden rounded-2xl border-2 border-plum bg-white">
              <Image src={img.src} alt={img.alt} fill sizes="(min-width: 640px) 25vw, 50vw" className="object-contain p-2" />
            </div>
          ))
        : PLACEHOLDERS.slice(0, count).map((p, i) => (
            <div
              key={i}
              aria-hidden
              className={`flex aspect-square items-center justify-center rounded-2xl border-2 border-plum text-5xl ${p.bg}`}
            >
              {p.emoji}
            </div>
          ))}
    </div>
  );
}
