import React, { useState } from 'react';

const FAQs = () => {
  const [expandedIndex, setExpandedIndex] = useState(null);

  const faqs = [
    {
      category: "Heatmap & Visualization",
      items: [
        {
          q: "What do the colors on the heatmap represent?",
          a: "The heatmap uses a color gradient to show pollution intensity: Blue (low/clean), Green (moderate), Yellow (elevated), Orange (high), and Red (critical). Darker red indicates the most polluted areas."
        },
        {
          q: "How is the heatmap generated?",
          a: "The heatmap uses Kriging interpolation with a 60×60 grid over Chhattisgarh state. This creates 3600 interpolation points for smooth, accurate pollution zone coverage across the entire state."
        },
        {
          q: "Can I zoom and pan on the map?",
          a: "Yes! Use your mouse to zoom (scroll wheel), pan (click and drag), and click on markers to get detailed information about specific locations."
        },
        {
          q: "What do the district boundaries show?",
          a: "The district boundaries display all 28 administrative districts of Chhattisgarh with accurate geographic coordinates. Each district is color-coded and shows aggregate pollution metrics."
        }
      ]
    },
    {
      category: "AI Copilot",
      items: [
        {
          q: "How do I use the AI Copilot?",
          a: "Type your question in the Copilot input field and press Enter. Example queries: 'Shutdown top 3 polluters', 'Reduce NTPC emissions by 50%', 'Close all thermal power plants'. The AI will calculate the impact on air quality."
        },
        {
          q: "What can the Copilot predict?",
          a: "The Copilot performs 'what-if' analysis on industrial emissions. It can predict AQI changes based on: shutdowns, emission reductions, closure of specific industries, or region-specific interventions. It generates 7-day impact forecasts."
        },
        {
          q: "What are example Copilot queries?",
          a: "Try: 'What if we shutdown NTPC?', 'Reduce Raipur industries by 30%', 'Close all cement plants', 'Impact of 50% emission reduction', 'If we shutdown top 5 polluters what happens to AQI?'"
        },
        {
          q: "How accurate are the predictions?",
          a: "The Copilot uses linear regression models trained on historical pollution data and industry emission patterns. Predictions are reasonable for policy analysis but should be validated with domain experts."
        }
      ]
    },
    {
      category: "Industry Green Score",
      items: [
        {
          q: "What does the Green Score mean?",
          a: "Green Score (0-100) indicates environmental compliance: 80-100 (Excellent), 60-79 (Good), 40-59 (Moderate), 20-39 (Poor), 0-19 (Critical). It combines multiple factors: emissions, noise violations, water pollution, and worker health incidents."
        },
        {
          q: "How can I view an industry on the map?",
          a: "Click the 'View on Map' button next to any industry in the table. The map will automatically zoom to that industry's location and highlight it with surrounding pollution data (noise, AQI, water quality)."
        },
        {
          q: "What information shows for each industry?",
          a: "Name, location, sector, emission levels, noise violations, green score, proximity to water bodies, and nearby air/noise stations. Click an industry marker on the map for a detailed info panel."
        },
        {
          q: "How are industries ranked?",
          a: "Industries are ranked by Green Score (lowest first = most problematic). You can sort by emissions, violations, or proximity to residential areas."
        }
      ]
    },
    {
      category: "Air Quality & Noise",
      items: [
        {
          q: "What do the air quality categories mean?",
          a: "AQI 0-50: Good (Green), 51-100: Satisfactory (Yellow), 101-200: Moderately Polluted (Orange), 201-300: Poor (Red), 301+: Severe (Dark Red). Check your local AQI category to understand pollution levels."
        },
        {
          q: "How are noise levels classified?",
          a: "Noise levels: <50dB (Quiet), 50-60dB (Normal), 60-80dB (Loud), >80dB (Very Loud/Harmful). We have 36 noise monitoring stations across 20 districts in Chhattisgarh."
        },
        {
          q: "Why are some areas showing high pollution?",
          a: "High pollution areas likely have industrial clusters, thermal power plants, traffic congestion, or agricultural burning. Check the industry scores and heatmap to identify pollution sources."
        },
        {
          q: "Can I compare pollution between districts?",
          a: "Yes! Use the District Analytics tab to see aggregated metrics: average AQI, noise levels, top polluters, and pollution trends for each district."
        }
      ]
    },
    {
      category: "Data & Accuracy",
      items: [
        {
          q: "Where does the data come from?",
          a: "Data sources: CPCB (Central Pollution Control Board) for air quality, MOSDAC satellites for aerosol optical depth, weather APIs for temperature/humidity, official industry registries, and on-ground noise monitoring stations."
        },
        {
          q: "How often is the data updated?",
          a: "Air quality and noise data update daily or near real-time from CPCB. Satellite data updates every 1-3 days. Industry data updates monthly. Check timestamps on each data widget."
        },
        {
          q: "Are there any duplicate monitoring locations?",
          a: "No. All 123 monitoring locations (39 air, 36 noise, 33 industries, 15 water) have unique coordinates verified at 4-decimal precision. Each location represents a distinct geographic point."
        },
        {
          q: "How precise are the boundaries?",
          a: "All 28 district boundaries are mapped using accurate geographic coordinates. The boundaries represent true administrative divisions of Chhattisgarh state with high precision."
        }
      ]
    },
    {
      category: "Geospatial Fusion",
      items: [
        {
          q: "What is Geospatial Fusion?",
          a: "Geospatial Fusion combines multiple data sources (air, noise, water, industries, weather, satellites) at the same geographic location using kernel density estimation. This creates comprehensive pollution profiles at each point."
        },
        {
          q: "How does distance-based analysis work?",
          a: "The system calculates distances between industries and residential areas, schools, hospitals. Industries near sensitive areas (within 5km) get additional proximity penalties in their green score."
        },
        {
          q: "Can I see sources and receptors separately?",
          a: "Yes! The heatmaps show both. Industry heatmap shows emission sources, while the main pollution heatmap shows combined impacts (receptors). Compare them to understand source-receptor relationships."
        }
      ]
    },
    {
      category: "Troubleshooting",
      items: [
        {
          q: "Why is the map not loading?",
          a: "Check your internet connection, browser compatibility (use Chrome/Firefox), and ensure JavaScript is enabled. Try refreshing the page or clearing browser cache."
        },
        {
          q: "Why are some districts not showing data?",
          a: "All 28 districts have monitoring coverage. If no stations appear nearby, zoom in on the district. Data might be aggregated at the district level rather than individual stations."
        },
        {
          q: "Can I export the data?",
          a: "Currently, you can take screenshots or inspect element data. Full export functionality is being added. Meanwhile, contact admin@chhattisgarh-pollution.in for raw data access."
        },
        {
          q: "Who should I contact for issues?",
          a: "Report bugs, data issues, or feature requests to: support@chhattisgarh-pollution.in or visit our GitHub: github.com/chhattisgarh-pollution-tracker"
        }
      ]
    }
  ];

  const toggleExpand = (index) => {
    setExpandedIndex(expandedIndex === index ? null : index);
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50 to-green-50 p-8">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-gray-800 mb-4">
            Frequently Asked Questions
          </h1>
          <p className="text-lg text-gray-600">
            Learn how to use our Chhattisgarh Pollution Tracker with comprehensive guides and quick answers
          </p>
        </div>

        {/* FAQ Categories */}
        <div className="space-y-8">
          {faqs.map((category, catIndex) => (
            <div key={catIndex} className="bg-white rounded-lg shadow-md overflow-hidden">
              {/* Category Header */}
              <div className="bg-gradient-to-r from-blue-600 to-blue-700 px-6 py-4">
                <h2 className="text-2xl font-bold text-white">
                  {category.category}
                </h2>
              </div>

              {/* FAQ Items */}
              <div className="divide-y divide-gray-200">
                {category.items.map((item, itemIndex) => {
                  const globalIndex = catIndex * 100 + itemIndex;
                  const isExpanded = expandedIndex === globalIndex;

                  return (
                    <div key={itemIndex} className="hover:bg-gray-50 transition-colors">
                      <button
                        onClick={() => toggleExpand(globalIndex)}
                        className="w-full px-6 py-4 text-left flex items-center justify-between focus:outline-none"
                      >
                        <h3 className="text-lg font-semibold text-gray-800">
                          {item.q}
                        </h3>
                        <span
                          className={`text-2xl text-blue-600 transition-transform ${
                            isExpanded ? 'rotate-45' : ''
                          }`}
                        >
                          +
                        </span>
                      </button>

                      {/* Answer */}
                      {isExpanded && (
                        <div className="px-6 py-4 bg-gray-50 border-t border-gray-200">
                          <p className="text-gray-700 leading-relaxed">
                            {item.a}
                          </p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {/* Contact Section */}
        <div className="mt-12 bg-gradient-to-r from-blue-600 to-green-600 rounded-lg shadow-lg p-8 text-white">
          <h3 className="text-2xl font-bold mb-4">Still have questions?</h3>
          <p className="text-lg mb-6">
            Can't find the answer you're looking for? Our support team is here to help!
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <p className="font-semibold text-blue-100 mb-2">📧 Email</p>
              <p className="text-lg">support@chhattisgarh-pollution.in</p>
            </div>
            <div>
              <p className="font-semibold text-blue-100 mb-2">🔗 GitHub</p>
              <p className="text-lg">github.com/chhattisgarh-pollution</p>
            </div>
          </div>
        </div>

        {/* Quick Links */}
        <div className="mt-8 text-center">
          <p className="text-gray-600 mb-4">Quick Navigation:</p>
          <div className="space-y-2">
            <p className="text-sm text-gray-500">
              📍 Use the Map tab to visualize pollution hotspots
            </p>
            <p className="text-sm text-gray-500">
              🏭 Navigate to Industries tab to check facility green scores
            </p>
            <p className="text-sm text-gray-500">
              🤖 Try the AI Copilot with what-if scenario questions
            </p>
            <p className="text-sm text-gray-500">
              📊 View District Analytics for aggregated regional metrics
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default FAQs;
