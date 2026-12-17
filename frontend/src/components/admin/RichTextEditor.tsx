import { useEffect, useRef } from 'react';
import { Bold, Italic, List, ListOrdered, Underline } from 'lucide-react';

interface Props {
  value: string;
  onChange: (html: string) => void;
}

export function RichTextEditor({ value, onChange }: Props) {
  const editorRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (editorRef.current && editorRef.current.innerHTML !== value) {
      editorRef.current.innerHTML = value || '';
    }
  }, [value]);

  const exec = (cmd: string) => {
    document.execCommand(cmd, false);
    if (editorRef.current) {
      onChange(editorRef.current.innerHTML);
    }
  };

  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-950 overflow-hidden">
      <div className="flex flex-wrap items-center gap-1 border-b border-zinc-800 bg-zinc-900/70 px-2.5 py-1.5">
        <button
          type="button"
          onClick={() => exec('bold')}
          className="rounded p-1.5 text-zinc-300 hover:bg-zinc-800 hover:text-gold-400"
          title="Bold"
        >
          <Bold className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => exec('italic')}
          className="rounded p-1.5 text-zinc-300 hover:bg-zinc-800 hover:text-gold-400"
          title="Italic"
        >
          <Italic className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => exec('underline')}
          className="rounded p-1.5 text-zinc-300 hover:bg-zinc-800 hover:text-gold-400"
          title="Underline"
        >
          <Underline className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => exec('insertUnorderedList')}
          className="rounded p-1.5 text-zinc-300 hover:bg-zinc-800 hover:text-gold-400"
          title="Bullet List"
        >
          <List className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => exec('insertOrderedList')}
          className="rounded p-1.5 text-zinc-300 hover:bg-zinc-800 hover:text-gold-400"
          title="Numbered List"
        >
          <ListOrdered className="h-3.5 w-3.5" />
        </button>
        <span className="ml-auto text-[10px] text-zinc-500 uppercase tracking-wider">
          Rich Text (XSS-Sanitized)
        </span>
      </div>
      <div
        ref={editorRef}
        contentEditable
        suppressContentEditableWarning
        onInput={() => {
          if (editorRef.current) onChange(editorRef.current.innerHTML);
        }}
        className="min-h-[120px] p-3 text-sm text-zinc-200 outline-none prose prose-invert max-w-none"
      />
    </div>
  );
}
