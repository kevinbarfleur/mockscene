/**
 * AI Elements — Conversation component (adapted for Mockscene)
 * Based on: https://elements.ai-sdk.dev/components/conversation
 * Self-contained: no external component imports
 */

import type { ComponentProps } from 'react';

import { cn } from '@/lib/utils';
import { ArrowDownIcon } from 'lucide-react';
import { useCallback } from 'react';
import { StickToBottom, useStickToBottomContext } from 'use-stick-to-bottom';

type ConversationProps = ComponentProps<typeof StickToBottom>;

function Conversation({ className, ...props }: ConversationProps) {
  return (
    <StickToBottom
      className={cn('relative flex-1 overflow-y-hidden', className)}
      initial="smooth"
      resize="smooth"
      role="log"
      {...props}
    />
  );
}

type ConversationContentProps = ComponentProps<typeof StickToBottom.Content>;

function ConversationContent({
  className,
  ...props
}: ConversationContentProps) {
  return (
    <StickToBottom.Content
      className={cn('flex flex-col gap-4 p-3', className)}
      {...props}
    />
  );
}

type ConversationEmptyStateProps = ComponentProps<'div'> & {
  title?: string;
  description?: string;
  icon?: React.ReactNode;
};

function ConversationEmptyState({
  className,
  title = 'No annotations yet',
  description = 'Select a node and add an annotation',
  icon,
  children,
  ...props
}: ConversationEmptyStateProps) {
  return (
    <div
      className={cn(
        'flex size-full flex-col items-center justify-center gap-3 p-8 text-center',
        className
      )}
      {...props}
    >
      {children ?? (
        <>
          {icon && <div className={cn('text-muted-foreground')}>{icon}</div>}
          <div className={cn('space-y-1')}>
            <h3 className={cn('font-medium text-sm')}>{title}</h3>
            {description && (
              <p className={cn('text-muted-foreground text-sm')}>
                {description}
              </p>
            )}
          </div>
        </>
      )}
    </div>
  );
}

type ConversationScrollButtonProps = ComponentProps<'button'>;

function ConversationScrollButton({
  className,
  ...props
}: ConversationScrollButtonProps) {
  const { isAtBottom, scrollToBottom } = useStickToBottomContext();

  const handleScrollToBottom = useCallback(() => {
    scrollToBottom();
  }, [scrollToBottom]);

  if (isAtBottom) return null;

  return (
    <button
      type="button"
      className={cn(
        'absolute bottom-2 left-[50%] flex h-7 w-7 -translate-x-1/2 items-center justify-center rounded-full border border-input bg-background text-foreground shadow-sm transition-colors hover:bg-accent',
        className
      )}
      onClick={handleScrollToBottom}
      aria-label="Scroll to bottom"
      {...props}
    >
      <ArrowDownIcon className={cn('size-3')} />
    </button>
  );
}

export {
  Conversation,
  ConversationContent,
  ConversationEmptyState,
  ConversationScrollButton,
};
export type {
  ConversationProps,
  ConversationContentProps,
  ConversationEmptyStateProps,
  ConversationScrollButtonProps,
};
