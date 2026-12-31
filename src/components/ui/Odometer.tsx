"use client";

import { useMemo } from "react";
import "./Odometer.css";

interface OdometerProps {
  value: string | number;
  className?: string;
}

const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

export default function Odometer({ value, className = "" }: OdometerProps) {
  const chars = useMemo(() => String(value).split(""), [value]);

  return (
    <span className={`odometer ${className}`} aria-label={String(value)}>
      {chars.map((ch, idx) => {
        const num = Number(ch);
        if (ch >= "0" && ch <= "9" && !Number.isNaN(num)) {
          return (
            <span key={idx} className="odometer-digit-wrap" aria-hidden="true">
              <span
                className="odometer-drum"
                style={{ transform: `translateY(-${num * 10}%)` }}
              >
                {DIGITS.map((d) => (
                  <span key={d}>{d}</span>
                ))}
              </span>
            </span>
          );
        }
        return (
          <span key={idx} className="odometer-static" aria-hidden="true">
            {ch}
          </span>
        );
      })}
    </span>
  );
}
