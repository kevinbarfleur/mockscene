/**
 * AI Elements — Message component (adapted for Mockscene)
 * Based on: https://elements.ai-sdk.dev/components/message
 * Stripped to essentials: Message, MessageContent, MessageResponse
 */

import type { HTMLAttributes } from 'react';

import { cn } from '@/lib/utils';
import { cjk } from '@streamdown/cjk';
import { code } from '@streamdown/code';
import { math } from '@streamdown/math';
import { memo } from 'react';
import { Streamdown } from 'streamdown';

type MessageRole = 'user' | 'assistant' | 'system' | 'data' | 'tool';

type MessageProps = HTMLAttributes<HTMLDivElement> & {
  from: MessageRole;
};

function MessageRoot({ className, from, ...props }: MessageProps) {
  return (
    <div
      className={cn(
        'group flex w-full max-w-[95%] flex-col gap-2',
        from === 'user' ? 'is-user ml-auto justify-end' : 'is-assistant',
        className
      )}
      {...props}
    />
  );
}

type MessageContentProps = HTMLAttributes<HTMLDivElement>;

function MessageContent({
  children,
  className,
  ...props
}: MessageContentProps) {
  return (
    <div
      className={cn(
        'flex w-fit min-w-0 max-w-full flex-col gap-2 overflow-hidden text-sm',
        'group-[.is-user]:ml-auto group-[.is-user]:rounded-lg group-[.is-user]:bg-secondary group-[.is-user]:px-4 group-[.is-user]:py-3 group-[.is-user]:text-foreground',
        'group-[.is-assistant]:text-foreground',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

interface MessageResponseProps {
  children?: string;
  className?: string;
}

const streamdownPlugins = { cjk, code, math };

const MessageResponse = memo(
  function MessageResponse({ className, children }: MessageResponseProps): React.JSX.Element {
    return (
      <Streamdown
        className={cn(
          'size-full [&>*:first-child]:mt-0 [&>*:last-child]:mb-0',
          className
        )}
        plugins={streamdownPlugins}
      >
        {children}
      </Streamdown>
    );
  },
  (prevProps, nextProps) => prevProps.children === nextProps.children
);

export {
  MessageRoot as Message,
  MessageContent,
  MessageResponse,
};
export type { MessageProps, MessageContentProps, MessageResponseProps, MessageRole };
