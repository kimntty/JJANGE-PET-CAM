import React, { useState, useRef, useEffect } from "react";
import { Send, User } from "lucide-react";
import { ChatMessage } from "../types";

interface ChatProps {
  messages: ChatMessage[];
  onSendMessage: (message: string) => void;
  currentUserId: string;
}

export const Chat: React.FC<ChatProps> = ({ messages, onSendMessage, currentUserId }) => {
  const [input, setInput] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (input.trim()) {
      onSendMessage(input);
      setInput("");
    }
  };

  return (
    <div className="flex flex-col h-full bg-white border-l border-neutral-200 shadow-lg">
      <div className="p-4 border-b border-neutral-200 bg-neutral-50">
        <h3 className="font-bold text-neutral-800 flex items-center gap-2">
          <User size={18} className="text-orange-500" /> 실시간 채팅
        </h3>
      </div>

      <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4 bg-neutral-50/30">
        {messages.map((msg, idx) => {
          const isMe = msg.senderId === currentUserId;
          return (
            <div key={idx} className={`flex flex-col ${isMe ? "items-end" : "items-start"}`}>
              <span className="text-[10px] text-neutral-400 mb-1 px-1">{msg.senderName}</span>
              <div
                className={`max-w-[80%] p-3 rounded-2xl text-sm shadow-sm ${
                  isMe ? "bg-orange-500 text-white rounded-tr-none" : "bg-white text-neutral-800 border border-neutral-200 rounded-tl-none"
                }`}
              >
                {msg.message}
              </div>
            </div>
          );
        })}
      </div>

      <form onSubmit={handleSubmit} className="p-4 border-t border-neutral-200 bg-white">
        <div className="relative">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="메시지를 입력하세요..."
            className="w-full p-3 pr-12 bg-neutral-100 rounded-xl border border-neutral-200 focus:outline-none focus:ring-2 focus:ring-orange-500 transition-all text-sm"
          />
          <button
            type="submit"
            className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-orange-600 hover:text-orange-700 transition-colors"
          >
            <Send size={20} />
          </button>
        </div>
      </form>
    </div>
  );
};
