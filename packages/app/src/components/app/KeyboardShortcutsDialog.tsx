import { useEffect, useRef } from 'react';
import { XIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { isMac } from '@/utils/platform';
import { useShortcutsDialogStore } from '@/stores/shortcuts';

const mac = isMac();
const MOD = mac ? '⌘' : 'Ctrl';
const ALT = mac ? '⌥' : 'Alt';

interface Shortcut {
  keys: string[];
  label: string;
}

interface ShortcutGroup {
  title: string;
  shortcuts: Shortcut[];
}

const GROUPS: ShortcutGroup[] = [
  {
    title: 'Navigation',
    shortcuts: [
      { keys: ['Space', 'hold'], label: 'Pan mode' },
      { keys: ['Scroll'], label: 'Pan canvas' },
      { keys: [MOD, 'Scroll'], label: 'Zoom' },
      { keys: [MOD, '0'], label: 'Fit to view' },
      { keys: [MOD, '1'], label: 'Zoom 100%' },
      { keys: [MOD, '+'], label: 'Zoom in' },
      { keys: [MOD, '-'], label: 'Zoom out' },
    ],
  },
  {
    title: 'Selection',
    shortcuts: [
      { keys: ['Click'], label: 'Select node' },
      { keys: ['Shift', 'Click'], label: 'Toggle selection' },
      { keys: [ALT, 'Click'], label: 'Select parent frame' },
      { keys: ['Escape'], label: 'Deselect all' },
    ],
  },
  {
    title: 'Flow View',
    shortcuts: [
      { keys: [ALT, 'hold'], label: 'Show transitive neighbors' },
    ],
  },
  {
    title: 'General',
    shortcuts: [
      { keys: ['?'], label: 'Keyboard shortcuts' },
    ],
  },
];

function Kbd({ children }: { children: string }) {
  return (
    <kbd
      className={cn(
        'inline-flex h-5 min-w-5 items-center justify-center rounded',
        'border border-border bg-muted px-1.5',
        'font-mono text-[10px] font-medium text-foreground',
      )}
    >
      {children}
    </kbd>
  );
}

function KeyboardShortcutsDialog() {
  const open = useShortcutsDialogStore((s) => s.open);
  const close = useShortcutsDialogStore((s) => s.close);
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    else if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      onClick={(e) => {
        if (e.target === dialogRef.current) close();
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.preventDefault();
          close();
        }
      }}
      className={cn(
        'fixed inset-0 z-50 m-auto w-96 max-w-[90vw] rounded-lg',
        'border border-border bg-card p-0 shadow-lg backdrop:bg-foreground/20',
      )}
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <h2 className="text-sm font-semibold text-foreground">
          Keyboard shortcuts
        </h2>
        <button
          type="button"
          onClick={close}
          className="flex size-6 items-center justify-center rounded text-muted-foreground hover:text-foreground"
          aria-label="Close"
        >
          <XIcon className="size-4" />
        </button>
      </div>

      {/* Body */}
      <div className="max-h-[60vh] overflow-y-auto px-4 py-3">
        {GROUPS.map((group, gi) => (
          <div key={group.title} className={cn(gi > 0 && 'mt-4')}>
            <h3 className="mb-2 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
              {group.title}
            </h3>
            <div className="flex flex-col gap-1.5">
              {group.shortcuts.map((shortcut) => (
                <div
                  key={shortcut.label}
                  className="flex items-center justify-between"
                >
                  <span className="text-xs text-foreground">
                    {shortcut.label}
                  </span>
                  <div className="flex items-center gap-1">
                    {shortcut.keys.map((key, ki) => (
                      <Kbd key={`${key}-${ki}`}>{key}</Kbd>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </dialog>
  );
}

export { KeyboardShortcutsDialog };
