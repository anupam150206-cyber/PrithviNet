import React, { useState } from 'react';
import { MapPin, Wind, AlertCircle, Check } from 'lucide-react';

const API_BASE = import.meta.env.VITE_API_BASE || '';

export default function EnhancedCitizenReports({ mapLocation, onLocationSet }) {
  const [formData, setFormData] = useState({
    desc: '',
    lat: mapLocation?.lat || 21.2514,
    lon: mapLocation?.lon || 81.6296,
    wind: '180',
  });

  const [submitted, setSubmitted] = useState(false);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(false);

  // Update form when map location changes
  React.useEffect(() => {
    if (mapLocation) {
      setFormData((prev) => ({
        ...prev,
        lat: mapLocation.lat,
        lon: mapLocation.lon,
      }));
    }
  }, [mapLocation]);

  const handleLocationClick = () => {
    if (onLocationSet) {
      onLocationSet();
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: name === 'lat' || name === 'lon' || name === 'wind' ? parseFloat(value) : value,
    }));
  };

  const getWindDirectionLabel = (degrees) => {
    const directions = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
    const index = Math.round(degrees / 22.5) % 16;
    return directions[index];
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const response = await fetch(`${API_BASE}/api/whistleblower`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          description: formData.desc,
          lat: parseFloat(formData.lat),
          lon: parseFloat(formData.lon),
          photo_data: 'uploaded-via-ui',
          wind_dir_input: parseInt(formData.wind),
        }),
      });

      const data = await response.json();

      if (data?.token) {
        setToken(data.token);
        setSubmitted(true);
        setFormData({ desc: '', lat: 21.2514, lon: 81.6296, wind: '180' });

        // Auto-clear success message after 5 seconds
        setTimeout(() => {
          setSubmitted(false);
          setToken(null);
        }, 5000);
      }
    } catch (error) {
      console.error('Submission error:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Instruction Card */}
      <div className="gov-card p-4">
        <div className="flex items-start gap-3">
          <AlertCircle style={{ color: '#185FA5', flexShrink: 0, marginTop: 2 }} size={20} />
          <div className="text-sm">
            <div className="font-semibold" style={{ color: '#0D3B7A' }}>Report Environmental Pollution</div>
            <div className="mt-1" style={{ color: '#5f7492' }}>
              Anonymous, cryptographically verified reports. Your location and wind direction help us pinpoint pollution sources.
            </div>
          </div>
        </div>
      </div>

      <div className="grid md:grid-cols-3 gap-4">
        {/* Form Section */}
        <div className="md:col-span-2">
          <form onSubmit={handleSubmit} className="space-y-4 gov-card p-6">
            {/* Location Display */}
            <div className="p-4 rounded-lg" style={{ background: '#F4F7FB', border: '1px solid #D3DEEF' }}>
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <MapPin style={{ color: '#185FA5' }} size={18} />
                  <span className="text-sm font-semibold" style={{ color: '#0D3B7A' }}>Current Location</span>
                </div>
                <button
                  type="button"
                  onClick={handleLocationClick}
                  className="text-xs px-3 py-1 rounded-lg transition"
                  style={{ background: '#EBF1FB', border: '1px solid #185FA540', color: '#185FA5' }}
                >
                  📍 Pick from Map
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3 mb-3">
                <div>
                  <label className="text-xs" style={{ color: '#5f7492' }}>Latitude</label>
                  <input
                    type="number"
                    name="lat"
                    value={formData.lat}
                    onChange={handleInputChange}
                    step="0.0001"
                    className="w-full mt-1 px-3 py-2 rounded-lg text-sm font-mono focus:outline-none"
                    style={{ background: '#fff', border: '1px solid #D3DEEF', color: '#12243F' }}
                  />
                </div>
                <div>
                  <label className="text-xs" style={{ color: '#5f7492' }}>Longitude</label>
                  <input
                    type="number"
                    name="lon"
                    value={formData.lon}
                    onChange={handleInputChange}
                    step="0.0001"
                    className="w-full mt-1 px-3 py-2 rounded-lg text-sm font-mono focus:outline-none"
                    style={{ background: '#fff', border: '1px solid #D3DEEF', color: '#12243F' }}
                  />
                </div>
              </div>

              <div className="text-xs text-center font-mono p-2 rounded" style={{ color: '#5f7492', background: '#F4F7FB' }}>
                {formData.lat.toFixed(4)}°N, {formData.lon.toFixed(4)}°E
              </div>
            </div>

            {/* Pollution Description */}
            <div>
              <label className="text-sm font-semibold flex items-center gap-2 mb-2" style={{ color: '#12243F' }}>
                <AlertCircle size={16} style={{ color: '#FF9933' }} />
                Describe the Pollution
              </label>
              <textarea
                name="desc"
                value={formData.desc}
                onChange={handleInputChange}
                required
                placeholder="e.g., Heavy smoke from factory chimney at coordinates. Visibility reduced to 50m. Acrid smell in the air. Report time: 14:30"
                className="w-full px-4 py-3 rounded-lg text-sm focus:outline-none"
                style={{ background: '#fff', border: '1px solid #D3DEEF', color: '#12243F', resize: 'vertical' }}
                rows="5"
              />
              <div className="text-xs mt-1" style={{ color: '#5f7492' }}>{formData.desc.length}/500 characters</div>
            </div>

            {/* Wind Direction */}
            <div>
              <label className="text-sm font-semibold flex items-center gap-2 mb-2" style={{ color: '#12243F' }}>
                <Wind size={16} style={{ color: '#185FA5' }} />
                Wind Direction (degrees)
              </label>
              <div className="flex items-center gap-3">
                <input
                  type="range"
                  name="wind"
                  value={formData.wind}
                  onChange={handleInputChange}
                  min="0"
                  max="359"
                  className="flex-1 h-2 rounded-lg appearance-none cursor-pointer"
                  style={{ accentColor: '#0D3B7A' }}
                />
                <div className="text-right">
                  <div className="text-lg font-bold font-mono" style={{ color: '#0D3B7A' }}>{Math.round(formData.wind)}°</div>
                  <div className="text-xs" style={{ color: '#5f7492' }}>{getWindDirectionLabel(formData.wind)}</div>
                </div>
              </div>
              <div className="grid grid-cols-4 gap-1 mt-2 text-xs" style={{ color: '#5f7492' }}>
                <div className="text-center">N (0°)</div>
                <div className="text-center">E (90°)</div>
                <div className="text-center">S (180°)</div>
                <div className="text-center">W (270°)</div>
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={!formData.desc.trim() || loading}
              className="w-full py-3 rounded-lg font-bold disabled:opacity-50 disabled:cursor-not-allowed transition flex items-center justify-center gap-2"
              style={{ background: '#0D3B7A', color: '#fff' }}
            >
              {loading ? (
                <>
                  <div className="w-4 h-4 border-2 border-black/30 border-t-black rounded-full animate-spin" />
                  Submitting...
                </>
              ) : (
                <>
                  <AlertCircle size={18} />
                  Submit Anonymous Report
                </>
              )}
            </button>
          </form>
        </div>

        {/* Info & Status Panel */}
        <div className="space-y-4">
          {/* Success Message */}
          {submitted && token && (
            <div className="gov-card p-4 animate-pulse" style={{ borderTop: '3px solid #1D9E75' }}>
              <div className="flex items-start gap-3">
                <Check style={{ color: '#1D9E75', flexShrink: 0, marginTop: 2 }} size={20} />
                <div>
                  <div className="font-semibold mb-1" style={{ color: '#1D9E75' }}>Report Submitted! ✓</div>
                  <div className="text-xs mb-2" style={{ color: '#5f7492' }}>Your anonymous token:</div>
                  <div className="font-mono text-xs p-2 rounded break-all" style={{ color: '#138808', background: '#E8F7F2', border: '1px solid #1D9E7540' }}>
                    {token}
                  </div>
                  <div className="text-xs mt-2" style={{ color: '#5f7492' }}>
                    Save this token to track your report status anonymously.
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Location Info */}
          <div className="gov-card p-4">
            <div className="text-sm font-semibold mb-3 flex items-center gap-2" style={{ color: '#0D3B7A' }}>
              <MapPin size={16} /> Location Accuracy
            </div>
            <div className="space-y-2 text-xs" style={{ color: '#5f7492' }}>
              <div className="flex justify-between">
                <span>Latitude Range:</span>
                <span style={{ color: '#185FA5' }}>17.8° - 23.5°N</span>
              </div>
              <div className="flex justify-between">
                <span>Longitude Range:</span>
                <span style={{ color: '#185FA5' }}>80.1° - 84.5°E</span>
              </div>
              <div className="pt-2 mt-2" style={{ borderTop: '1px solid #D3DEEF' }}>
                <div className="font-semibold mb-1" style={{ color: '#0D3B7A' }}>Tips for Better Reports:</div>
                <ul className="space-y-1" style={{ color: '#5f7492' }}>
                  <li>✓ Use GPS for accurate location</li>
                  <li>✓ Include time of observation</li>
                  <li>✓ Describe visible pollutants</li>
                  <li>✓ Note wind direction</li>
                  <li>✓ Mention affected area (homes/shops)</li>
                </ul>
              </div>
            </div>
          </div>

          {/* Privacy Info */}
          <div className="gov-card p-4" style={{ borderTop: '3px solid #185FA5' }}>
            <div className="text-sm font-semibold mb-2" style={{ color: '#0D3B7A' }}>🔒 Privacy Assured</div>
            <div className="text-xs space-y-1" style={{ color: '#5f7492' }}>
              <div>✓ Cryptographic tokenization</div>
              <div>✓ Identity completely shielded</div>
              <div>✓ No user tracking</div>
              <div>✓ Government-grade encryption</div>
              <div>✓ GDPR compliant</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
