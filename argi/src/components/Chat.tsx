import React, { useState, useRef, useEffect } from 'react';
import {
  Send, X, Settings, Sparkles, Search, Lightbulb,
  Loader2, Download, Trash2, MessageSquare
} from 'lucide-react';
import DOMPurify from 'dompurify';
import { agriAI, ChatMessage, SUGGESTED_QUESTIONS, QUICK_ACTIONS, MODEL_INFO, AIModel } from '../lib/ai';

// Sanitize content to prevent XSS attacks
const sanitizeContent = (content: string): string => {
  return DOMPurify.sanitize(content, {
    ALLOWED_TAGS: ['p', 'br', 'strong', 'em', 'u', 'b', 'i', 'code', 'pre', 'span', 'div'],
    ALLOWED_ATTR: ['class'],
    ALLOW_DATA_ATTR: false,
  });
};

interface ChatProps {
  context?: {
    weather?: any;
    soil?: any;
    ndvi?: any;
    prices?: any;
    location?: { lat: number; lon: number; name: string };
  };
}

export default function Chat({ context }: ChatProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [apiKey, setApiKey] = useState('');
  const [showSettings, setShowSettings] = useState(false);
  const [mode, setMode] = useState<'chat' | 'search'>('chat');
  const [selectedModel, setSelectedModel] = useState<AIModel>('flash');
  const [isMinimized, setIsMinimized] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const savedKey = localStorage.getItem('agri_gemini_key');
    if (savedKey && savedKey !== 'MY_GEMINI_API_KEY') {
      setApiKey(savedKey);
    }
    const savedModel = localStorage.getItem('agri_gemini_model') as AIModel | null;
    if (savedModel && MODEL_INFO[savedModel]) {
      setSelectedModel(savedModel);
    } else {
      setSelectedModel('flash');
    }
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSend = async () => {
    if (!input.trim()) return;

    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      content: input,
      timestamp: Date.now()
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      let response: string;

      if (mode === 'search') {
        const result = await agriAI.search(input, context);
        response = result.answer;
      } else {
        response = await agriAI.chat(input, context);
      }

      const aiMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: response,
        timestamp: Date.now()
      };

      setMessages(prev => [...prev, aiMessage]);
    } catch (error: any) {
      const errorMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: `Maaf, terjadi kesalahan: ${error.message}`,
        timestamp: Date.now()
      };
      setMessages(prev => [...prev, errorMsg]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleQuickAction = async (actionId: string) => {
    if (!context) return;

    if (actionId === 'vision') {
      // This won't be used anymore since vision is separate
      return;
    }

    setInput('Menganalisis...');
    setIsLoading(true);

    let response = '';

    try {
      switch (actionId) {
        case 'advice':
          response = await agriAI.getAdvice({
            weather: context.weather,
            soil: context.soil,
            ndvi: context.ndvi,
            location: context.location || { name: 'Lokasi Anda' }
          });
          break;
        case 'diagnose':
          response = 'Silakan jelaskan masalah tanaman Anda. Contoh: "Tanaman padi saya daunnya menguning dan layu"\n\n💡 Tips: Upload foto tanaman di panel AI Vision untuk diagnosa visual!';
          break;
        case 'schedule':
          response = await agriAI.getPlantingSchedule(
            context.location?.name || 'padi',
            context.location?.name || 'Indonesia'
          );
          break;
        case 'prices':
          response = await agriAI.chat(
            'Analisis tren harga komoditas pertanian Indonesia saat ini dan prediksi ke depan.',
            context
          );
          break;
        default:
          response = 'Fitur dalam pengembangan';
      }

      const aiMessage: ChatMessage = {
        id: Date.now().toString(),
        role: 'assistant',
        content: response,
        timestamp: Date.now()
      };

      setMessages(prev => [...prev, aiMessage]);
    } catch (error: any) {
      setMessages(prev => [...prev, {
        id: Date.now().toString(),
        role: 'assistant',
        content: `Maaf, terjadi kesalahan.`,
        timestamp: Date.now()
      }]);
    } finally {
      setInput('');
      setIsLoading(false);
    }
  };

  const handleSuggestedQuestion = (question: string) => {
    setInput(question);
  };

  const handleSaveApiKey = () => {
    if (apiKey.trim()) {
      agriAI.setApiKey(apiKey.trim());
      agriAI.setModel(selectedModel);
      localStorage.setItem('agri_gemini_model', selectedModel);
      setShowSettings(false);
      setMessages([{
        id: Date.now().toString(),
        role: 'system',
        content: '✅ API Key berhasil disimpan! Silakan mulai chat.',
        timestamp: Date.now()
      }]);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const exportChat = () => {
    const chatText = messages
      .map(m => `[${m.role.toUpperCase()}] ${new Date(m.timestamp).toLocaleString('id-ID')}\n${m.content}`)
      .join('\n\n---\n\n');

    const blob = new Blob([chatText], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `agri-chat-${Date.now()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const clearChat = () => {
    if (confirm('Hapus semua pesan chat?')) {
      setMessages([]);
    }
  };

  if (!isOpen) {
    return (
      <button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-6 right-6 bg-[var(--color-terminal-green)] text-black p-4 rounded-full shadow-lg hover:scale-110 transition-transform z-50 flex items-center gap-2"
        title="AI Chatbot - Tanya Pertanian"
      >
        <MessageSquare className="w-6 h-6" />
        <span className="font-bold hidden sm:inline">Chat</span>
      </button>
    );
  }

  return (
    <div className={`fixed right-6 bottom-6 w-96 bg-black border-2 border-[var(--color-terminal-green)] rounded-lg shadow-2xl z-50 flex flex-col ${isMinimized ? 'h-14' : 'h-[600px]'}`}>
      {/* Header */}
      <div className="bg-[var(--color-terminal-green)] text-black p-3 flex justify-between items-center cursor-pointer" onClick={() => setIsMinimized(!isMinimized)}>
        <div className="flex items-center gap-2">
          <MessageSquare className="w-5 h-5" />
          <span className="font-bold">AGRI CHAT</span>
          <span className="text-xs bg-black text-green-400 px-2 py-0.5 rounded">
            {mode === 'search' ? '🔍 CARI' : '💬 CHAT'}
          </span>
        </div>
        <div className="flex items-center gap-2">
          {/* Mode Toggle */}
          <div className="flex bg-black/20 rounded p-0.5">
            <button
              onClick={(e) => { e.stopPropagation(); setMode('chat'); }}
              className={`p-1 rounded ${mode === 'chat' ? 'bg-black text-green-400' : 'hover:bg-black/30'}`}
              title="Chat Mode"
            >
              <Lightbulb className="w-3 h-3" />
            </button>
            <button
              onClick={(e) => { e.stopPropagation(); setMode('search'); }}
              className={`p-1 rounded ${mode === 'search' ? 'bg-black text-green-400' : 'hover:bg-black/30'}`}
              title="Search Mode"
            >
              <Search className="w-3 h-3" />
            </button>
          </div>

          <button
            onClick={(e) => { e.stopPropagation(); exportChat(); }}
            className="p-1 hover:bg-black/20 rounded"
            title="Export Chat"
          >
            <Download className="w-4 h-4" />
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); clearChat(); }}
            className="p-1 hover:bg-black/20 rounded"
            title="Clear Chat"
          >
            <Trash2 className="w-4 h-4" />
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); setShowSettings(!showSettings); }}
            className="p-1 hover:bg-black/20 rounded"
            title="Settings"
          >
            <Settings className="w-4 h-4" />
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); setIsOpen(false); }}
            className="p-1 hover:bg-black/20 rounded"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {!isMinimized && (
        <>
          {/* Settings Panel */}
          {showSettings && (
            <div className="p-4 border-b border-[var(--color-terminal-border)] bg-[var(--color-terminal-panel)]">
              <div className="mb-2 text-sm text-[var(--color-terminal-green)] font-bold">
                ⚙️ PENGATURAN
              </div>

              <label className="text-[10px] text-[var(--color-terminal-dim)] block mb-1">GEMINI API KEY</label>
              <input
                type="password"
                placeholder="Masukkan Gemini API Key..."
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                className="w-full bg-black border border-[var(--color-terminal-border)] text-[var(--color-terminal-green)] p-2 text-sm mb-3 focus:outline-none focus:border-[var(--color-terminal-green)]"
              />

              <label className="text-[10px] text-[var(--color-terminal-dim)] block mb-1">MODEL AI</label>
              <div className="grid grid-cols-3 gap-1 mb-3 text-[9px]">
                {Object.entries(MODEL_INFO).map(([key, info]) => (
                  <button
                    key={key}
                    onClick={() => setSelectedModel(key as AIModel)}
                    className={`p-2 rounded border text-center ${
                      selectedModel === key
                        ? 'bg-[var(--color-terminal-green)] text-black border-[var(--color-terminal-green)]'
                        : 'border-[var(--color-terminal-border)] text-[var(--color-terminal-dim)] hover:text-[var(--color-terminal-green)]'
                    }`}
                  >
                    {info.name}
                    <div className="text-[8px] opacity-70">{info.limit}</div>
                  </button>
                ))}
              </div>

              <div className="flex gap-2">
                <button
                  onClick={handleSaveApiKey}
                  className="flex-1 bg-[var(--color-terminal-green)] text-black py-1 px-3 text-sm font-bold hover:bg-green-400"
                >
                  SIMPAN
                </button>
                <a
                  href="https://makersuite.google.com/app/apikey"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 border border-[var(--color-terminal-green)] text-[var(--color-terminal-green)] py-1 px-3 text-sm text-center hover:bg-[var(--color-terminal-green)] hover:text-black"
                >
                  DAPATKAN KEY
                </a>
              </div>
            </div>
          )}

          {/* Quick Actions */}
          <div className="p-2 border-b border-[var(--color-terminal-border)] flex gap-1 flex-wrap bg-[var(--color-terminal-panel)]">
            {QUICK_ACTIONS.filter(a => a.id !== 'vision').map(action => (
              <button
                key={action.id}
                onClick={() => handleQuickAction(action.id)}
                disabled={isLoading}
                className="text-[10px] bg-[var(--color-terminal-border)] hover:bg-[var(--color-terminal-green)] hover:text-black text-[var(--color-terminal-green)] px-2 py-1 rounded transition-colors disabled:opacity-50"
              >
                {action.icon} {action.label}
              </button>
            ))}
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-[var(--color-terminal-panel)]">
            {messages.length === 0 && (
              <div className="text-center py-8">
                <MessageSquare className="w-12 h-12 mx-auto mb-4 text-[var(--color-terminal-green)] opacity-50" />
                <p className="text-[var(--color-terminal-dim)] text-sm mb-4">
                  Halo! Saya Agri AI. Ada yang bisa saya bantu?
                </p>
                <div className="space-y-2">
                  {SUGGESTED_QUESTIONS.general.slice(0, 3).map((q, i) => (
                    <button
                      key={i}
                      onClick={() => handleSuggestedQuestion(q)}
                      className="block w-full text-left text-xs bg-black border border-[var(--color-terminal-border)] hover:border-[var(--color-terminal-green)] text-[var(--color-terminal-dim)] hover:text-[var(--color-terminal-green)] p-2 rounded transition-colors"
                    >
                      {q}
                    </button>
                  ))}
                </div>
                <p className="text-[9px] text-[var(--color-terminal-dim)] mt-4">
                  💡 Gunakan panel AI Vision untuk analisis gambar!
                </p>
              </div>
            )}

            {messages.map(msg => (
              <div
                key={msg.id}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div className={`max-w-[85%] p-3 rounded-lg ${
                  msg.role === 'user'
                    ? 'bg-[var(--color-terminal-green)] text-black'
                    : msg.role === 'system'
                    ? 'bg-[var(--color-terminal-amber)] text-black'
                    : 'bg-[var(--color-terminal-border)] text-[var(--color-terminal-green)]'
                }`}>
                  <p
                    className="text-sm whitespace-pre-wrap"
                    dangerouslySetInnerHTML={{ __html: sanitizeContent(msg.content) }}
                  />
                  <p className="text-[10px] opacity-60 mt-1">
                    {new Date(msg.timestamp).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}
                  </p>
                </div>
              </div>
            ))}

            {isLoading && (
              <div className="flex justify-start">
                <div className="bg-[var(--color-terminal-border)] text-[var(--color-terminal-green)] p-3 rounded-lg">
                  <div className="flex items-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span className="text-sm">Berpikir...</span>
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <div className="p-3 border-t border-[var(--color-terminal-border)] bg-[var(--color-terminal-panel)]">
            <div className="flex gap-2">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder={mode === 'search' ? '🔍 Cari informasi...' : '💬 Tanya sesuatu...'}
                disabled={isLoading}
                className="flex-1 bg-black border border-[var(--color-terminal-border)] text-[var(--color-terminal-green)] p-2 text-sm focus:outline-none focus:border-[var(--color-terminal-green)] disabled:opacity-50"
              />
              <button
                onClick={handleSend}
                disabled={isLoading || !input.trim()}
                className="bg-[var(--color-terminal-green)] text-black p-2 rounded hover:bg-green-400 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
            <p className="text-[9px] text-[var(--color-terminal-dim)] mt-1 text-center">
              {mode === 'search' ? '🔍 Mode: Cari informasi dengan AI + Web' : '💬 Mode: Chat tentang pertanian'}
            </p>
          </div>
        </>
      )}
    </div>
  );
}
