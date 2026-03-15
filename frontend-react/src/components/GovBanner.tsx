import React from 'react';

export function GovBanner() {
  return (
    <div className="gov-banner-wrap">
      <div className="gov-banner">
        <div className="gov-banner-left">
          <img src="/cecb-logo.svg?v=20260314" alt="CECB" className="gov-seal-image" />
          <div>
            <div className="gov-title-main">
              Government of Chhattisgarh
            </div>
            <div className="gov-title-sub">
              Chhattisgarh Environment Conservation Board
            </div>
          </div>
        </div>
        <div className="gov-banner-links">
          <span>Screen Reader Access</span>
          <span>|</span>
          <span>Skip to Main Content</span>
          <span>|</span>
          <span className="gov-font-size-controls">A- A A+</span>
          <span>|</span>
          <select className="gov-banner-lang" defaultValue="English">
            <option>English</option>
            <option>हिन्दी</option>
          </select>
        </div>
      </div>
      <div className="gov-corner-logo" aria-hidden="true">
        <img src="/cecb-logo.svg?v=20260314" alt="" />
      </div>
    </div>
  );
}
