import React, { useState, useRef, useEffect } from 'react';
import { Send, Trash2, Zap, TrendingDown, TrendingUp, Gauge } from 'lucide-react';
import DrishtiResponse from './components/DrishtiResponse';

const API_BASE = import.meta.env.VITE_API_BASE || '';

export default function EnhancedCopilotChat({ healthStory, industries, stations, lastSync }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [pollutantType, setPollutantType] = useState('air');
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
    'What is the impact of noise control measures?',
    'Can we reach Good air quality status?',
    'Impact of green vehicle mandate',
  ];

  const aqiLevel = (aqi = 0) => {
    if (aqi <= 50)  return { label: 'GOOD',      color: '#1D9E75' };
    if (aqi <= 100) return { label: 'MODERATE',  color: '#D4A017' };
    if (aqi <= 200) return { label: 'POOR',      color: '#E85D24' };
    if (aqi <= 300) return { label: 'VERY POOR', color: '#C00000' };
    return           { label: 'SEVERE',      color: '#7030A0' };
  };

  const getPollutantLabel = () => {
    return {
      air: '🌫️ Air Quality',
      water: '💧 Water Quality',
      noise: '🔊 Noise Pollution',
      all: '📊 Multi-Pollutant',
    }[pollutantType];
  };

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

    // Add thinking message that will be removed after response
    const thinkingId = Date.now() + 0.5;
    const thinkingMessage = {
      id: thinkingId,
      role: 'copilot',
      content: '💭 Analyzing data from WAQI stations and climate models...',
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
          current_aqi: healthStory?.current_aqi || 120,
          pollution_type: pollutantType,
          industries: industries || [],
          stations: stations || [],
        }),
      });

      // Simulate 2-3 second thinking time
      await new Promise(resolve => setTimeout(resolve, 2500 + Math.random() * 500));

      if (!response.ok) throw new Error('API error');
      const data = await response.json();
      
      // Remove thinking message
      setMessages((prev) => prev.filter(msg => msg.id !== thinkingId));

      // Check for location validation error
      if (data.is_error) {
        const errorMessage = {
          id: Date.now() + 1,
          role: 'copilot',
          content: data.message || data.error || 'Unable to process request',
          isLocationError: true,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        };
        setMessages((prev) => [...prev, errorMessage]);
        setLoading(false);
        return;
      }
      
      const currentMetric = Number(data.current_metric ?? data.current_aqi ?? healthStory?.current_aqi ?? 120);
      const projectedMetric = Number(data.projected_metric ?? data.projected_aqi ?? currentMetric);
      const deltaMetric = Number(data.delta_metric ?? data.delta_aqi ?? Math.max(0, currentMetric - projectedMetric));

      const copilotMessage = {
        id: Date.now() + 1,
        role: 'copilot',
        content: data.narrative || data.interpretation || 'Unable to process request',
        data: {
          projected_aqi: projectedMetric,
          delta_aqi: deltaMetric,
          confidence: data.confidence_pct,
          trajectory: data.trajectory || [],
          current_aqi: currentMetric,
          climate_description: data.climate_description || '',
        },
        drishti: {
          narrative: data.narrative || data.interpretation || data.recommendation || 'Scenario processed.',
          climateDescription: data.climate_description || '',
          aqiDelta: deltaMetric,
          baseline: currentMetric,
          scenario: projectedMetric,
          confidence: Number(data.confidence_pct ?? 0),
          assumptions: `Assumptions: modelled ${data.pollution_type || pollutantType} response with current emission mix and baseline trend.`,
        },
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setMessages((prev) => [...prev, copilotMessage]);
    } catch (error) {
      // Remove thinking message on error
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
    <div className="h-screen flex flex-col" style={{ background: '#F4F7FB' }}>
      {/* Header */}
      <div style={{ background: '#fff', borderBottom: '1px solid #D3DEEF', padding: '16px 24px' }}>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-3xl font-bold" style={{ color: '#0D3B7A' }}>
              🤖 Drishti EDSS Copilot
            </h1>
            <p className="text-sm mt-1" style={{ color: '#5f7492' }}>AI-Powered Pollution Scenario Simulator &amp; Impact Analyzer</p>
          </div>
          <button
            onClick={clearHistory}
            className="p-3 rounded-lg transition"
            style={{ background: '#F4F7FB', border: '1px solid #D3DEEF', color: '#5f7492' }}
            title="Clear conversation"
          >
            <Trash2 size={20} />
          </button>
        </div>

        {/* Type Selector */}
        <div className="flex gap-2 flex-wrap">
          {[
            { value: 'air',   label: '🌫️ Air Quality',    activeColor: '#185FA5' },
            { value: 'water', label: '💧 Water Quality',   activeColor: '#1D9E75' },
            { value: 'noise', label: '🔊 Noise Pollution', activeColor: '#D4A017' },
            { value: 'all',   label: '📊 Multi-Pollutant', activeColor: '#7030A0' },
          ].map((type) => (
            <button
              key={type.value}
              onClick={() => setPollutantType(type.value)}
              className="px-4 py-2 rounded-lg transition font-medium text-sm"
              style={pollutantType === type.value
                ? { background: type.activeColor, color: '#fff', border: `1.5px solid ${type.activeColor}` }
                : { background: '#F4F7FB', border: '1px solid #D3DEEF', color: '#5f7492' }}
            >
              {type.label}
            </button>
          ))}
        </div>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto scroll-slim p-6 space-y-4">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center space-y-6">
            <div className="text-7xl animate-bounce">🤖</div>
            <div>
              <h2 className="text-2xl font-bold mb-2" style={{ color: '#0D3B7A' }}>
                Start a Conversation
              </h2>
              <p className="mb-8 max-w-md" style={{ color: '#5f7492' }}>
                Ask about pollution scenarios, impacts, and what-if analysis. I'll provide real-time projections with detailed AQI predictions and confidence metrics.
              </p>
            </div>

            {/* Suggested Queries */}
            <div className="grid md:grid-cols-2 gap-3 w-full max-w-2xl">
              {suggestedQueries.map((query, idx) => (
                <button
                  key={idx}
                  onClick={() => handleSendMessage(query)}
                  className="p-4 rounded-lg transition text-left text-sm"
                  style={{ background: '#fff', border: '1px solid #D3DEEF', color: '#5f7492' }}
                >
                  <div className="flex items-start gap-2">
                    <Zap size={16} className="flex-shrink-0 mt-0.5" style={{ color: '#185FA5' }} />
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
                  <div className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 mr-3 font-bold text-sm"
                    style={{ background: message.isLocationError ? '#C00000' : message.isThinking ? '#FFB800' : '#0D3B7A', color: '#fff' }}>
                    {message.isLocationError ? '⚠️' : message.isThinking ? '💭' : 'AI'}
                  </div>
                )}

                <div
                  className={`max-w-2xl p-4 rounded-2xl ${message.isThinking ? 'animate-pulse' : ''}`}
                  style={
                    message.role === 'user'
                      ? { background: '#EBF1FB', border: '1px solid #185FA540' }
                      : message.isLocationError
                      ? { background: '#FFF5F5', border: '2px solid #C0000050' }
                      : message.isThinking
                      ? { background: '#FFFBF0', border: '2px dashed #FFB800', color: '#5f7492' }
                      : { background: '#fff', border: '1px solid #D3DEEF' }
                  }
                >
                  {/* Thinking State Display */}
                  {message.isThinking && (
                    <div className="flex items-center gap-2">
                      <span className="inline-block animate-spin">⏳</span>
                      <p className="text-sm font-medium" style={{ color: '#5f7492' }}>{message.content}</p>
                    </div>
                  )}
                  
                  {/* Location Error Display */}
                  {message.isLocationError ? (
                    <div>
                      <p className="text-sm font-semibold mb-2" style={{ color: '#C00000' }}>⚠️ Location Not Supported</p>
                      <p className="text-sm leading-relaxed" style={{ color: '#5f7492' }}>{message.content}</p>
                    </div>
                  ) : !message.isThinking && message.role === 'copilot' && message.drishti ? (
                    <DrishtiResponse response={message.drishti} />
                  ) : !message.isThinking ? (
                    <p className="text-sm leading-relaxed mb-2" style={{ color: '#12243F' }}>{message.content}</p>
                  ) : null}

                  {/* Climate Description (displayed prominently before cards) */}
                  {message.role === 'copilot' && message.data && message.data.climate_description && !message.isLocationError && (
                    <div className="mt-4 p-4 rounded-lg" style={{ background: '#F0F8FF', border: '1px solid #B0D4FF' }}>
                      <div className="text-xs font-semibold mb-2" style={{ color: '#0D3B7A' }}>🌍 CLIMATE INSIGHTS</div>
                      <p className="text-sm leading-relaxed" style={{ color: '#12243F' }}>{message.data.climate_description}</p>
                    </div>
                  )}

                  {/* AQI Prediction Cards */}
                  {message.role === 'copilot' && message.data && !message.isLocationError && !message.isThinking && (
                    <div className="mt-4 space-y-3">
                      
                      {/* Multi-Pollutant Mode - Show all three */}
                      {message.data.air_current_metric && message.data.water_current_metric && message.data.noise_current_metric && (
                        <>
                          {/* MULTI-POLLUTANT SUMMARY Card */}
                          <div className="p-4 rounded-lg" style={{ background: 'linear-gradient(135deg, #F0F8FF 0%, #E8F5F0 50%, #FFF8E8 100%)', border: '2px solid #5f7492' }}>
                            <div className="flex items-center justify-between mb-3">
                              <div className="text-sm font-bold" style={{ color: '#0D3B7A' }}>📊 MULTI-POLLUTANT ANALYSIS</div>
                              <div className="text-xs font-mono px-2 py-1 rounded" style={{ background: 'rgba(255,255,255,0.7)', color: '#0D3B7A' }}>
                                {message.data.confidence}% confidence
                              </div>
                            </div>
                            <div className="grid grid-cols-3 gap-3">
                              {/* Air Summary */}
                              <div style={{ background: 'white', padding: '12px', borderRadius: '6px', border: '1px solid #B0D4FF' }}>
                                <div style={{ color: '#185FA5', fontSize: '12px', marginBottom: '4px', fontWeight: 'bold' }}>🌫️ AIR</div>
                                <div style={{ fontSize: '20px', fontWeight: 'bold', color: '#185FA5', marginBottom: '4px' }}>
                                  {message.data.air_current_metric}
                                </div>
                                <div style={{ color: '#5f7492', fontSize: '11px', marginBottom: '6px' }}>
                                  Current AQI
                                </div>
                                <div style={{ 
                                  fontSize: '11px', 
                                  padding: '4px 6px', 
                                  borderRadius: '3px',
                                  background: message.data.air_delta_metric > 0 ? '#FFE8E8' : '#E8F5F0',
                                  color: message.data.air_delta_metric > 0 ? '#C00000' : '#1D9E75'
                                }}>
                                  → {message.data.air_projected_metric} (Δ {message.data.air_delta_metric > 0 ? '+' : ''}{message.data.air_delta_metric})
                                </div>
                              </div>

                              {/* Water Summary */}
                              <div style={{ background: 'white', padding: '12px', borderRadius: '6px', border: '1px solid #98D4C4' }}>
                                <div style={{ color: '#1D9E75', fontSize: '12px', marginBottom: '4px', fontWeight: 'bold' }}>💧 WATER</div>
                                <div style={{ fontSize: '20px', fontWeight: 'bold', color: '#1D9E75', marginBottom: '4px' }}>
                                  {message.data.water_current_metric}
                                </div>
                                <div style={{ color: '#5f7492', fontSize: '11px', marginBottom: '6px' }}>
                                  Current WQI
                                </div>
                                <div style={{ 
                                  fontSize: '11px', 
                                  padding: '4px 6px', 
                                  borderRadius: '3px',
                                  background: message.data.water_delta_metric > 0 ? '#FFE8E8' : '#E8F5F0',
                                  color: message.data.water_delta_metric > 0 ? '#C00000' : '#1D9E75'
                                }}>
                                  → {message.data.water_projected_metric} (Δ {message.data.water_delta_metric > 0 ? '+' : ''}{message.data.water_delta_metric})
                                </div>
                              </div>

                              {/* Noise Summary */}
                              <div style={{ background: 'white', padding: '12px', borderRadius: '6px', border: '1px solid #FFD699' }}>
                                <div style={{ color: '#D4A017', fontSize: '12px', marginBottom: '4px', fontWeight: 'bold' }}>🔊 NOISE</div>
                                <div style={{ fontSize: '20px', fontWeight: 'bold', color: '#D4A017', marginBottom: '4px' }}>
                                  {message.data.noise_current_metric}
                                </div>
                                <div style={{ color: '#5f7492', fontSize: '11px', marginBottom: '6px' }}>
                                  Current (dB)
                                </div>
                                <div style={{ 
                                  fontSize: '11px', 
                                  padding: '4px 6px', 
                                  borderRadius: '3px',
                                  background: message.data.noise_delta_metric > 0 ? '#FFE8E8' : '#E8F5F0',
                                  color: message.data.noise_delta_metric > 0 ? '#C00000' : '#1D9E75'
                                }}>
                                  → {message.data.noise_projected_metric} (Δ {message.data.noise_delta_metric > 0 ? '+' : ''}{message.data.noise_delta_metric})
                                </div>
                              </div>
                            </div>

                            {/* Overall Impact Assessment */}
                            <div className="mt-3 pt-3 border-t" style={{ borderColor: '#D3DEEF' }}>
                              <div style={{ fontSize: '12px', color: '#5f7492', marginBottom: '8px', fontWeight: 'bold' }}>
                                Overall Environmental Status:
                              </div>
                              <div style={{ display: 'flex', gap: '8px' }}>
                                <div style={{ 
                                  flex: 1, 
                                  padding: '8px',
                                  borderRadius: '4px',
                                  background: message.data.air_delta_metric > 0 ? '#FFE8E8' : '#E8F5F0',
                                  textAlign: 'center',
                                  fontSize: '12px',
                                  color: message.data.air_delta_metric > 0 ? '#C00000' : '#1D9E75',
                                  fontWeight: 'bold'
                                }}>
                                  {message.data.air_delta_metric > 0 ? '⬆️ Air Declining' : '⬇️ Air Improving'}
                                </div>
                                <div style={{ 
                                  flex: 1, 
                                  padding: '8px',
                                  borderRadius: '4px',
                                  background: message.data.water_delta_metric > 0 ? '#FFE8E8' : '#E8F5F0',
                                  textAlign: 'center',
                                  fontSize: '12px',
                                  color: message.data.water_delta_metric > 0 ? '#C00000' : '#1D9E75',
                                  fontWeight: 'bold'
                                }}>
                                  {message.data.water_delta_metric > 0 ? '⬆️ Water Degrading' : '⬇️ Water Improving'}
                                </div>
                                <div style={{ 
                                  flex: 1, 
                                  padding: '8px',
                                  borderRadius: '4px',
                                  background: message.data.noise_delta_metric > 0 ? '#FFE8E8' : '#E8F5F0',
                                  textAlign: 'center',
                                  fontSize: '12px',
                                  color: message.data.noise_delta_metric > 0 ? '#C00000' : '#1D9E75',
                                  fontWeight: 'bold'
                                }}>
                                  {message.data.noise_delta_metric > 0 ? '⬆️ Noise Rising' : '⬇️ Noise Declining'}
                                </div>
                              </div>
                            </div>
                          </div>
                          
                          {/* Individual Detailed Cards */}
                          <div style={{ marginTop: '16px', paddingTop: '16px', borderTop: '2px dashed #D3DEEF' }}>
                            <div style={{ fontSize: '12px', color: '#5f7492', marginBottom: '12px', fontWeight: 'bold', textTransform: 'uppercase' }}>
                              📋 Detailed Monitoring Data
                            </div>
                          {/* AIR QUALITY Card */}
                          <div className="p-4 rounded-lg" style={{ background: '#F0F8FF', border: '2px solid #185FA5' }}>
                            <div className="flex items-center justify-between mb-3">
                              <div className="text-sm font-bold" style={{ color: '#0D3B7A' }}>🌫️ AIR QUALITY MONITORING</div>
                              <div className="text-xs font-mono px-2 py-1 rounded" style={{ background: '#E8F2FF', color: '#185FA5' }}>
                                {message.data.confidence}% confidence
                              </div>
                            </div>
                            
                            {message.data.air_station_name && (
                              <div className="text-xs mb-3 pb-2 border-b" style={{ color: '#5f7492', borderColor: '#B0D4FF' }}>
                                📍 <strong>{message.data.air_station_name}</strong>, {message.data.air_district}
                              </div>
                            )}

                            {/* Main Metrics */}
                            <div className="grid grid-cols-3 gap-2 mb-3">
                              <div className="text-center p-2 rounded" style={{ background: '#E8F2FF' }}>
                                <div className="text-xs mb-1" style={{ color: '#5f7492' }}>Current AQI</div>
                                <div className="text-2xl font-bold" style={{ color: '#185FA5' }}>{message.data.air_current_metric}</div>
                              </div>
                              <div className="flex items-center justify-center text-2xl" style={{ color: '#B0D4FF' }}>→</div>
                              <div className="text-center p-2 rounded" style={{ background: message.data.air_delta_metric > 0 ? '#FFE8E8' : '#E8F5F0' }}>
                                <div className="text-xs mb-1" style={{ color: '#5f7492' }}>Projected AQI</div>
                                <div className="text-2xl font-bold" style={{ color: message.data.air_delta_metric > 0 ? '#C00000' : '#1D9E75' }}>
                                  {message.data.air_projected_metric}
                                </div>
                              </div>
                            </div>

                            {/* Delta Indicator */}
                            <div className="text-center mb-3 p-2 rounded-lg" style={{ background: message.data.air_delta_metric > 0 ? '#FFE8E810' : '#1D9E7510' }}>
                              <span style={{ color: message.data.air_delta_metric > 0 ? '#C00000' : '#1D9E75', fontWeight: 'bold' }}>
                                Δ {message.data.air_delta_metric > 0 ? '+' : ''}{message.data.air_delta_metric} 
                              </span>
                              <span style={{ color: '#5f7492', marginLeft: '4px' }}>
                                ({message.data.air_delta_metric > 0 ? '⬆️ Deterioration' : '⬇️ Improvement'})
                              </span>
                            </div>
                          </div>

                          {/* WATER QUALITY Card */}
                          <div className="p-4 rounded-lg" style={{ background: '#E8F5F0', border: '2px solid #1D9E75' }}>
                            <div className="flex items-center justify-between mb-3">
                              <div className="text-sm font-bold" style={{ color: '#0D6D52' }}>💧 WATER QUALITY MONITORING</div>
                              <div className="text-xs font-mono px-2 py-1 rounded" style={{ background: '#D8F0E8', color: '#1D9E75' }}>
                                {message.data.confidence}% confidence
                              </div>
                            </div>
                            
                            {message.data.water_station_name && (
                              <div className="text-xs mb-3 pb-2 border-b" style={{ color: '#5f7492', borderColor: '#98D4C4' }}>
                                📍 <strong>{message.data.water_station_name}</strong>, {message.data.water_district}
                              </div>
                            )}

                            {/* Main Metrics */}
                            <div className="grid grid-cols-3 gap-2 mb-3">
                              <div className="text-center p-2 rounded" style={{ background: '#D8F0E8' }}>
                                <div className="text-xs mb-1" style={{ color: '#5f7492' }}>Current WQI</div>
                                <div className="text-2xl font-bold" style={{ color: '#1D9E75' }}>{message.data.water_current_metric}</div>
                              </div>
                              <div className="flex items-center justify-center text-2xl" style={{ color: '#98D4C4' }}>→</div>
                              <div className="text-center p-2 rounded" style={{ background: message.data.water_delta_metric > 0 ? '#FFE8E8' : '#E8F5F0' }}>
                                <div className="text-xs mb-1" style={{ color: '#5f7492' }}>Projected WQI</div>
                                <div className="text-2xl font-bold" style={{ color: message.data.water_delta_metric > 0 ? '#C00000' : '#1D9E75' }}>
                                  {message.data.water_projected_metric}
                                </div>
                              </div>
                            </div>

                            {/* Water Quality Status */}
                            <div className="grid grid-cols-2 gap-2 mb-3 text-xs">
                              <div style={{ background: '#D8F0E820', padding: '8px', borderRadius: '4px' }}>
                                <div style={{ color: '#5f7492', marginBottom: '4px' }}>Quality Status</div>
                                <div style={{ color: '#1D9E75', fontWeight: 'bold' }}>
                                  {message.data.water_current_metric <= 50 ? '✓ GOOD' : 
                                   message.data.water_current_metric <= 70 ? '⚠ FAIR' : '✗ POOR'}
                                </div>
                              </div>
                              <div style={{ background: '#D8F0E820', padding: '8px', borderRadius: '4px' }}>
                                <div style={{ color: '#5f7492', marginBottom: '4px' }}>Trend</div>
                                <div style={{ color: message.data.water_delta_metric > 0 ? '#C00000' : '#1D9E75', fontWeight: 'bold' }}>
                                  {message.data.water_delta_metric > 0 ? '📈 Degrading' : '📉 Improving'}
                                </div>
                              </div>
                            </div>

                            {/* Delta Indicator */}
                            <div className="text-center p-2 rounded-lg" style={{ background: message.data.water_delta_metric > 0 ? '#FFE8E810' : '#1D9E7510' }}>
                              <span style={{ color: message.data.water_delta_metric > 0 ? '#C00000' : '#1D9E75', fontWeight: 'bold' }}>
                                Δ {message.data.water_delta_metric > 0 ? '+' : ''}{message.data.water_delta_metric}
                              </span>
                              <span style={{ color: '#5f7492', marginLeft: '4px' }}>
                                ({message.data.water_delta_metric > 0 ? '⬆️ Degradation' : '⬇️ Recovery'})
                              </span>
                            </div>
                          </div>

                          {/* NOISE POLLUTION Card */}
                          <div className="p-4 rounded-lg" style={{ background: '#FFF8E8', border: '2px solid #D4A017' }}>
                            <div className="flex items-center justify-between mb-3">
                              <div className="text-sm font-bold" style={{ color: '#9B6200' }}>🔊 NOISE LEVEL MONITORING</div>
                              <div className="text-xs font-mono px-2 py-1 rounded" style={{ background: '#FFE8C8', color: '#D4A017' }}>
                                {message.data.confidence}% confidence
                              </div>
                            </div>
                            
                            {message.data.noise_site_name && (
                              <div className="text-xs mb-3 pb-2 border-b" style={{ color: '#5f7492', borderColor: '#FFD699' }}>
                                📍 <strong>{message.data.noise_site_name}</strong>, {message.data.noise_district} 
                                {message.data.noise_zone && <span> • <strong>{message.data.noise_zone} Zone</strong></span>}
                              </div>
                            )}

                            {/* Main Metrics */}
                            <div className="grid grid-cols-3 gap-2 mb-3">
                              <div className="text-center p-2 rounded" style={{ background: '#FFE8C8' }}>
                                <div className="text-xs mb-1" style={{ color: '#5f7492' }}>Current (dB)</div>
                                <div className="text-2xl font-bold" style={{ color: '#D4A017' }}>{message.data.noise_current_metric}</div>
                              </div>
                              <div className="flex items-center justify-center text-2xl" style={{ color: '#FFD699' }}>→</div>
                              <div className="text-center p-2 rounded" style={{ background: message.data.noise_delta_metric > 0 ? '#FFE8E8' : '#E8F5F0' }}>
                                <div className="text-xs mb-1" style={{ color: '#5f7492' }}>Projected (dB)</div>
                                <div className="text-2xl font-bold" style={{ color: message.data.noise_delta_metric > 0 ? '#C00000' : '#1D9E75' }}>
                                  {message.data.noise_projected_metric}
                                </div>
                              </div>
                            </div>

                            {/* Zone Compliance Status */}
                            <div className="grid grid-cols-2 gap-2 mb-3 text-xs">
                              <div style={{ background: '#FFE8C820', padding: '8px', borderRadius: '4px' }}>
                                <div style={{ color: '#5f7492', marginBottom: '4px' }}>Zone Limit</div>
                                <div style={{ color: '#D4A017', fontWeight: 'bold' }}>
                                  {message.data.noise_zone === 'Commercial' ? '65 dB' :
                                   message.data.noise_zone === 'Residential' ? '55 dB' :
                                   message.data.noise_zone === 'Silent' ? '50 dB' : '75 dB (Industrial)'}
                                </div>
                              </div>
                              <div style={{ background: '#FFE8C820', padding: '8px', borderRadius: '4px' }}>
                                <div style={{ color: '#5f7492', marginBottom: '4px' }}>Compliance</div>
                                <div style={{ 
                                  color: message.data.noise_current_metric <= 70 ? '#1D9E75' : '#C00000',
                                  fontWeight: 'bold' 
                                }}>
                                  {message.data.noise_current_metric <= 70 ? '✓ Compliant' : '✗ Exceeds'}
                                </div>
                              </div>
                            </div>

                            {/* Delta Indicator */}
                            <div className="text-center p-2 rounded-lg" style={{ background: message.data.noise_delta_metric > 0 ? '#FFE8E810' : '#1D9E7510' }}>
                              <span style={{ color: message.data.noise_delta_metric > 0 ? '#C00000' : '#1D9E75', fontWeight: 'bold' }}>
                                Δ {message.data.noise_delta_metric > 0 ? '+' : ''}{message.data.noise_delta_metric} dB
                              </span>
                              <span style={{ color: '#5f7492', marginLeft: '4px' }}>
                                ({message.data.noise_delta_metric > 0 ? '⬆️ Increasing' : '⬇️ Decreasing'})
                              </span>
                            </div>
                          </div>
                          </div>
                        </>
                      )}

                      {/* Single-Pollutant Mode - Original Cards */}
                      {!message.data.air_current_metric && (
                        <div className="p-4 rounded-lg" style={{ background: '#F4F7FB', border: '1px solid #D3DEEF' }}>
                          <div className="flex items-center justify-between mb-3">
                            <div className="text-xs font-semibold" style={{ color: '#5f7492' }}>AQI PROJECTION</div>
                            <div className="text-xs font-mono" style={{ color: '#185FA5' }}>{message.data.confidence}% confidence</div>
                          </div>

                          <div className="flex items-center justify-between gap-4">
                            {/* Current AQI */}
                            <div className="flex-1">
                              <div className="text-xs mb-1" style={{ color: '#5f7492' }}>Current AQI</div>
                              <div className="text-2xl font-bold" style={{ color: aqiLevel(message.data.current_aqi).color }}>
                                {message.data.current_aqi}
                              </div>
                              <div className="text-xs mt-1" style={{ color: '#5f7492' }}>{aqiLevel(message.data.current_aqi).label}</div>
                            </div>

                            {/* Arrow */}
                            <div className="text-2xl" style={{ color: '#5f7492' }}>→</div>

                            {/* Projected AQI */}
                            <div className="flex-1">
                              <div className="text-xs mb-1" style={{ color: '#5f7492' }}>Projected AQI</div>
                              <div className="text-2xl font-bold" style={{ color: aqiLevel(message.data.projected_aqi).color }}>
                                {message.data.projected_aqi}
                              </div>
                              <div className="text-xs mt-1" style={{ color: '#5f7492' }}>{aqiLevel(message.data.projected_aqi).label}</div>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Delta & Impact */}
                      <div className="grid grid-cols-2 gap-3">
                        {/* Delta AQI */}
                        <div className="p-3 rounded-lg"
                          style={message.data.delta_aqi > 0
                            ? { background: '#C0000010', border: '1px solid #C0000030' }
                            : { background: '#1D9E7510', border: '1px solid #1D9E7530' }}>
                          <div className="flex items-center gap-2 mb-2">
                            {message.data.delta_aqi > 0 ? (
                              <TrendingUp size={16} style={{ color: '#C00000' }} />
                            ) : (
                              <TrendingDown size={16} style={{ color: '#1D9E75' }} />
                            )}
                            <div className="text-xs font-semibold" style={{ color: '#5f7492' }}>Delta AQI</div>
                          </div>
                          <div className="text-xl font-bold"
                            style={{ color: message.data.delta_aqi > 0 ? '#C00000' : '#1D9E75' }}>
                            {message.data.delta_aqi > 0 ? '+' : ''}{message.data.delta_aqi}
                          </div>
                          <div className="text-xs mt-1" style={{ color: '#5f7492' }}>
                            {Math.abs(message.data.delta_aqi) > 0
                              ? `${message.data.delta_aqi > 0 ? 'Increase' : 'Decrease'} in pollution`
                              : 'No change'}
                          </div>
                        </div>

                        {/* Impact Level */}
                        <div className="p-3 rounded-lg"
                          style={{ background: '#185FA510', border: '1px solid #185FA530' }}>
                          <div className="flex items-center gap-2 mb-2">
                            <Gauge size={16} style={{ color: '#185FA5' }} />
                            <div className="text-xs font-semibold" style={{ color: '#5f7492' }}>Impact Level</div>
                          </div>
                          <div className="text-lg font-bold" style={{ color: '#185FA5' }}>
                            {Math.abs(message.data.delta_aqi) > 50
                              ? 'Very High'
                              : Math.abs(message.data.delta_aqi) > 25
                              ? 'High'
                              : Math.abs(message.data.delta_aqi) > 10
                              ? 'Medium'
                              : 'Low'}
                          </div>
                          <div className="text-xs mt-1" style={{ color: '#5f7492' }}>
                            {Math.abs(message.data.delta_aqi)} points change
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="text-xs mt-3 font-mono" style={{ color: '#5f7492' }}>
                    {message.timestamp}
                  </div>
                </div>

                {message.role === 'user' && (
                  <div className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ml-3 font-bold text-sm"
                    style={{ background: '#D3DEEF', color: '#0D3B7A' }}>
                    👤
                  </div>
                )}
              </div>
            ))}

            {loading && (
              <div className="flex justify-start">
                <div className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 mr-3 animate-pulse font-bold text-sm"
                  style={{ background: '#0D3B7A', color: '#fff' }}>
                  AI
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
        <div className="flex gap-3 mb-3">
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
            className="px-6 py-3 rounded-2xl font-bold disabled:opacity-50 disabled:cursor-not-allowed transition flex items-center gap-2"
            style={{ background: '#0D3B7A', color: '#fff' }}
          >
            <Send size={18} />
            <span className="hidden md:inline">Ask</span>
          </button>
        </div>

        <div className="text-xs text-center" style={{ color: '#5f7492' }}>
          🌍 {getPollutantLabel()} • {(stations || []).length} monitoring stations • {(industries || []).length} industries • Last sync: {lastSync}
        </div>
      </div>
    </div>
  );
}
