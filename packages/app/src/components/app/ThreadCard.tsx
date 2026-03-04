import { useState, useCallback, useRef, useEffect } from 'react';
import { Check, ChevronRight, RotateCcw, Send, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAnnotationsStore } from '@/stores/annotations';
import type { AnnotationThread } from '@/types/annotations';
import {
  Collapsible,
  CollapsibleTrigger,
  CollapsiblePanel,
} from '@/components/ui/collapsible';
import {
  Conversation,
  ConversationContent,
  ConversationScrollButton,
} from '@/components/ai-elements/conversation';
import {
  Message,
  MessageContent,
  MessageResponse,
} from '@/components/ai-elements/message';

interface ThreadCardProps {
  thread: AnnotationThread;
}

function ThreadCard({ thread }: ThreadCardProps) {
  const [input, setInput] = useState('');
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const addMessage = useAnnotationsStore((s) => s.addMessage);
  const resolveThread = useAnnotationsStore((s) => s.resolveThread);
  const reopenThread = useAnnotationsStore((s) => s.reopenThread);
  const deleteThread = useAnnotationsStore((s) => s.deleteThread);

  const handleSend = useCallback(() => {
    const trimmed = input.trim();
    if (!trimmed) return;
    addMessage(thread.id, 'user', trimmed);
    setInput('');
  }, [input, thread.id, addMessage]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        handleSend();
      }
    },
    [handleSend],
  );

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (confirmingDelete && !dialog.open) dialog.showModal();
    else if (!confirmingDelete && dialog.open) dialog.close();
  }, [confirmingDelete]);

  const handleConfirmDelete = useCallback(() => {
    deleteThread(thread.id);
    setConfirmingDelete(false);
  }, [thread.id, deleteThread]);

  const isOpen = thread.status === 'open';

  return (
    <Collapsible defaultOpen={isOpen}>
      <div className="rounded-lg border border-border bg-card">
        {/* Header — clickable trigger to expand/collapse */}
        <CollapsibleTrigger
          className={cn(
            'flex w-full items-center justify-between px-3 py-2',
            'border-b border-border',
          )}
        >
          <div className="flex items-center gap-1.5">
            <ChevronRight className="h-3 w-3 text-muted-foreground transition-transform duration-200 data-[panel-open]:rotate-90" />
            {isOpen ? (
              <span className="h-2 w-2 rounded-full bg-warning" />
            ) : (
              <Check className="h-3 w-3 text-success" />
            )}
            <span className="text-[11px] font-medium text-muted-foreground">
              {isOpen ? 'Open' : 'Resolved'}
            </span>
          </div>
          {/* Action buttons — stop propagation to avoid toggling */}
          <div
            className="flex items-center gap-0.5"
            onClick={(e) => e.stopPropagation()}
            onKeyDown={(e) => e.stopPropagation()}
          >
            {isOpen ? (
              <button
                type="button"
                onClick={() => resolveThread(thread.id)}
                className="flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                aria-label="Resolve thread"
              >
                <Check className="h-3 w-3" />
                Resolve
              </button>
            ) : (
              <button
                type="button"
                onClick={() => reopenThread(thread.id)}
                className="flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                aria-label="Reopen thread"
              >
                <RotateCcw className="h-3 w-3" />
                Reopen
              </button>
            )}
            <button
              type="button"
              onClick={() => setConfirmingDelete(true)}
              className="flex h-5 w-5 items-center justify-center rounded text-muted-foreground hover:text-destructive-foreground"
              aria-label="Delete thread"
            >
              <Trash2 className="h-3 w-3" />
            </button>
          </div>
        </CollapsibleTrigger>

        {/* Collapsible content — Conversation + Input */}
        <CollapsiblePanel>
          {/* Messages — AI Elements Conversation + Message */}
          <Conversation className="max-h-72">
            <ConversationContent>
              {thread.messages.map((msg) => (
                <Message key={msg.id} from={msg.role}>
                  <MessageContent>
                    {msg.role === 'assistant' ? (
                      <MessageResponse>{msg.content}</MessageResponse>
                    ) : (
                      <p className="text-xs leading-relaxed">{msg.content}</p>
                    )}
                  </MessageContent>
                </Message>
              ))}
            </ConversationContent>
            <ConversationScrollButton />
          </Conversation>

          {/* Input */}
          {isOpen && (
            <div className="flex items-end gap-1.5 border-t border-border px-3 py-2">
              <textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Add a note..."
                rows={1}
                className="flex-1 resize-none bg-transparent text-xs text-foreground placeholder:text-muted-foreground focus:outline-none"
              />
              <button
                type="button"
                onClick={handleSend}
                disabled={!input.trim()}
                className="flex h-6 w-6 shrink-0 items-center justify-center rounded text-muted-foreground hover:text-foreground disabled:opacity-30"
                aria-label="Send message"
              >
                <Send className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </CollapsiblePanel>

        {/* Delete confirmation */}
        {confirmingDelete && (
          <dialog
            ref={dialogRef}
            role="alertdialog"
            aria-labelledby={`delete-title-${thread.id}`}
            aria-describedby={`delete-desc-${thread.id}`}
            onClick={(e) => {
              if (e.target === dialogRef.current) setConfirmingDelete(false);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Escape') setConfirmingDelete(false);
            }}
            className={cn(
              'fixed inset-0 z-50 m-auto w-80 max-w-[90vw] rounded-lg',
              'border border-border bg-card p-0 shadow-lg backdrop:bg-foreground/20',
            )}
          >
            <div className={cn('flex flex-col gap-3 p-4')}>
              <h3 id={`delete-title-${thread.id}`} className={cn('text-sm font-medium text-foreground')}>
                Delete annotation?
              </h3>
              <p id={`delete-desc-${thread.id}`} className={cn('text-xs text-muted-foreground')}>
                This annotation and all its messages will be permanently
                deleted.
              </p>
              <div className={cn('flex items-center justify-end gap-2 pt-1')}>
                <button
                  type="button"
                  autoFocus
                  onClick={() => setConfirmingDelete(false)}
                  className={cn(
                    'rounded-md px-3 py-1.5 text-xs font-medium text-foreground hover:bg-accent',
                  )}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmDelete}
                  className={cn(
                    'rounded-md bg-destructive px-3 py-1.5 text-xs font-medium text-primary-foreground hover:bg-destructive/90',
                  )}
                >
                  Delete
                </button>
              </div>
            </div>
          </dialog>
        )}
      </div>
    </Collapsible>
  );
}

export { ThreadCard };
