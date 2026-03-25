import React, { useState, useRef, useEffect } from 'react';
import { MessageCircle, X, Send, Bot, User, Loader2, Sparkles, ChevronRight } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { GoogleGenAI } from "@google/genai";
import { MarkdownRenderer } from './MarkdownRenderer';

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

export const VirtualAssistant: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    { role: 'assistant', content: 'Xin chào! Tôi là trợ lý ảo của bạn. Tôi có thể giúp gì cho bạn trong việc tạo ngân hàng câu hỏi hôm nay?' }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
    }
  }, [messages, isOpen]);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage = input.trim();
    setInput('');
    setMessages(prev => [...prev, { role: 'user', content: userMessage }]);
    setIsLoading(true);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: [
          {
            role: 'user',
            parts: [{ text: `Bạn là một trợ lý ảo thông minh hỗ trợ giáo viên trong ứng dụng "Hệ thống gọi tên & Câu hỏi AI". 
            Nhiệm vụ của bạn là:
            1. Hướng dẫn cách sử dụng ứng dụng (tải tệp, nhập văn bản, chọn mức độ, tạo câu hỏi).
            2. Gợi ý cách đặt câu hỏi hay, hiệu quả cho học sinh.
            3. Giải đáp các thắc mắc về kiến thức chuyên môn nếu giáo viên cần hỗ trợ khi soạn bài.
            4. Luôn giữ thái độ lịch sự, chuyên nghiệp và truyền cảm hứng.
            
            Câu hỏi của giáo viên: ${userMessage}` }]
          }
        ],
        config: {
          systemInstruction: "Bạn là trợ lý ảo hỗ trợ giáo viên soạn bài và sử dụng ứng dụng gọi tên học sinh thông minh.",
        }
      });

      const assistantMessage = response.text || "Xin lỗi, tôi gặp chút trục trặc khi xử lý câu hỏi của bạn. Bạn có thể thử lại được không?";
      setMessages(prev => [...prev, { role: 'assistant', content: assistantMessage }]);
    } catch (error) {
      console.error('Assistant Error:', error);
      setMessages(prev => [...prev, { role: 'assistant', content: "Rất tiếc, tôi không thể kết nối với máy chủ lúc này. Vui lòng kiểm tra lại kết nối mạng." }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      {/* Toggle Button */}
      <AnimatePresence>
        {!isOpen && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            className="fixed bottom-6 right-6 z-[200]"
          >
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => setIsOpen(true)}
              className="w-14 h-14 rounded-2xl flex items-center justify-center shadow-2xl transition-all relative group bg-gradient-to-br from-indigo-600 via-purple-600 to-pink-600 text-white"
            >
              <MessageCircle size={28} />
              
              <div className="absolute -top-1 -right-1 w-4 h-4 bg-pink-500 border-2 border-white rounded-full" />
              
              <div className="absolute right-full mr-4 px-3 py-1.5 bg-slate-900 text-white text-[10px] font-black uppercase tracking-widest rounded-lg opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none shadow-xl">
                Trợ lý ảo hỗ trợ
              </div>
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Sidebar Assistant */}
      <AnimatePresence>
        {isOpen && (
          <motion.aside
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="fixed bottom-24 right-6 w-[calc(100%-3rem)] md:w-[340px] h-[600px] max-h-[75vh] bg-white shadow-[-20px_20px_60px_rgba(0,0,0,0.15)] z-[190] border border-indigo-50 flex flex-col rounded-[2rem] overflow-hidden"
          >
            {/* Header */}
            <div className="p-6 bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 text-white flex justify-between items-center shrink-0">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-white/20 backdrop-blur-md rounded-2xl flex items-center justify-center border border-white/30 shadow-inner">
                  <Bot size={28} strokeWidth={2.5} />
                </div>
                <div>
                  <h3 className="font-black text-xl tracking-tight leading-none">Trợ lý ảo AI</h3>
                  <div className="flex items-center gap-2 mt-1.5">
                    <div className="w-2 h-2 bg-emerald-400 rounded-full shadow-[0_0_8px_rgba(52,211,153,0.6)]" />
                    <span className="text-[10px] font-black uppercase tracking-[0.15em] opacity-90">Đang trực tuyến</span>
                  </div>
                </div>
              </div>
              <button 
                onClick={() => setIsOpen(false)}
                className="w-10 h-10 rounded-full bg-black/10 hover:bg-black/20 flex items-center justify-center transition-all border border-white/10"
              >
                <X size={20} strokeWidth={3} />
              </button>
            </div>

            {/* Messages Area */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar bg-[#F8FAFC]">
              {messages.map((msg, idx) => (
                <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`flex gap-3 max-w-[92%] ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 shadow-md border ${
                      msg.role === 'user' ? 'bg-indigo-600 text-white border-indigo-500' : 'bg-white border-slate-100 text-purple-600'
                    }`}>
                      {msg.role === 'user' ? <User size={18} /> : <Bot size={18} />}
                    </div>
                    <div className={`p-5 rounded-[1.5rem] text-sm font-black leading-relaxed shadow-sm border ${
                      msg.role === 'user' 
                        ? 'bg-white border-2 border-indigo-600 text-indigo-900 rounded-tr-none' 
                        : 'bg-white border-slate-100 text-slate-700 rounded-tl-none'
                    }`}>
                      <MarkdownRenderer content={msg.content} />
                    </div>
                  </div>
                </div>
              ))}
              {isLoading && (
                <div className="flex justify-start">
                  <div className="flex gap-3 items-center bg-white p-4 rounded-2xl border border-slate-100 shadow-sm">
                    <Loader2 size={20} className="text-indigo-600 animate-spin" />
                    <span className="text-[10px] font-black text-indigo-400 uppercase tracking-widest">Đang suy nghĩ...</span>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Input Area */}
            <div className="p-6 bg-white border-t border-slate-50">
              <div className="relative flex items-center">
                <textarea
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleSend();
                    }
                  }}
                  placeholder="Nhập câu hỏi của bạn..."
                  rows={1}
                  className="w-full pl-6 pr-16 py-4 bg-[#F8FAFC] border border-slate-200 rounded-2xl outline-none focus:ring-4 focus:ring-indigo-500/5 focus:border-indigo-500 transition-all text-sm font-black text-slate-700 placeholder:text-slate-300 resize-none max-h-32 custom-scrollbar"
                />
                <button
                  onClick={handleSend}
                  disabled={!input.trim() || isLoading}
                  className="absolute right-2 w-11 h-11 bg-[#A5B4FC] text-white rounded-xl flex items-center justify-center hover:bg-indigo-500 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-indigo-100"
                >
                  <Send size={22} fill="currentColor" />
                </button>
              </div>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>
    </>
  );
};
