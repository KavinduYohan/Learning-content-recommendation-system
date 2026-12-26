import React from "react";
import { FaGraduationCap } from "react-icons/fa";
import "../Auth.css";

// Four subject lines running through levels 2 to 4 and meeting at the degree.
const LINES = [
  { id: "cmis", d: "M40 60 H190 L250 120 H330 L430 220 H540", stops: [[80, 60], [150, 60], [270, 120], [310, 120]] },
  { id: "eltn", d: "M40 150 H150 L190 190 H330 L360 220 H540", stops: [[80, 150], [130, 150], [220, 190], [290, 190]] },
  { id: "math", d: "M40 290 H150 L190 250 H330 L360 220 H540", stops: [[80, 290], [130, 290], [220, 250], [290, 250]] },
  { id: "imgt", d: "M40 380 H190 L250 320 H330 L430 220 H540", stops: [[110, 380], [290, 320]] },
];

function AuthLayout({ title, lead, children, footer }) {
  return (
    <div className="auth">
      <aside className="auth-side">
        <div className="auth-brand">
          <FaGraduationCap aria-hidden="true" />
          <span>EduPath Academic</span>
        </div>
        <svg className="auth-map" viewBox="20 30 560 380" aria-hidden="true">
          {LINES.map((line) => (
            <g key={line.id} className={`auth-line ${line.id}`}>
              <path d={line.d} pathLength="1" />
              {line.stops.map(([x, y]) => (
                <circle key={`${x}-${y}`} cx={x} cy={y} r="8" />
              ))}
            </g>
          ))}
          <circle className="auth-terminus" cx="540" cy="220" r="20" />
        </svg>
        <p className="auth-pitch">See where you are in your degree, and what to study next.</p>
      </aside>

      <main className="auth-main">
        <div className="auth-panel">
          <h1 className="page-title">{title}</h1>
          <p className="page-lead">{lead}</p>
          {children}
          <p className="auth-footer">{footer}</p>
        </div>
      </main>
    </div>
  );
}

export default AuthLayout;
