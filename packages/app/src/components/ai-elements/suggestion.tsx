/**
 * AI Elements — Suggestion component (adapted for Mockscene)
 * Based on: https://elements.ai-sdk.dev/components/suggestion
 * Self-contained: no external component imports
 */

import type { ComponentProps } from 'react';

import { cn } from '@/lib/utils';
import { useCallback } from 'react';

type SuggestionsProps = ComponentProps<'div'>;

function Suggestions({ className, children, ...props }: SuggestionsProps) {
  return (
    <div className={cn('w-full overflow-x-auto whitespace-nowrap')} {...props}>
      <div className={cn('flex w-max flex-nowrap items-center gap-2', className)}>
        {children}
      </div>
    </div>
  );
}

type SuggestionProps = Omit<ComponentProps<'button'>, 'onClick'> & {
  suggestion: string;
  onClick?: (suggestion: string) => void;
};

function Suggestion({
  suggestion,
  onClick,
  className,
  children,
  ...props
}: SuggestionProps) {
  const handleClick = useCallback(() => {
    onClick?.(suggestion);
  }, [onClick, suggestion]);

  return (
    <button
      type="button"
      className={cn(
        'inline-flex cursor-pointer items-center rounded-full border border-input bg-background px-4 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-accent hover:text-accent-foreground',
        className
      )}
      onClick={handleClick}
      {...props}
    >
      {children ?? suggestion}
    </button>
  );
}

export { Suggestions, Suggestion };
export type { SuggestionsProps, SuggestionProps };
