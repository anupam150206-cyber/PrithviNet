import React, { useState, useRef, useEffect } from 'react';
import { Send, Trash2, Zap, Bot, AlertCircle } from 'lucide-react';
import SegmentResponseCards from './SegmentResponseCards';

const API_BASE = import.meta.env.VITE_API_BASE || '';

// Segment-specific question suggestions
const SEGMENT_QUESTIONS = {
  air: [
    'How to reduce AQI in Raipur district?',
    'What if top 5 polluters shut down?',
    'Can we reach "Good" AQI status?',
    'Impact of vehicle emission ban?',
    'Which districts need priority action?',
    'PM2.5 vs PM10 trends analysis',
  ],
  water: [
    'How to improve WQI in Mahanadi?',
    'What factors affect dissolved oxygen?',
    'Impact of industrial effluent control?',
    'Which rivers are most polluted?',
    'Heavy metal contamination sources?',
    'How to improve water clarity?',
  ],
  noise: [
    'How to reduce noise violations?',
    'Industrial noise impact on health?',
    'Best noise control measures?',
    'Which zones exceed safe limits?',
    'Night-time noise level reduction?',
    'Construction impact on noise levels?',
  ],
  multi: [
    'What is composite health risk?',
    'How do pollutants interact?',
    'Which industry affects all segments?',
    'Priority remediation actions?',
    'Health impact assessment?',
    'Compliance improvement roadmap?',
  ],
};

const SEGMENT_INFO = {
  air: {
    title: '🌫️ Air Quality Analysis',
    color: '#185FA5',
    icon: '🌫️',
    metrics: ['AQI', 'PM2.5', 'PM10', 'NO₂', 'SO₂', 'O₃'],
    description: 'Real-time air pollution monitoring and scenario analysis',
  },
  water: {
    title: '💧 Water Quality Analysis',
    color: '#0F6E56',
    icon: '💧',
    metrics: ['WQI', 'TDS', 'BOD', 'pH', 'DO', 'Heavy Metals'],
    description: 'River and groundwater quality assessment',
  },
  noise: {
    title: '🔊 Noise Pollution Analysis',
    color: '#D97706',
    icon: '🔊',
    metrics: ['dB(A)', 'Day Level', 'Night Level', 'Zone Compliance'],
    description: 'Ambient noise monitoring by zone and time',
  },
  multi: {
    title: '📊 Multi-Pollutant Analysis',
    color: '#7C3AED',
    icon: '📊',
    metrics: ['Composite Score', 'Health Impact', 'Industry Count'],
    description: 'Cross-segment environmental health assessment',
  },
};

export default function SegmentAwareCopilot({
  segment = 'air',
  metrics = {},
  stations = [],
  industries = [],
  aqi = [],
}) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEnd = useRef(null);

  const scrollToBottom = () => {
    messagesEnd.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Clear messages when segment changes
  useEffect(() => {
    setMessages([]);
    setInput('');
  }, [segment]);

  const info = SEGMENT_INFO[segment];
  const suggestedQueries = SEGMENT_QUESTIONS[segment];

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

    // Thinking message
    const thinkingId = Date.now() + 0.5;
    const thinkingMessage = {
      id: thinkingId,
      role: 'copilot',
      content: `Analyzing ${segment} quality data...`,
      isThinking: true,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    setMessages((prev) => [...prev, thinkingMessage]);

    try {
      const response = await fetch(`${API_BASE}/api/copilot`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query,
          segment,
          pollution_type: segment,
          current_aqi: metrics.aqi || metrics.wqi || metrics.db || 100,
          metrics,
          stations,
          industries,
        }),
      });

      // Simulate thinking time
      await new Promise(resolve => setTimeout(resolve, 2000 + Math.random() * 800));

      if (!response.ok) throw new Error('API error');
      const data = await response.json();

      // Remove thinking message
      setMessages((prev) => prev.filter(msg => msg.id !== thinkingId));

      // Check for location error
      if (data.is_error) {
        const errorMessage = {
          id: Date.now() + 1,
          role: 'copilot',
          content: data.message || 'Unable to process request',
          isLocationError: true,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        };
        setMessages((prev) => [...prev, errorMessage]);
        setLoading(false);
        return;
      }

      const copilotMessage = {
        id: Date.now() + 1,
        role: 'copilot',
        content: data.narrative || data.interpretation || 'Analysis complete.',
        responseData: {
          baseline: metrics.aqi || metrics.wqi || metrics.db || 100,
          scenario: data.projected_metric || data.projected_aqi || (metrics.aqi || metrics.wqi || metrics.db || 100),
          delta: data.delta_metric || 0,
          confidence: Number(data.confidence_pct ?? 85),
          narrative: data.narrative || data.interpretation || 'Analysis complete.',
          climateDescription: data.climate_description || `${segment} quality assessment based on current conditions.`,
          aqi: data.aqi || metrics.aqi,
          wqi: data.wqi || metrics.wqi,
          db: data.db || metrics.db,
        },
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setMessages((prev) => [...prev, copilotMessage]);
    } catch (error) {
      setMessages((prev) => prev.filter(msg => msg.id !== thinkingId));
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
    <div style={{ display: 'flex', flexDirection: 'column', height: '600px', background: '#fff', borderRadius: 10, border: '1px solid #e5edf8' }}>
      {/* Segment Copilot Header */}
      <div style={{ padding: '16px', borderBottom: '1px solid #e5edf8', background: `${info.color}08` }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <div>
            <h3 style={{ fontSize: 15, fontWeight: 700, color: info.color, margin: 0 }}>
              {info.title}
            </h3>
            <p style={{ fontSize: 11, color: '#5f7492', margin: '4px 0 0 0' }}>
              {info.description}
            </p>
          </div>
          <button
            onClick={clearHistory}
            style={{
              padding: '8px',
              borderRadius: '6px',
              border: '1px solid #e5edf8',
              background: '#fff',
              cursor: 'pointer',
              color: '#5f7492',
            }}
            title="Clear conversation"
          >
            <Trash2 size={16} />
          </button>
        </div>

        {/* Relevant Metrics Chips */}
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {info.metrics.slice(0, 4).map((metric, i) => (
            <span
              key={i}
              style={{
                fontSize: 10,
                padding: '4px 8px',
                borderRadius: 4,
                background: '#fff',
                color: info.color,
                border: `1px solid ${info.color}40`,
                fontWeight: 500,
              }}
            >
              {metric}
            </span>
          ))}
        </div>
      </div>

      {/* Messages Area */}
      <div style={{
        flex: 1,
        overflowY: 'auto',
        padding: '16px',
        display: 'flex',
        flexDirection: 'column',
        gap: 12,
      }}>
        {messages.length === 0 ? (
          <div style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
            gap: 16,
          }}>
            <div style={{ fontSize: 40 }}>{info.icon}</div>
            <div>
              <h4 style={{ fontSize: 13, fontWeight: 700, color: '#0D3B7A', margin: '0 0 6px 0' }}>
                Ask about {segment} quality
              </h4>
              <p style={{ fontSize: 11, color: '#5f7492', margin: 0 }}>
                Get AI-powered insights and scenario analysis
              </p>
            </div>

            {/* Suggested Questions */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
              gap: 8,
              width: '100%',
              maxWidth: '100%',
              marginTop: 8,
            }}>
              {suggestedQueries.map((q, i) => (
                <button
                  key={i}
                  onClick={() => handleSendMessage(q)}
                  style={{
                    padding: '8px 10px',
                    borderRadius: 6,
                    border: `1px solid #e5edf8`,
                    background: '#fff',
                    color: '#5f7492',
                    fontSize: 11,
                    cursor: 'pointer',
                    transition: 'all 0.2s',
                    textAlign: 'left',
                    lineHeight: 1.4,
                  }}
                  onMouseOver={(e) => {
                    e.target.style.background = `${info.color}12`;
                    e.target.style.borderColor = info.color;
                  }}
                  onMouseOut={(e) => {
                    e.target.style.background = '#fff';
                    e.target.style.borderColor = '#e5edf8';
                  }}
                >
                  <div style={{ display: 'flex', gap: 4, alignItems: 'flex-start' }}>
                    <Zap size={12} style={{ marginTop: 2, flexShrink: 0, color: info.color }} />
                    <span>{q}</span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((message) => (
            <div key={message.id} style={{
              display: 'flex',
              justifyContent: message.role === 'user' ? 'flex-end' : 'flex-start',
              gap: 8,
            }}>
              {message.role === 'copilot' && (
                <div style={{
                  width: 28,
                  height: 28,
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: message.isLocationError ? '#FFE5E5' : message.isThinking ? '#FFF8E5' : `${info.color}15`,
                  color: message.isLocationError ? '#C00000' : message.isThinking ? '#FFB800' : info.color,
                  fontSize: 14,
                  fontWeight: 700,
                  flexShrink: 0,
                }}>
                  {message.isLocationError ? '⚠️' : message.isThinking ? '⏳' : 'AI'}
                </div>
              )}

              <div style={{
                maxWidth: '100%',
                padding: message.role === 'user' ? '10px 12px' : 0,
                borderRadius: 8,
                fontSize: 12,
                lineHeight: 1.5,
                background: message.role === 'user'
                  ? '#EBF1FB'
                  : message.isLocationError
                  ? '#FFE5E5'
                  : message.isThinking
                  ? '#FFF8E5'
                  : 'transparent',
                border: message.role === 'user'
                  ? '1px solid #185FA540'
                  : message.isLocationError
                  ? '1px solid #FFB8B8'
                  : message.isThinking
                  ? '1px dashed #FFB800'
                  : 'none',
                color: message.isLocationError ? '#C00000' : '#5f7492',
              }}>
                {message.isThinking ? (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span style={{ animation: 'spin 1s linear infinite' }}>⏳</span>
                    <span>{message.content}</span>
                  </div>
                ) : message.isLocationError ? (
                  <div style={{ padding: '10px 12px' }}>
                    <div style={{ fontWeight: 700, marginBottom: 6, color: '#C00000' }}>⚠️ Not Supported</div>
                    <div>{message.content}</div>
                  </div>
                ) : message.responseData ? (
                  <SegmentResponseCards segment={segment} response={message.responseData} />
                ) : (
                  <div style={{ padding: '10px 12px', color: '#12243F' }}>{message.content}</div>
                )}
              </div>
            </div>
          ))
        )}
        <div ref={messagesEnd} />
      </div>

      {/* Input Area */}
      <div style={{
        padding: '12px',
        borderTop: '1px solid #e5edf8',
        background: '#f8fafb',
        display: 'flex',
        gap: 8,
      }}>
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
          placeholder={`Ask about ${segment} quality...`}
          style={{
            flex: 1,
            padding: '8px 12px',
            borderRadius: 6,
            border: '1px solid #e5edf8',
            fontSize: 12,
            outline: 'none',
          }}
          disabled={loading}
        />
        <button
          onClick={() => handleSendMessage()}
          disabled={loading || !input.trim()}
          style={{
            padding: '8px 12px',
            borderRadius: 6,
            background: loading || !input.trim() ? '#d0ddef' : info.color,
            color: '#fff',
            border: 'none',
            cursor: loading || !input.trim() ? 'not-allowed' : 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            transition: 'background 0.2s',
          }}
        >
          <Send size={14} />
        </button>
      </div>
    </div>
  );
}
