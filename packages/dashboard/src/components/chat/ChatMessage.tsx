import React from 'react';

interface ChatMessageProps {
    role: string;
    content: string;
}

export const ChatMessage = ({ role, content }: ChatMessageProps) => {
    const isUser = role === 'user';
    
    return (
        <div className={`flex ${isUser ? 'justify-end' : 'justify-start'} animate-in fade-in slide-in-from-bottom-2 duration-300`}>
            <div className={`max-w-[85%] p-5 rounded-[2rem] shadow-sm ${
                isUser 
                ? 'premium-gradient text-white rounded-tr-none' 
                : 'bg-white dark:bg-gray-900/50 border border-gray-100 dark:border-white/5 text-gray-800 dark:text-gray-200 rounded-tl-none font-medium leading-relaxed'
            }`}>
                {content}
            </div>
        </div>
    );
};
