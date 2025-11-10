// frontend/src/ChatModal.tsx

import React, { useState, useEffect, useRef } from 'react';
import type { Node, Edge } from 'reactflow';

interface Message {
  sender: 'user' | 'ai';
  text: string;
}

interface ChatModalProps {
  isOpen: boolean;
  onClose: () => void;
  nodes: Node[];
  edges: Edge[];
  onSend: (query: string, nodes: Node[], edges: Edge[]) => Promise<string>;
}

export default ({ isOpen, onClose, nodes, edges, onSend }: ChatModalProps) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [query, setQuery] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const chatBodyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (chatBodyRef.current) {
      chatBodyRef.current.scrollTop = chatBodyRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSend = async () => {
    if (!query.trim()) return;

    const userMessage = query;
    setMessages((prev) => [...prev, { sender: 'user', text: userMessage }]);
    setQuery('');
    setIsLoading(true);

    try {
      const aiResponse = await onSend(userMessage, nodes, edges);
      setMessages((prev) => [...prev, { sender: 'ai', text: aiResponse }]);
    } catch (error) {
      setMessages((prev) => [...prev, { sender: 'ai', text: `Error: ${error}` }]);
    }
    setIsLoading(false);
  };
  
  const handleClear = () => {
    setMessages([]);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50" onClick={onClose}>
      <div 
        className="bg-white rounded-2xl shadow-xl w-full max-w-2xl h-[75vh] flex flex-col p-6" 
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-between items-center pb-4 border-b border-gray-200">
          <h3 className="text-xl font-semibold">Chat with Stack</h3>
          <div>
            <button 
              onClick={handleClear} 
              className="text-sm text-blue-600 hover:text-blue-800 mr-4 disabled:text-gray-400"
              disabled={messages.length === 0}
            >
              Clear Chat
            </button>
            <button onClick={onClose} className="text-2xl text-gray-500 hover:text-gray-800">&times;</button>
          </div>
        </div>

        <div ref={chatBodyRef} className="flex-grow my-4 overflow-y-auto space-y-4 p-4 bg-gray-50 rounded-lg border">
          {messages.length === 0 ? (
            <p className="text-gray-500">No messages yet. Ask a question to start.</p>
          ) : (
            messages.map((msg, index) => (
              <div key={index} className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div 
                  className={`p-3 rounded-lg max-w-[80%] ${
                    msg.sender === 'user' 
                    ? 'bg-blue-600 text-white' 
                    : 'bg-gray-200 text-gray-900'
                  }`}
                  style={{ whiteSpace: 'pre-wrap' }} 
                >
                  {msg.text}
                </div>
              </div>
            ))
          )}
        </div>

        <div className="flex space-x-2">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && !isLoading && handleSend()}
            placeholder="Type your question..."
            disabled={isLoading}
            className="flex-grow border border-gray-300 rounded-lg p-3 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <button 
            onClick={handleSend} 
            disabled={isLoading}
            className="px-6 py-3 bg-blue-600 text-white rounded-lg font-semibold shadow-sm hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed"
          >
            {isLoading ? '...' : 'Send'}
          </button>
        </div>
      </div>
    </div>
  );
};