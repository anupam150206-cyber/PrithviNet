import React, { useState, useRef, useEffect } from 'react';
import { Send, Trash2, Zap } from 'lucide-react';

const API_BASE = import.meta.env.VITE_API_BASE || '';

export default function CopilotChat({ healthStory, industries, stations, lastSync }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [pollutantType, setPollutantType] = useState('air');
  const [expanded, setExpanded] = useState(false);
  const messagesEnd = useRef(null);

  const scrollToBottom = () => {
    messagesEnd.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const suggestedQueries = [
    'Reduce AQI by 50 points in Raipur',
    'What if we shut top polluter for a week?',
    'Improve water quality in Dantewada',
    'Analyze noise levels in Raipur district',
    'Impact assessment of emission controls',
    'Scenario: Green vehicle mandate',
  ];

  const handleSendMessage = async (query = input) => {
    if (!query.trim()) return;

    const userMessage = {
      id: Date.now(),
      role: 'user',
      content: query,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setLoading(true);

    try {
      const response = await fetch(`${API_BASE}/api/copilot`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query,
          current_aqi: healthStory?.current_aqi || 120,
          pollution_type: pollutantType,
          industries: industries || [],
          stations: stations || [],
        }),
      });

      if (!response.ok) throw new Error('API error');
      const data = await response.json();

      const copilotMessage = {
        id: Date.now() + 1,
        role: 'copilot',
        content: data.interpretation || 'Unable to process request',
        data: {
          projected_aqi: data.projected_aqi,
          delta_aqi: data.delta_aqi,
          confidence: data.confidence_pct,
          trajectory: data.trajectory || [],
        },
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setMessages((prev) => [...prev, copilotMessage]);
    } catch (error) {
      const errorMessage = {
        id: Date.now() + 1,
        role: 'copilot',
        content: 'Connection error. Please try again.',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setLoading(false);
    }
  };

  const clearHistory = () => {
    setMessages([]);
    setInput('');
  };

  return (
    <div className="h-screen flex flex-col" style={{ background: '#F4F7FB' }}>
      {/* Header */}
      <div style={{ background: '#fff', borderBottom: '1px solid #D3DEEF', padding: '16px 24px' }}>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold" style={{ color: '#0D3B7A' }}>Drishti EDSS Copilot</h1>
            <p className="text-sm mt-1" style={{ color: '#5f7492' }}>AI-Powered Pollution Scenario Simulator</p>
          </div>
          <button
            onClick={clearHistory}
            className="p-2 rounded-lg transition"
            style={{ border: '1px solid #D3DEEF', color: '#5f7492', background: '#F4F7FB' }}
            title="Clear conversation"
          >
            <Trash2 size={20} />
          </button>
        </div>

        {/* Pollutant Type Selector */}
        <div className="flex gap-2 flex-wrap">
          {[
            { value: 'air',   label: '🌫️ Air Quality',     activeColor: '#185FA5', activeBg: '#EBF1FB' },
            { value: 'water', label: '💧 Water Quality',  activeColor: '#1D9E75', activeBg: '#E8F7F2' },
            { value: 'noise', label: '🔊 Noise Pollution', activeColor: '#D4A017', activeBg: '#FBF6E8' },
            { value: 'all',   label: '📊 Multi-Pollutant', activeColor: '#7030A0', activeBg: '#F3EAF9' },
          ].map((type) => (
            <button
              key={type.value}
              onClick={() => setPollutantType(type.value)}
              className="px-4 py-2 rounded-lg text-sm font-medium transition"
              style={pollutantType === type.value ? {
                background: type.activeBg,
                border: `1.5px solid ${type.activeColor}`,
                color: type.activeColor,
              } : {
                background: '#F4F7FB',
                border: '1px solid #D3DEEF',
                color: '#5f7492',
              }}
            >
              {type.label}
            </button>
          ))}
        </div>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto scroll-slim p-4 md:p-6 space-y-4">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center space-y-6">
            <div className="text-6xl">🤖</div>
            <div>
              <h2 className="text-xl font-semibold mb-2" style={{ color: '#0D3B7A' }}>Start a Conversation</h2>
              <p className="mb-6 max-w-md" style={{ color: '#5f7492' }}>
                Ask about pollution scenarios, impacts, and what-if analysis. I'll provide real-time projections with confidence metrics.
              </p>
            </div>

            {/* Suggested Queries */}
            <div className="grid md:grid-cols-2 gap-3 w-full max-w-2xl">
              {suggestedQueries.map((query, idx) => (
                <button
                  key={idx}
                  onClick={() => handleSendMessage(query)}
                  className="p-3 rounded-lg text-left text-sm transition"
                  style={{ background: '#fff', border: '1px solid #D3DEEF', color: '#5f7492' }}
                  onMouseEnter={e => { e.currentTarget.style.borderColor = '#185FA5'; e.currentTarget.style.color = '#0D3B7A'; }}
                  onMouseLeave={e => { e.currentTarget.style.borderColor = '#D3DEEF'; e.currentTarget.style.color = '#5f7492'; }}
                >
                  <div className="flex items-start gap-2">
                    <Zap size={16} style={{ color: '#185FA5', flexShrink: 0, marginTop: 2 }} />
                    <span>{query}</span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {messages.map((message) => (
              <div key={message.id} className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                {message.role === 'copilot' && (
                  <div className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 mr-3" style={{ background: '#0D3B7A' }}>
                    <span className="text-xs font-bold" style={{ color: '#fff' }}>AI</span>
                  </div>
                )}

                <div
                  className="max-w-2xl p-4 rounded-2xl"
                  style={message.role === 'user' ? {
                    background: '#EBF1FB',
                    border: '1px solid #185FA540',
                  } : {
                    background: '#fff',
                    border: '1px solid #D3DEEF',
                  }}
                >
                  <p className="text-sm md:text-base leading-relaxed" style={{ color: '#12243F' }}>{message.content}</p>

                  {/* Data Cards for Copilot Responses */}
                  {message.role === 'copilot' && message.data && (
                    <div className="mt-4 grid grid-cols-2 md:grid-cols-3 gap-3">
                      <div className="p-3 rounded-lg" style={{ background: '#F4F7FB', border: '1px solid #D3DEEF' }}>
                        <div className="text-xs" style={{ color: '#5f7492' }}>Projected Level</div>
                        <div className="text-lg font-bold mt-1" style={{ color: '#0D3B7A' }}>{message.data.projected_aqi}</div>
                      </div>
                      <div className="p-3 rounded-lg" style={{ background: '#E8F7F2', border: '1px solid #1D9E7540' }}>
                        <div className="text-xs" style={{ color: '#5f7492' }}>Improvement</div>
                        <div className="text-lg font-bold mt-1" style={{ color: '#1D9E75' }}>-{message.data.delta_aqi}</div>
                      </div>
                      <div className="p-3 rounded-lg" style={{ background: '#FBF6E8', border: '1px solid #D4A01740' }}>
                        <div className="text-xs" style={{ color: '#5f7492' }}>Confidence</div>
                        <div className="text-lg font-bold mt-1" style={{ color: '#996200' }}>{message.data.confidence}%</div>
                      </div>
                    </div>
                  )}

                  <div className="text-xs mt-2" style={{ color: '#5f7492' }}>
                    {message.timestamp}
                  </div>
                </div>

                {message.role === 'user' && (
                  <div className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ml-3" style={{ background: '#D3DEEF' }}>
                    <span className="text-sm font-bold">👤</span>
                  </div>
                )}
              </div>
            ))}

            {loading && (
              <div className="flex justify-start">
                <div className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 mr-3 animate-pulse" style={{ background: '#0D3B7A' }}>
                  <span className="text-xs font-bold" style={{ color: '#fff' }}>AI</span>
                </div>
                <div className="p-4 rounded-2xl" style={{ background: '#fff', border: '1px solid #D3DEEF' }}>
                  <div className="flex gap-2 items-center">
                    <div className="w-2 h-2 rounded-full animate-bounce" style={{ background: '#185FA5' }} />
                    <div className="w-2 h-2 rounded-full animate-bounce delay-100" style={{ background: '#185FA5' }} />
                    <div className="w-2 h-2 rounded-full animate-bounce delay-200" style={{ background: '#185FA5' }} />
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
        <div ref={messagesEnd} />
      </div>

      {/* Input Area */}
      <div style={{ background: '#fff', borderTop: '1px solid #D3DEEF', padding: '16px 24px' }}>
        <div className="flex gap-3">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyPress={(e) => {
              if (e.key === 'Enter' && !e.shiftKey && !loading) {
                e.preventDefault();
                handleSendMessage();
              }
            }}
            placeholder="Ask me about pollution scenarios, impacts, and what-if analysis..."
            className="flex-1 rounded-2xl px-4 py-3 focus:outline-none transition"
            style={{ background: '#F4F7FB', border: '1px solid #D3DEEF', color: '#12243F' }}
            disabled={loading}
          />
          <button
            onClick={() => handleSendMessage()}
            disabled={!input.trim() || loading}
            className="px-6 py-3 rounded-2xl font-semibold disabled:opacity-50 disabled:cursor-not-allowed transition flex items-center gap-2"
            style={{ background: '#0D3B7A', color: '#fff' }}
          >
            <Send size={18} />
            <span className="hidden md:inline">Send</span>
          </button>
        </div>

        <div className="text-xs mt-3 text-center" style={{ color: '#5f7492' }}>
          Last Sync: {lastSync} • Data from {(stations || []).length || 0} stations • {(industries || []).length || 0} industries analyzed
        </div>
      </div>
    </div>
  );
}
