import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createFileRoute } from '@tanstack/react-router';
import { useRef, useState } from 'react';

export const Route = createFileRoute('/upload')({
  component: UploadPage,
});

type UploadResult = {
  results: Array<{ filename: string; ok: boolean; runId?: string; error?: string }>;
};

function UploadPage() {
  const qc = useQueryClient();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragActive, setDragActive] = useState(false);
  const [lastResult, setLastResult] = useState<UploadResult | null>(null);

  const mutation = useMutation({
    mutationFn: async (files: File[]) => {
      const form = new FormData();
      for (const f of files) form.append('files', f);
      const res = await fetch('/api/uploads/run', {
        method: 'POST',
        body: form,
        credentials: 'include',
      });
      if (!res.ok) throw new Error(`upload failed: ${res.status}`);
      return (await res.json()) as UploadResult;
    },
    onSuccess: (data) => {
      setLastResult(data);
      qc.invalidateQueries();
    },
  });

  const onPick = () => inputRef.current?.click();
  const onFiles = (fs: FileList | null) => {
    if (!fs || fs.length === 0) return;
    mutation.mutate(Array.from(fs));
  };

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">Upload runs</h1>
      <p className="text-sm text-slate-400">
        STS2 セーブフォルダ内の <code className="text-emerald-400">.run</code> を
        ドラッグするか、クリックで選択してアップロード。原本は R2 に保管されます。
      </p>

      <button
        type="button"
        onDragOver={(e) => {
          e.preventDefault();
          setDragActive(true);
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragActive(false);
          onFiles(e.dataTransfer.files);
        }}
        onClick={onPick}
        className={`w-full cursor-pointer rounded-lg border-2 border-dashed p-12 text-center transition-colors ${
          dragActive
            ? 'border-emerald-500 bg-emerald-950/20'
            : 'border-slate-700 bg-slate-900 hover:border-slate-500'
        }`}
      >
        <p className="text-lg">
          {mutation.isPending
            ? 'Uploading…'
            : dragActive
              ? 'Drop files here'
              : 'Drag .run files here, or click to browse'}
        </p>
        <input
          ref={inputRef}
          type="file"
          accept=".run,application/json"
          multiple
          className="hidden"
          onChange={(e) => onFiles(e.target.files)}
        />
      </button>

      {lastResult && (
        <section className="rounded-lg border border-slate-800 bg-slate-900 p-6">
          <h2 className="mb-3 text-lg font-semibold">
            Last result:{' '}
            <span className="text-emerald-400">
              {lastResult.results.filter((r) => r.ok).length} ok
            </span>{' '}
            /{' '}
            <span className="text-red-400">
              {lastResult.results.filter((r) => !r.ok).length} failed
            </span>
          </h2>
          <ul className="space-y-1 text-sm">
            {lastResult.results.map((r, i) => (
              <li key={`${r.filename}-${i}`} className="flex items-center justify-between">
                <span className={r.ok ? 'text-slate-200' : 'text-red-400'}>
                  {r.ok ? '✓' : '✗'} {r.filename}
                </span>
                <span className="text-xs text-slate-500">{r.ok ? r.runId : r.error}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {mutation.isError && (
        <p className="text-red-400">Error: {String((mutation.error as Error).message)}</p>
      )}
    </div>
  );
}
