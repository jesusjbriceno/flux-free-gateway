import React, { useState, useRef, useEffect } from 'react';
import { ChatMessage } from './chat/ChatMessage.tsx';
import { ChatInput } from './chat/ChatInput.tsx';
import { ChatHeader } from './chat/ChatHeader.tsx';

interface ApiResponse {
    content: string;
    model_used?: string;
    provider?: string;
}

interface Props {
    placeholder: string;
    sendLabel: string;
}

export const TestChat = ({ placeholder, sendLabel }: Props) => {
    const [messages, setMessages] = useState<{role: string, content: string}[]>([]);
    const [input, setInput] = useState('');
    const [loading, setLoading] = useState(false);
    const scrollRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
    }, [messages]);

    const handleSend = async () => {
        if (!input.trim() || loading) return;
        
        const userMsg = { role: 'user', content: input };
        setMessages(prev => [...prev, userMsg]);
        const currentInput = input;
        setInput('');
        setLoading(true);

        try {
            const apiUrl = import.meta.env.PUBLIC_API_URL || '';
            const token = localStorage.getItem('aura_token');
            const response = await fetch(`${apiUrl}/api/v1/chat`, {
                method: 'POST',
                headers: { 
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ message: currentInput })
            });

            if (!response.ok) throw new Error('Auth required');
            
            const data = await response.json() as ApiResponse;
            setMessages(prev => [...prev, { role: 'assistant', content: data.content }]);
        } catch (error) {
            setMessages(prev => [...prev, { role: 'assistant', content: '⚠️ Error: Unauthorized or API offline. Please log in.' }]);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="max-w-4xl mx-auto flex flex-col h-[75vh] glass-card rounded-[2.5rem] border-white/20 overflow-hidden shadow-2xl">
            <ChatHeader onClear={() => setMessages([])} />

            {/* Messages Area */}
            <div ref={scrollRef} className="flex-1 overflow-y-auto p-8 space-y-6 scroll-smooth">
                {messages.length === 0 && (
                    <div className="h-full flex flex-col items-center justify-center text-center opacity-40">
                        <div className="w-16 h-16 rounded-3xl bg-gray-200 dark:bg-white/10 flex items-center justify-center mb-4">
                            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m3 21 1.9-5.7a8.5 8.5 0 1 1 3.8 3.8z"/></svg>
                        </div>
                        <p className="font-medium">No messages yet. Try asking something!</p>
                    </div>
                )}
                
                {messages.map((msg, i) => (
                    <ChatMessage key={i} role={msg.role} content={msg.content} />
                ))}

                {loading && (
                    <div className="flex justify-start">
                        <div className="bg-white dark:bg-gray-900/50 p-5 rounded-[2rem] rounded-tl-none border border-gray-100 dark:border-white/5 flex gap-1.5">
                            <div className="w-2 h-2 rounded-full bg-blue-500/40 animate-bounce [animation-delay:-0.3s]"></div>
                            <div className="w-2 h-2 rounded-full bg-blue-500/40 animate-bounce [animation-delay:-0.15s]"></div>
                            <div className="w-2 h-2 rounded-full bg-blue-500/40 animate-bounce"></div>
                        </div>
                    </div>
                )}
            </div>

            <ChatInput 
                input={input}
                setInput={setInput}
                onSend={handleSend}
                loading={loading}
                placeholder={placeholder}
                sendLabel={sendLabel}
            />
        </div>
    );
};
