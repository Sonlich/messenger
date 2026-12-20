import { formatSize } from "../lib/format";
import { XIcon } from "./icons";

type PendingFilesProps = {
  files: File[];
  onRemove: (index: number) => void;
};

export const PendingFiles = ({ files, onRemove }: PendingFilesProps) => {
  if (files.length === 0) return null;

  return (
    <ul className="flex flex-wrap gap-2" aria-label="Files to send">
      {files.map((file, index) => (
        <li
          key={`${file.name}-${index}`}
          className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-100 py-1 pr-1 pl-2.5 text-sm text-slate-700"
        >
          <span className="max-w-[180px] truncate">{file.name}</span>
          <span className="text-slate-500">{formatSize(file.size)}</span>
          <button
            type="button"
            onClick={() => onRemove(index)}
            aria-label={`Remove ${file.name}`}
            className="rounded-lg p-1 text-slate-500 hover:bg-slate-200"
          >
            <XIcon className="h-3.5 w-3.5" />
          </button>
        </li>
      ))}
    </ul>
  );
};
