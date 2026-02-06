import React from 'react';

interface ChatHeaderProps {
    onClear: () => void;
}

export const ChatHeader = ({ onClear }: ChatHeaderProps) => {
    return (
        <div className="px-8 py-6 border-b border-gray-100 dark:border-white/5 flex items-center justify-between bg-white/50 dark:bg-black/10 backdrop-blur-sm">
            <div className="flex items-center gap-3">
                <div className="w-3 h-3 rounded-full bg-green-500 animate-pulse"></div>
                <span className="font-bold font-outfit text-gray-700 dark:text-gray-200">Aura Live Test</span>
            </div>
            <button onClick={onClear} className="text-xs font-bold uppercase tracking-widest text-gray-400 hover:text-primary-500 transition-colors">
                Clear Chat
            </button>
        </div>
    );
};
