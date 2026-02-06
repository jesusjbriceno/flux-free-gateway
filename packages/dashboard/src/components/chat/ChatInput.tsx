import React, { ChangeEvent, KeyboardEvent } from 'react';

interface ChatInputProps {
    input: string;
    setInput: (value: string) => void;
    onSend: () => void;
    loading: boolean;
    placeholder: string;
    sendLabel: string;
}

export const ChatInput = ({ input, setInput, onSend, loading, placeholder, sendLabel }: ChatInputProps) => {
    return (
        <div className="p-6 bg-white/50 dark:bg-black/10 backdrop-blur-md border-t border-gray-100 dark:border-white/10">
            <div className="relative group">
                <input 
                    type="text" 
                    value={input}
                    onChange={(e: ChangeEvent<HTMLInputElement>) => setInput(e.target.value)}
                    onKeyDown={(e: KeyboardEvent<HTMLInputElement>) => e.key === 'Enter' && onSend()}
                    placeholder={placeholder}
                    className="w-full pl-6 pr-24 py-4 bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-white/5 focus:border-blue-500 outline-none shadow-inner transition-all text-gray-800 dark:text-white"
                />
                <button 
                    onClick={onSend}
                    disabled={loading}
                    className="absolute right-2 top-2 bottom-2 px-6 premium-gradient text-white rounded-xl font-bold text-sm shadow-lg shadow-blue-500/20 hover:scale-105 active:scale-95 transition-all disabled:opacity-50"
                >
                    {sendLabel}
                </button>
            </div>
        </div>
    );
};
