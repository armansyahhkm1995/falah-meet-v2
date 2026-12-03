"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { Bold, Download, Heading1, Heading2, Heading3, Italic, List, ListOrdered } from "lucide-react";
import { Button } from "@/components/ui/button";
import { isNotesEmpty, notesToMarkdown } from "@/lib/notes";
import { cn } from "@/lib/utils";

type NotesViewProps = {
  roomCode: string;
  html: string;
  canEdit: boolean;
  onChange: (html: string) => void;
};

const CONTENT_CLASS =
  "min-h-40 text-sm leading-relaxed outline-none [&_h1]:my-2 [&_h1]:text-xl [&_h1]:font-semibold [&_h2]:my-2 [&_h2]:text-lg [&_h2]:font-semibold [&_h3]:my-1.5 [&_h3]:text-base [&_h3]:font-semibold [&_ol]:list-decimal [&_ol]:pl-5 [&_ul]:list-disc [&_ul]:pl-5";

/// Berbagi catatan: host menulis (format dasar), peserta lain melihat langsung dan bisa mengunduh.
export function NotesView({ roomCode, html, canEdit, onChange }: NotesViewProps) {
  const editorRef = useRef<HTMLDivElement>(null);

  // Menyalin catatan dari peserta lain ke editor, tanpa mengganggu kursor saat sedang menulis.
  useEffect(() => {
    const editor = editorRef.current;
    if (!editor || editor.innerHTML === html) return;
    if (canEdit && document.activeElement === editor) return;
    editor.innerHTML = html;
  }, [html, canEdit]);

  const applyFormat = (command: string, value?: string) => {
    editorRef.current?.focus();
    document.execCommand(command, false, value);
    if (editorRef.current) onChange(editorRef.current.innerHTML);
  };

  const handleDownload = () => {
    const markdown = notesToMarkdown(html);
    const url = URL.createObjectURL(new Blob([markdown], { type: "text/markdown;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `catatan-${roomCode}.md`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3 px-4 py-3">
      {canEdit ? (
        <div role="toolbar" aria-label="Format catatan" className="flex flex-wrap items-center gap-1 border-b border-sky-100 pb-3">
          <FormatButton label="Tebal" onClick={() => applyFormat("bold")}>
            <Bold />
          </FormatButton>
          <FormatButton label="Miring" onClick={() => applyFormat("italic")}>
            <Italic />
          </FormatButton>
          <span aria-hidden className="mx-1 h-5 w-px bg-sky-200" />
          <FormatButton label="Judul 1" onClick={() => applyFormat("formatBlock", "h1")}>
            <Heading1 />
          </FormatButton>
          <FormatButton label="Judul 2" onClick={() => applyFormat("formatBlock", "h2")}>
            <Heading2 />
          </FormatButton>
          <FormatButton label="Judul 3" onClick={() => applyFormat("formatBlock", "h3")}>
            <Heading3 />
          </FormatButton>
          <span aria-hidden className="mx-1 h-5 w-px bg-sky-200" />
          <FormatButton label="Daftar berpoin" onClick={() => applyFormat("insertUnorderedList")}>
            <List />
          </FormatButton>
          <FormatButton label="Daftar bernomor" onClick={() => applyFormat("insertOrderedList")}>
            <ListOrdered />
          </FormatButton>
          <FormatButton label="Unduh catatan" onClick={handleDownload} className="ml-auto bg-primary text-primary-foreground hover:bg-primary/90 hover:text-primary-foreground">
            <Download />
          </FormatButton>
        </div>
      ) : (
        <div className="flex items-center justify-between gap-2 border-b border-sky-100 pb-3">
          <p className="text-xs text-muted-foreground">Catatan dibagikan pembuat rapat (hanya-baca).</p>
          <FormatButton label="Unduh catatan" onClick={handleDownload} disabled={isNotesEmpty(html)}>
            <Download />
          </FormatButton>
        </div>
      )}

      {canEdit ? (
        <div
          ref={editorRef}
          contentEditable
          suppressContentEditableWarning
          role="textbox"
          aria-multiline="true"
          aria-label="Catatan rapat"
          data-placeholder="Ketik untuk menulis ..."
          onInput={(event) => onChange(event.currentTarget.innerHTML)}
          className={cn(CONTENT_CLASS, "flex-1 overflow-y-auto empty:before:text-muted-foreground empty:before:content-[attr(data-placeholder)]")}
        />
      ) : isNotesEmpty(html) ? (
        <p className="py-6 text-center text-xs text-muted-foreground">Belum ada catatan yang dibagikan.</p>
      ) : (
        <div ref={editorRef} aria-label="Catatan rapat" className={cn(CONTENT_CLASS, "flex-1 overflow-y-auto")} />
      )}
    </div>
  );
}

function FormatButton({
  label,
  onClick,
  disabled,
  className,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Button
      type="button"
      variant="outline"
      size="icon-sm"
      aria-label={label}
      title={label}
      disabled={disabled}
      // mouseDown dicegah agar seleksi teks di editor tidak hilang saat tombol ditekan.
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
      className={cn("rounded-lg", className)}
    >
      {children}
    </Button>
  );
}
