import { useCallback, useState } from 'react';
import { PlusIcon, StickyNoteIcon, Trash2Icon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useDocumentStore } from '@/stores/document';
import type { GlobalNote } from '@/types/document';
import { MarkdownEditor } from './MarkdownEditor';

const EMPTY_NOTES: GlobalNote[] = [];

function GlobalNotesPanel() {
  const globalNotes = useDocumentStore(
    (s) => s.document.pages[s.activePageIndex]?.globalNotes ?? EMPTY_NOTES,
  );
  const addGlobalNote = useDocumentStore((s) => s.addGlobalNote);
  const updateGlobalNote = useDocumentStore((s) => s.updateGlobalNote);
  const removeGlobalNote = useDocumentStore((s) => s.removeGlobalNote);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selectedNote = globalNotes.find((n) => n.id === selectedId);

  const handleCreate = useCallback(() => {
    const note: GlobalNote = {
      id: `note-${crypto.randomUUID()}`,
      title: 'Untitled',
      content: '',
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    addGlobalNote(note);
    setSelectedId(note.id);
  }, [addGlobalNote]);

  const handleDelete = useCallback(
    (id: string) => {
      removeGlobalNote(id);
      if (selectedId === id) setSelectedId(null);
    },
    [removeGlobalNote, selectedId],
  );

  const handleTitleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      if (!selectedId) return;
      updateGlobalNote(selectedId, { title: e.target.value });
    },
    [selectedId, updateGlobalNote],
  );

  const handleContentChange = useCallback(
    (markdown: string) => {
      if (!selectedId) return;
      updateGlobalNote(selectedId, { content: markdown });
    },
    [selectedId, updateGlobalNote],
  );

  if (globalNotes.length === 0 && !selectedNote) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-3 p-4 select-none">
        <StickyNoteIcon className="size-6 text-muted-foreground/30" />
        <div className="text-center">
          <p className="text-xs text-muted-foreground">No notes yet</p>
          <p className="mt-0.5 text-[10px] text-muted-foreground/60">
            Create a note to document your design decisions
          </p>
        </div>
        <button
          type="button"
          onClick={handleCreate}
          className={cn(
            'mt-1 flex items-center gap-1.5 rounded-md px-3 py-1.5',
            'text-xs font-medium text-foreground',
            'border border-border bg-background hover:bg-accent',
          )}
        >
          <PlusIcon className="size-3.5" />
          New note
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      {/* Note list header */}
      <div className="flex items-center justify-between border-b border-border px-3 py-1.5">
        <span className="text-[11px] font-medium text-muted-foreground">
          {globalNotes.length} note{globalNotes.length !== 1 ? 's' : ''}
        </span>
        <button
          type="button"
          onClick={handleCreate}
          className="flex size-5 items-center justify-center rounded text-muted-foreground hover:text-foreground"
          aria-label="Create note"
        >
          <PlusIcon className="size-3.5" />
        </button>
      </div>

      {/* Note list */}
      <div className="flex flex-col border-b border-border">
        {globalNotes.map((note) => (
          <div
            key={note.id}
            className={cn(
              'flex items-center justify-between px-3 py-1.5',
              'cursor-pointer text-xs hover:bg-accent/50',
              selectedId === note.id && 'bg-accent text-accent-foreground',
            )}
          >
            <button
              type="button"
              className="flex-1 truncate text-left"
              onClick={() => setSelectedId(note.id)}
            >
              {note.title || 'Untitled'}
            </button>
            <button
              type="button"
              onClick={() => handleDelete(note.id)}
              className="ml-1 flex size-5 shrink-0 items-center justify-center rounded text-muted-foreground hover:text-destructive-foreground"
              aria-label="Delete note"
            >
              <Trash2Icon className="size-3" />
            </button>
          </div>
        ))}
      </div>

      {/* Selected note editor */}
      {selectedNote ? (
        <div className="flex flex-1 flex-col overflow-y-auto p-3">
          <input
            type="text"
            value={selectedNote.title}
            onChange={handleTitleChange}
            placeholder="Note title"
            className={cn(
              'mb-2 w-full rounded border border-border bg-transparent px-2 py-1',
              'text-xs font-medium text-foreground placeholder:text-muted-foreground/50',
              'focus:border-ring focus:outline-none focus:ring-1 focus:ring-ring',
            )}
          />
          <MarkdownEditor
            content={selectedNote.content}
            onChange={handleContentChange}
            placeholder="Write your note…"
          />
        </div>
      ) : (
        <div className="flex flex-1 items-center justify-center p-3">
          <p className="text-[10px] text-muted-foreground/50 select-none">
            Select a note to edit
          </p>
        </div>
      )}
    </div>
  );
}

export { GlobalNotesPanel };
