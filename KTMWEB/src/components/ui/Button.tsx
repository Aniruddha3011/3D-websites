"use client";

import { useRef, useState } from "react";
import RollingLabel from "./RollingLabel";
import { isTouchDevice, prefersReducedMotion } from "@/lib/sleep";
import "./Button.css";

interface ButtonProps {
  label: string;
  variant?: "orange" | "outline" | "dark";
  halo?: boolean;
  arrowDir?: "right" | "up-right" | "left";
  onClick?: () => void;
  className?: string;
  type?: "button" | "submit" | "reset";
  ariaLabel?: string;
}

export function Button({
  label,
  variant = "orange",
  halo = false,
  arrowDir = "right",
  onClick,
  className = "",
  type = "button",
  ariaLabel,
}: ButtonProps) {
  const btnRef = useRef<HTMLButtonElement>(null);
  const wheelRef = useRef<HTMLSpanElement>(null);
  const [ripple, setRipple] = useState<{ x: number; y: number; id: number } | null>(null);

  const handleMouseMove = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (isTouchDevice() || prefersReducedMotion()) return;
    const btn = btnRef.current;
    if (!btn) return;
    const rect = btn.getBoundingClientRect();
    const dx = e.clientX - (rect.left + rect.width / 2);
    const dy = e.clientY - (rect.top + rect.height / 2);
    const mx = Math.max(-9, Math.min(9, dx * 0.22));
    const my = Math.max(-9, Math.min(9, dy * 0.22));
    btn.style.transform = `translate(${mx.toFixed(1)}px, ${my.toFixed(1)}px)`;
    if (wheelRef.current) {
      wheelRef.current.style.transform = `translate(${(mx * 0.35).toFixed(1)}px, ${(my * 0.35).toFixed(1)}px)`;
    }
  };

  const handleMouseLeave = () => {
    if (btnRef.current) btnRef.current.style.transform = "";
    if (wheelRef.current) wheelRef.current.style.transform = "";
  };

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    const btn = btnRef.current;
    if (btn && !prefersReducedMotion()) {
      const rect = btn.getBoundingClientRect();
      setRipple({
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
        id: Date.now(),
      });
    }
    onClick?.();
  };

  const arrowChar = arrowDir === "up-right" ? "↗" : arrowDir === "left" ? "←" : "→";

  return (
    <button
      ref={btnRef}
      type={type}
      aria-label={ariaLabel ?? label}
      onClick={handleClick}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={`ktm-btn ktm-btn--${variant} rolling-trigger ${halo ? "ktm-btn-halo" : ""} ${className}`}
    >
      <span className="ktm-btn-flood" aria-hidden="true" />
      <span className="ktm-btn-label">
        <RollingLabel text={label} />
      </span>
      <span ref={wheelRef} className="ktm-btn-wheel" aria-hidden="true">
        <span className="ktm-btn-arrow ktm-btn-arrow--curr">{arrowChar}</span>
        <span className="ktm-btn-arrow ktm-btn-arrow--next">{arrowChar}</span>
      </span>
      {ripple && (
        <span
          key={ripple.id}
          className="ktm-btn-ripple"
          style={{ left: ripple.x, top: ripple.y }}
          onAnimationEnd={() => setRipple(null)}
        />
      )}
    </button>
  );
}

interface IconButtonProps {
  job: "prev" | "next" | "close" | "pause";
  dark?: boolean;
  onClick?: () => void;
  ariaLabel: string;
  className?: string;
  children: React.ReactNode;
}

export function IconButton({
  job,
  dark = false,
  onClick,
  ariaLabel,
  className = "",
  children,
}: IconButtonProps) {
  return (
    <button
      type="button"
      aria-label={ariaLabel}
      onClick={onClick}
      className={`ktm-icon-btn ktm-icon-btn--${job} ${dark ? "ktm-icon-btn--dark" : ""} ${className}`}
    >
      <span className="ktm-icon-btn-fill" aria-hidden="true" />
      {children}
    </button>
  );
}
