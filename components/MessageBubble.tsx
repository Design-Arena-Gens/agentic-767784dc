import clsx from 'classnames';
import React from 'react';

export type ChatMessage = {
  role: 'user' | 'assistant';
  content: string;
};

export default function MessageBubble({ message }: { message: ChatMessage }) {
  const isUser = message.role === 'user';
  return (
    <div className={clsx('flex w-full', isUser ? 'justify-end' : 'justify-start')}>
      <div
        className={clsx(
          'max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-2 text-sm',
          isUser ? 'bg-brand text-white rounded-br-sm' : 'bg-gray-100 text-gray-900 rounded-bl-sm'
        )}
      >
        {message.content}
      </div>
    </div>
  );
}
