import React, { useState, useRef, useEffect } from 'react';
import { sendMessageToAI } from '../services/aiService';

const AIAssistant = () => {
    const [isOpen, setIsOpen] = useState(false);
    const [messages, setMessages] = useState([]);
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');
    const messagesEndRef = useRef(null);
    const textareaRef = useRef(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages, isLoading]);

    useEffect(() => {
        if (textareaRef.current) {
            textareaRef.current.style.height = 'auto';
            textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 120)}px`;
        }
    }, [input]);

    const handleSend = async () => {
        const trimmed = input.trim();
        if (!trimmed || isLoading) return;

        const userMsg = { id: Date.now(), role: 'user', content: trimmed };
        const updatedMessages = [...messages, userMsg];
        setMessages(updatedMessages);
        setInput('');
        setError('');
        setIsLoading(true);

        try {
            const aiContent = await sendMessageToAI(updatedMessages);
            const aiMsg = { id: Date.now() + 1, role: 'assistant', content: aiContent };
            setMessages((prev) => [...prev, aiMsg]);
        } catch (err) {
            setError(err.message || 'Something went wrong. Please try again.');
        } finally {
            setIsLoading(false);
        }
    };

    const handleKeyDown = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSend();
        }
    };

    const handleClearChat = () => {
        setMessages([]);
        setError('');
    };

    const quickQuestions = [
        'How do I transfer money?',
        'What are banking tips?',
        'How to save more?',
        'Check my financial health',
    ];

    return (
        <>
            {/* Floating Toggle Button */}
            <button
                onClick={() => setIsOpen((prev) => !prev)}
                title="AI Assistant"
                className="fixed bottom-6 right-6 z-50 w-14 h-14 rounded-full shadow-2xl flex items-center justify-center transition-all duration-300 hover:scale-110 active:scale-95"
                style={{
                    background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 50%, #06b6d4 100%)',
                    boxShadow: '0 8px 32px rgba(99,102,241,0.45)',
                }}
            >
                {isOpen ? (
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        <line x1="18" y1="6" x2="6" y2="18" />
                        <line x1="6" y1="6" x2="18" y2="18" />
                    </svg>
                ) : (
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M12 2a10 10 0 0 1 10 10 10 10 0 0 1-10 10 10 10 0 0 1-10-10 10 10 0 0 1 10-10z" />
                        <path d="M12 6v6l4 2" stroke="white" strokeWidth="2" strokeLinecap="round" />
                        <circle cx="12" cy="12" r="3" fill="white" fillOpacity="0.3" />
                        {/* AI sparkle icon */}
                        <path d="M9 9l-1-2-2-1 2-1 1-2 1 2 2 1-2 1zM18 4l-.7-1.5L16 2l1.3-.5L18 0l.7 1.5L20 2l-1.3.5z" fill="white" />
                    </svg>
                )}
                {/* Pulse ring when closed */}
                {!isOpen && (
                    <span className="absolute inline-flex h-full w-full rounded-full opacity-30 animate-ping"
                        style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)' }}
                    />
                )}
            </button>

            {/* Chat Panel */}
            {isOpen && (
                <div
                    className="fixed bottom-24 right-6 z-50 w-96 max-w-[calc(100vw-2rem)] rounded-2xl shadow-2xl flex flex-col overflow-hidden"
                    style={{
                        height: '560px',
                        background: 'linear-gradient(160deg, #1e1b4b 0%, #312e81 40%, #1e3a5f 100%)',
                        border: '1px solid rgba(99,102,241,0.3)',
                    }}
                >
                    {/* Header */}
                    <div className="flex items-center justify-between px-4 py-3 border-b border-white/10"
                        style={{ background: 'rgba(255,255,255,0.05)' }}
                    >
                        <div className="flex items-center space-x-3">
                            <div className="w-9 h-9 rounded-full flex items-center justify-center"
                                style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)' }}
                            >
                                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                    <path d="M12 2a10 10 0 0 1 10 10 10 10 0 0 1-10 10 10 10 0 0 1-10-10 10 10 0 0 1 10-10z" />
                                    <path d="M12 8v4l3 1.5" />
                                </svg>
                            </div>
                            <div>
                                <p className="text-white font-bold text-sm">KodBank AI</p>
                                <p className="text-indigo-300 text-xs">Powered by DeepSeek</p>
                            </div>
                        </div>
                        <div className="flex items-center space-x-2">
                            {messages.length > 0 && (
                                <button
                                    onClick={handleClearChat}
                                    title="Clear chat"
                                    className="text-indigo-300 hover:text-white transition-colors p-1 rounded-lg hover:bg-white/10"
                                >
                                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                        <polyline points="3 6 5 6 21 6" />
                                        <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                                        <path d="M10 11v6M14 11v6" />
                                    </svg>
                                </button>
                            )}
                            <button
                                onClick={() => setIsOpen(false)}
                                className="text-indigo-300 hover:text-white transition-colors p-1 rounded-lg hover:bg-white/10"
                            >
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                    <line x1="18" y1="6" x2="6" y2="18" />
                                    <line x1="6" y1="6" x2="18" y2="18" />
                                </svg>
                            </button>
                        </div>
                    </div>

                    {/* Messages Area */}
                    <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4"
                        style={{
                            scrollbarWidth: 'thin',
                            scrollbarColor: 'rgba(99,102,241,0.4) transparent',
                        }}
                    >
                        {messages.length === 0 ? (
                            <div className="flex flex-col items-center justify-center h-full space-y-4">
                                <div className="w-14 h-14 rounded-full flex items-center justify-center"
                                    style={{ background: 'rgba(99,102,241,0.2)', border: '1px solid rgba(99,102,241,0.4)' }}
                                >
                                    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#a5b4fc" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                                        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                                    </svg>
                                </div>
                                <div className="text-center">
                                    <p className="text-white font-semibold text-base">How can I help you?</p>
                                    <p className="text-indigo-300 text-xs mt-1">Ask me anything about banking or finance</p>
                                </div>
                                <div className="w-full space-y-2">
                                    {quickQuestions.map((q, i) => (
                                        <button
                                            key={i}
                                            onClick={() => { setInput(q); textareaRef.current?.focus(); }}
                                            className="w-full text-left px-3 py-2 rounded-xl text-xs text-indigo-200 transition-all hover:text-white"
                                            style={{ background: 'rgba(99,102,241,0.15)', border: '1px solid rgba(99,102,241,0.25)' }}
                                        >
                                            {q}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        ) : (
                            <>
                                {messages.map((msg) => (
                                    <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                                        {msg.role === 'assistant' && (
                                            <div className="w-7 h-7 rounded-full flex items-center justify-center mr-2 shrink-0 mt-1"
                                                style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)' }}
                                            >
                                                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                                    <path d="M12 2a10 10 0 0 1 10 10 10 10 0 0 1-10 10 10 10 0 0 1-10-10 10 10 0 0 1 10-10z" />
                                                </svg>
                                            </div>
                                        )}
                                        <div
                                            className="max-w-[80%] px-3 py-2 rounded-2xl text-sm leading-relaxed"
                                            style={msg.role === 'user' ? {
                                                background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
                                                color: 'white',
                                                borderBottomRightRadius: '4px',
                                            } : {
                                                background: 'rgba(255,255,255,0.1)',
                                                color: '#e0e7ff',
                                                borderBottomLeftRadius: '4px',
                                                border: '1px solid rgba(255,255,255,0.08)',
                                            }}
                                        >
                                            {msg.content}
                                        </div>
                                    </div>
                                ))}
                                {isLoading && (
                                    <div className="flex justify-start">
                                        <div className="w-7 h-7 rounded-full flex items-center justify-center mr-2 shrink-0"
                                            style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)' }}
                                        >
                                            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                                <path d="M12 2a10 10 0 0 1 10 10 10 10 0 0 1-10 10 10 10 0 0 1-10-10 10 10 0 0 1 10-10z" />
                                            </svg>
                                        </div>
                                        <div className="px-4 py-3 rounded-2xl rounded-bl-sm flex items-center space-x-1"
                                            style={{ background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.08)' }}
                                        >
                                            <div className="w-2 h-2 rounded-full animate-bounce" style={{ background: '#a5b4fc', animationDelay: '0s' }} />
                                            <div className="w-2 h-2 rounded-full animate-bounce" style={{ background: '#a5b4fc', animationDelay: '0.15s' }} />
                                            <div className="w-2 h-2 rounded-full animate-bounce" style={{ background: '#a5b4fc', animationDelay: '0.3s' }} />
                                        </div>
                                    </div>
                                )}
                                {error && (
                                    <div className="px-3 py-2 rounded-xl text-xs text-red-300"
                                        style={{ background: 'rgba(239,68,68,0.15)', border: '1px solid rgba(239,68,68,0.3)' }}
                                    >
                                        ⚠️ {error}
                                    </div>
                                )}
                                <div ref={messagesEndRef} />
                            </>
                        )}
                    </div>

                    {/* Input Area */}
                    <div className="px-3 pb-3" style={{ background: 'rgba(0,0,0,0.2)' }}>
                        <div className="flex items-end space-x-2 rounded-xl p-2"
                            style={{ background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(99,102,241,0.3)' }}
                        >
                            <textarea
                                ref={textareaRef}
                                rows={1}
                                value={input}
                                onChange={(e) => setInput(e.target.value)}
                                onKeyDown={handleKeyDown}
                                placeholder="Ask KodBank AI..."
                                disabled={isLoading}
                                className="flex-1 bg-transparent border-none outline-none resize-none text-sm text-white placeholder-indigo-400 py-1 px-1"
                                style={{ maxHeight: '120px', scrollbarWidth: 'none' }}
                            />
                            <button
                                onClick={handleSend}
                                disabled={!input.trim() || isLoading}
                                className="w-8 h-8 rounded-lg flex items-center justify-center transition-all duration-200 shrink-0"
                                style={input.trim() && !isLoading ? {
                                    background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
                                    boxShadow: '0 4px 12px rgba(99,102,241,0.4)',
                                } : {
                                    background: 'rgba(99,102,241,0.2)',
                                    cursor: 'not-allowed',
                                }}
                            >
                                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                    <line x1="22" y1="2" x2="11" y2="13" />
                                    <polygon points="22 2 15 22 11 13 2 9 22 2" />
                                </svg>
                            </button>
                        </div>
                        <p className="text-center text-indigo-500 text-[10px] mt-1.5">Powered by Mistral · DeepSeek AI</p>
                    </div>
                </div>
            )}
        </>
    );
};

export default AIAssistant;
