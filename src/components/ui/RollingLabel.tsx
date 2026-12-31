"use client";

import "./RollingLabel.css";

interface RollingLabelProps {
  text: string;
  className?: string;
}

export default function RollingLabel({ text, className = "" }: RollingLabelProps) {
  return (
    <span className={`rolling-label ${className}`} aria-label={text}>
      {Array.from(text).map((ch, i) => (
        <span key={i} className="rolling-char-box" aria-hidden="true">
          <span
            className="rolling-char-track"
            style={{ transitionDelay: `${i * 12}ms` }}
          >
            <span>{ch === " " ? "\u00A0" : ch}</span>
            <span>{ch === " " ? "\u00A0" : ch}</span>
          </span>
        </span>
      ))}
    </span>
  );
}
