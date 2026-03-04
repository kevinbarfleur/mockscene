import { useCallback } from 'react';
import { ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useDocumentStore } from '@/stores/document';
import {
  Collapsible,
  CollapsibleTrigger,
  CollapsiblePanel,
} from '@/components/ui/collapsible';
import { MarkdownEditor } from '@/components/app/MarkdownEditor';

interface NotesSectionProps {
  nodeId: string;
  note: string | undefined;
  locked: boolean;
}

function NotesSection({ nodeId, note, locked }: NotesSectionProps) {
  const setNodeNote = useDocumentStore((s) => s.setNodeNote);

  const handleChange = useCallback(
    (markdown: string) => {
      setNodeNote(nodeId, markdown || undefined);
    },
    [nodeId, setNodeNote],
  );

  return (
    <Collapsible defaultOpen={!!note}>
      <CollapsibleTrigger
        className={cn(
          'flex w-full items-center justify-between px-3 py-1.5',
          'hover:bg-accent/50',
        )}
      >
        <span className="text-[11px] font-medium text-muted-foreground">
          Notes
        </span>
        <ChevronRight className="h-3 w-3 text-muted-foreground transition-transform duration-200 data-[panel-open]:rotate-90" />
      </CollapsibleTrigger>
      <CollapsiblePanel>
        <div className="px-3 pb-2">
          {!note && locked ? (
            <p className="text-[10px] text-muted-foreground/50 italic">
              No notes
            </p>
          ) : (
            <MarkdownEditor
              content={note ?? ''}
              onChange={handleChange}
              placeholder="Add a note about this node…"
              readOnly={locked}
            />
          )}
        </div>
      </CollapsiblePanel>
    </Collapsible>
  );
}

export { NotesSection };
