import { formatBytes, type ProductFile } from '@/lib/downloads';

export function DownloadList({ files, token }: { files: ProductFile[]; token: string }) {
  if (files.length === 0) {
    return (
      <p className="rounded-2xl bg-blush/60 p-4 text-sm">
        Your files are being prepared. Refresh this page in a minute. If they still aren&apos;t here, reply to your
        receipt email and we&apos;ll sort it out.
      </p>
    );
  }
  return (
    <ul className="space-y-3">
      {files.map((f) => (
        <li key={f.id} className="flex flex-col gap-3 rounded-2xl border-2 border-plum bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-bold">{f.label}</p>
            <p className="text-sm text-plum/60">ZIP · {formatBytes(f.bytes)}</p>
          </div>
          {/* A plain link: the API checks access, then redirects to a short-lived signed URL */}
          <a href={`/api/download?token=${encodeURIComponent(token)}&file=${f.id}`} className="btn px-5 py-3 text-base" rel="nofollow">
            Download ⬇
          </a>
        </li>
      ))}
    </ul>
  );
}
