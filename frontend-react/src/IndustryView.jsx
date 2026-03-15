import React, { useState, useEffect } from 'react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

const IndustryView = ({ industryData, onViewOnMap, selectedIndustry }) => {
  const [filteredIndustries, setFilteredIndustries] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState('green_score');
  const [expandedRow, setExpandedRow] = useState(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedIndustryDetail, setSelectedIndustryDetail] = useState(null);

  const generatePDF = (ind) => {
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    // Header band
    doc.setFillColor(13, 27, 56);
    doc.rect(0, 0, 210, 34, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(16);
    doc.setFont('helvetica', 'bold');
    doc.text('PrithviNet — Industry Compliance Report', 12, 14);
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.text(`Generated: ${new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })} IST`, 12, 22);
    doc.text(`Chhattisgarh Environment Monitoring – Confidential`, 12, 29);
    // Green Score circle
    const scoreColor = ind.green_score >= 80 ? [0, 180, 100] : ind.green_score >= 60 ? [255, 180, 0] : [220, 50, 50];
    doc.setFillColor(...scoreColor);
    doc.circle(185, 18, 11, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text(String(ind.green_score), 185, 20, { align: 'center' });
    doc.setFontSize(7);
    doc.text('/100', 185, 25, { align: 'center' });
    // Industry details
    doc.setTextColor(30, 30, 30);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.text(ind.name, 12, 44);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.text(`Sector: ${ind.sector || 'N/A'}   |   District: ${ind.district || 'N/A'}`, 12, 52);
    doc.text(`Location: ${ind.location || 'N/A'}`, 12, 59);
    doc.text(`Coordinates: ${ind.latitude?.toFixed(4) ?? 'N/A'}, ${ind.longitude?.toFixed(4) ?? 'N/A'}`, 12, 66);
    // Compliance table
    autoTable(doc, {
      startY: 74,
      head: [['Parameter', 'Value', 'Status']],
      body: [
        ['Green Score',         `${ind.green_score}/100`,              ind.green_score >= 80 ? 'Compliant' : ind.green_score >= 60 ? 'Warning' : 'Non-Compliant'],
        ['Emissions Level',     ind.emissions_level || 'N/A',         ind.emissions_level === 'Low' ? 'Compliant' : 'Review Required'],
        ['Active Violations',   String(ind.violations ?? 0),           ind.violations > 0 ? 'Non-Compliant' : 'Compliant'],
        ['Water Pollution Risk', ind.water_pollution_risk || 'N/A',   ind.water_pollution_risk === 'Low' ? 'Compliant' : 'At Risk'],
        ['Noise Violations',    String(ind.noise_violations ?? 0),    ind.noise_violations > 0 ? 'Violation' : 'Compliant'],
        ['Disease Risk Score',  String(ind.disease_risk_score || 'Low'), 'Informational'],
        ['Operational Status',  ind.status || 'Active',               'Current'],
      ],
      styles: { fontSize: 10, cellPadding: 3 },
      headStyles: { fillColor: [13, 27, 56], textColor: [255, 255, 255], fontStyle: 'bold' },
      alternateRowStyles: { fillColor: [245, 247, 250] },
      columnStyles: { 2: { fontStyle: 'bold' } },
    });
    // Footer
    const pageH = doc.internal.pageSize.height;
    doc.setFontSize(8);
    doc.setTextColor(130, 130, 130);
    doc.text('PrithviNet Environmental Dashboard — Chhattisgarh State Pollution Control Board', 12, pageH - 8);
    doc.save(`${ind.name.replace(/\s+/g, '_')}_compliance_report.pdf`);
  };

  // Filter and sort industries
  useEffect(() => {
    if (!industryData) return;

    let filtered = industryData.filter(ind => {
      const searchLower = searchTerm.toLowerCase();
      return (
        ind.name.toLowerCase().includes(searchLower) ||
        ind.sector?.toLowerCase().includes(searchLower) ||
        ind.location?.toLowerCase().includes(searchLower)
      );
    });

    // Sort based on selected criteria
    filtered.sort((a, b) => {
      switch (sortBy) {
        case 'green_score':
          return a.green_score - b.green_score; // Lowest first (most problematic)
        case 'emissions':
          return (b.emissions_level || 0) - (a.emissions_level || 0);
        case 'violations':
          return (b.violations || 0) - (a.violations || 0);
        case 'name':
          return a.name.localeCompare(b.name);
        default:
          return 0;
      }
    });

    setFilteredIndustries(filtered);
  }, [industryData, searchTerm, sortBy]);

  const getGreenScoreColor = (score) => {
    if (score >= 80) return 'bg-green-100 text-green-800';
    if (score >= 60) return 'bg-yellow-100 text-yellow-800';
    if (score >= 40) return 'bg-orange-100 text-orange-800';
    if (score >= 20) return 'bg-red-100 text-red-800';
    return 'bg-red-200 text-red-900';
  };

  const getGreenScoreLabel = (score) => {
    if (score >= 80) return 'Excellent';
    if (score >= 60) return 'Good';
    if (score >= 40) return 'Moderate';
    if (score >= 20) return 'Poor';
    return 'Critical';
  };

  const getEmissionRiskColor = (level) => {
    if (!level) return 'text-gray-500';
    const l = level.toLowerCase();
    if (l === 'low') return 'text-green-600';
    if (l === 'moderate') return 'text-yellow-600';
    if (l === 'high') return 'text-orange-600';
    if (l === 'critical') return 'text-red-600';
    return 'text-gray-600';
  };

  const handleViewOnMap = (industry) => {
    onViewOnMap(industry);
    // Scroll to top to show map
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleShowDetail = (industry) => {
    setSelectedIndustryDetail(industry);
    setShowDetailModal(true);
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-green-50 to-blue-50 p-6">
      {/* Selected Industry Highlight */}
      {selectedIndustry && (
        <div className="max-w-6xl mx-auto mb-6 bg-blue-50 border-2 border-blue-400 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-xl font-bold text-blue-900">
                📍 Currently Viewing: {selectedIndustry.name}
              </h3>
              <p className="text-blue-700 mt-1">
                Coordinates: {selectedIndustry.latitude?.toFixed(4)}, {selectedIndustry.longitude?.toFixed(4)}
              </p>
            </div>
            <button
              onClick={() => setSelectedIndustry(null)}
              className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded font-semibold"
            >
              Clear Selection
            </button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-gray-800 mb-2">
            🏭 Industry Green Score Analysis
          </h1>
          <p className="text-gray-600 text-lg">
            Environmental compliance and pollution impact of all industries in Chhattisgarh
          </p>
        </div>

        {/* Controls */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Search */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                🔍 Search Industries
              </label>
              <input
                type="text"
                placeholder="Search by name, sector, or location..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* Sort */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                📊 Sort By
              </label>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="green_score">Green Score (Lowest First)</option>
                <option value="emissions">Emission Level (Highest First)</option>
                <option value="violations">Violations (Most First)</option>
                <option value="name">Name (A-Z)</option>
              </select>
            </div>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-3 gap-4 mt-6 pt-6 border-t border-gray-200">
            <div className="text-center">
              <p className="text-2xl font-bold text-gray-800">{filteredIndustries.length}</p>
              <p className="text-gray-600">Industries Found</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-red-600">
                {filteredIndustries.filter(i => i.green_score < 40).length}
              </p>
              <p className="text-gray-600">Poor/Critical Score</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-blue-600">
                {filteredIndustries.filter(i => i.green_score >= 60).length}
              </p>
              <p className="text-gray-600">Good/Excellent Score</p>
            </div>
          </div>
        </div>

        {/* Industry Table */}
        <div className="bg-white rounded-lg shadow-md overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gradient-to-r from-blue-600 to-green-600 text-white">
                <tr>
                  <th className="px-6 py-4 text-left font-semibold">Industry Name</th>
                  <th className="px-6 py-4 text-left font-semibold">Sector</th>
                  <th className="px-6 py-4 text-center font-semibold">Green Score</th>
                  <th className="px-6 py-4 text-left font-semibold">Emissions</th>
                  <th className="px-6 py-4 text-center font-semibold">Violations</th>
                  <th className="px-6 py-4 text-center font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {filteredIndustries.length > 0 ? (
                  filteredIndustries.map((industry, idx) => (
                    <React.Fragment key={idx}>
                      <tr
                        className={`hover:bg-gray-50 transition-colors cursor-pointer ${
                          selectedIndustry?.id === industry.id ? 'bg-blue-100' : ''
                        }`}
                        onClick={() => setExpandedRow(expandedRow === idx ? null : idx)}
                      >
                        <td className="px-6 py-4 font-semibold text-gray-800">
                          <div className="flex items-center gap-2">
                            <span className="text-lg">
                              {industry.sector?.includes('Thermal') ? '⚡' :
                               industry.sector?.includes('Cement') ? '🏗️' :
                               industry.sector?.includes('Steel') ? '🔨' :
                               industry.sector?.includes('Paper') ? '📄' :
                               industry.sector?.includes('Chemical') ? '🧪' : '🏭'}
                            </span>
                            {industry.name}
                          </div>
                        </td>
                        <td className="px-6 py-4 text-gray-700">
                          {industry.sector || 'Unknown'}
                        </td>
                        <td className="px-6 py-4 text-center">
                          <span
                            className={`inline-block px-3 py-1 rounded-full font-bold text-sm ${getGreenScoreColor(
                              industry.green_score
                            )}`}
                          >
                            {industry.green_score} ({getGreenScoreLabel(industry.green_score)})
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <span className={`font-semibold ${getEmissionRiskColor(industry.emissions_level)}`}>
                            {industry.emissions_level || 'N/A'}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-center">
                          <span
                            className={`font-bold ${
                              (industry.violations || 0) > 5
                                ? 'text-red-600'
                                : (industry.violations || 0) > 2
                                ? 'text-orange-600'
                                : 'text-gray-600'
                            }`}
                          >
                            {industry.violations || 0}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-center">
                          <div className="flex gap-2 justify-center">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleViewOnMap(industry);
                              }}
                              className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-1 rounded text-sm font-semibold transition-colors"
                              title="View on map with surrounding pollution data"
                            >
                              📍 Map
                            </button>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleShowDetail(industry);
                              }}
                              className="bg-green-600 hover:bg-green-700 text-white px-3 py-1 rounded text-sm font-semibold transition-colors"
                              title="View detailed information"
                            >
                              ℹ️ Details
                            </button>
                          </div>
                        </td>
                      </tr>

                      {/* Expanded Row Details */}
                      {expandedRow === idx && (
                        <tr className="bg-gray-50">
                          <td colSpan="6" className="px-6 py-4">
                            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                              <div>
                                <p className="text-sm text-gray-600 font-semibold">Location</p>
                                <p className="text-gray-800">{industry.location || 'N/A'}</p>
                              </div>
                              <div>
                                <p className="text-sm text-gray-600 font-semibold">Coordinates</p>
                                <p className="text-gray-800">
                                  {industry.latitude?.toFixed(4)}, {industry.longitude?.toFixed(4)}
                                </p>
                              </div>
                              <div>
                                <p className="text-sm text-gray-600 font-semibold">District</p>
                                <p className="text-gray-800">{industry.district || 'N/A'}</p>
                              </div>
                              <div>
                                <p className="text-sm text-gray-600 font-semibold">Water Pollution Risk</p>
                                <p className="text-gray-800">{industry.water_pollution_risk || 'N/A'}</p>
                              </div>
                              <div>
                                <p className="text-sm text-gray-600 font-semibold">Noise Violations</p>
                                <p className="text-gray-800">{industry.noise_violations || 0} incidents</p>
                              </div>
                              <div>
                                <p className="text-sm text-gray-600 font-semibold">Disease Risk Score</p>
                                <p className="text-gray-800">{industry.disease_risk_score || 'N/A'}</p>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  ))
                ) : (
                  <tr>
                    <td colSpan="6" className="px-6 py-8 text-center text-gray-500">
                      No industries found matching your search criteria
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Legend */}
        <div className="mt-8 bg-white rounded-lg shadow-md p-6">
          <h3 className="text-lg font-bold text-gray-800 mb-4">📋 Green Score Legend</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="flex items-center gap-3">
              <div className="w-6 h-6 bg-green-400 rounded"></div>
              <div>
                <p className="font-semibold text-gray-800">80-100</p>
                <p className="text-xs text-gray-600">Excellent</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-6 h-6 bg-yellow-400 rounded"></div>
              <div>
                <p className="font-semibold text-gray-800">60-79</p>
                <p className="text-xs text-gray-600">Good</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-6 h-6 bg-orange-400 rounded"></div>
              <div>
                <p className="font-semibold text-gray-800">40-59</p>
                <p className="text-xs text-gray-600">Moderate</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-6 h-6 bg-red-400 rounded"></div>
              <div>
                <p className="font-semibold text-gray-800">20-39</p>
                <p className="text-xs text-gray-600">Poor</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-6 h-6 bg-red-600 rounded"></div>
              <div>
                <p className="font-semibold text-gray-800">0-19</p>
                <p className="text-xs text-gray-600">Critical</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Detail Modal */}
      {showDetailModal && selectedIndustryDetail && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-2xl w-full max-h-96 overflow-y-auto">
            <div className="bg-gradient-to-r from-blue-600 to-green-600 text-white p-6 sticky top-0">
              <h2 className="text-2xl font-bold">{selectedIndustryDetail.name}</h2>
              <p className="text-blue-100 mt-1">{selectedIndustryDetail.sector}</p>
            </div>

            <div className="p-6 grid grid-cols-2 gap-6">
              <div>
                <p className="text-sm text-gray-600 font-semibold mb-2">Green Score</p>
                <p className={`text-3xl font-bold ${getGreenScoreColor(selectedIndustryDetail.green_score).split(' ')[1]}`}>
                  {selectedIndustryDetail.green_score}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-600 font-semibold mb-2">Location</p>
                <p className="text-gray-800">{selectedIndustryDetail.location}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600 font-semibold mb-2">District</p>
                <p className="text-gray-800">{selectedIndustryDetail.district || 'N/A'}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600 font-semibold mb-2">Coordinates</p>
                <p className="text-gray-800">
                  {selectedIndustryDetail.latitude?.toFixed(4)}, {selectedIndustryDetail.longitude?.toFixed(4)}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-600 font-semibold mb-2">Emissions Level</p>
                <p className="text-gray-800">{selectedIndustryDetail.emissions_level || 'N/A'}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600 font-semibold mb-2">Violations</p>
                <p className="text-gray-800">{selectedIndustryDetail.violations || 0}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600 font-semibold mb-2">Water Pollution Risk</p>
                <p className="text-gray-800">{selectedIndustryDetail.water_pollution_risk || 'N/A'}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600 font-semibold mb-2">Disease Risk Score</p>
                <p className="text-gray-800">{selectedIndustryDetail.disease_risk_score || 'N/A'}</p>
              </div>
            </div>

            <div className="bg-gray-50 px-6 py-4 flex gap-3 justify-end border-t">
              <button
                onClick={() => generatePDF(selectedIndustryDetail)}
                className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded font-semibold"
              >
                ↓ Export PDF
              </button>
              <button
                onClick={() => {
                  handleViewOnMap(selectedIndustryDetail);
                  setShowDetailModal(false);
                }}
                className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded font-semibold"
              >
                📍 View on Map
              </button>
              <button
                onClick={() => setShowDetailModal(false)}
                className="bg-gray-400 hover:bg-gray-500 text-white px-4 py-2 rounded font-semibold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default IndustryView;
