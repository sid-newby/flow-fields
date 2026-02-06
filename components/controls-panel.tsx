"use client";

import { useState } from "react";

/**
 * Color mode options for particle rendering
 */
export type ColorMode = "velocity" | "position" | "noise" | "monochrome";

/**
 * Props for the ControlsPanel component
 */
export interface ControlsPanelProps {
  particleCount: number;
  setParticleCount: (value: number) => void;
  noiseScale: number;
  setNoiseScale: (value: number) => void;
  flowStrength: number;
  setFlowStrength: (value: number) => void;
  maxSpeed: number;
  setMaxSpeed: (value: number) => void;
  colorMode: ColorMode;
  setColorMode: (value: ColorMode) => void;
  onReset: () => void;
}

/**
 * Color mode options with labels
 */
const COLOR_MODES: { value: ColorMode; label: string }[] = [
  { value: "velocity", label: "Velocity" },
  { value: "position", label: "Position" },
  { value: "noise", label: "Noise" },
  { value: "monochrome", label: "Mono" },
];

/**
 * Slider component for numeric parameters
 */
function Slider({
  label,
  value,
  onChange,
  min,
  max,
  step,
  displayValue,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
  min: number;
  max: number;
  step: number;
  displayValue?: string;
}) {
  return (
    <div className="flex flex-col gap-1">
      <div className="flex justify-between text-xs">
        <span className="text-foreground/80">{label}</span>
        <span className="text-muted font-mono">
          {displayValue ?? value.toFixed(step < 0.01 ? 4 : step < 1 ? 2 : 0)}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="w-full h-1.5 bg-border rounded-full appearance-none cursor-pointer
          [&::-webkit-slider-thumb]:appearance-none
          [&::-webkit-slider-thumb]:w-3
          [&::-webkit-slider-thumb]:h-3
          [&::-webkit-slider-thumb]:rounded-full
          [&::-webkit-slider-thumb]:bg-accent-teal
          [&::-webkit-slider-thumb]:cursor-pointer
          [&::-webkit-slider-thumb]:transition-transform
          [&::-webkit-slider-thumb]:hover:scale-110
          [&::-moz-range-thumb]:w-3
          [&::-moz-range-thumb]:h-3
          [&::-moz-range-thumb]:rounded-full
          [&::-moz-range-thumb]:bg-accent-teal
          [&::-moz-range-thumb]:border-0
          [&::-moz-range-thumb]:cursor-pointer"
      />
    </div>
  );
}

/**
 * Settings/Gear icon for toggle button
 */
function SettingsIcon({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

/**
 * Reset/Refresh icon
 */
function ResetIcon({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" />
      <path d="M21 3v5h-5" />
      <path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16" />
      <path d="M8 16H3v5" />
    </svg>
  );
}

/**
 * ControlsPanel Component
 *
 * A glassmorphism-styled controls panel for adjusting flow field parameters.
 * Positioned in the bottom-right corner with collapse/expand functionality.
 */
export function ControlsPanel({
  particleCount,
  setParticleCount,
  noiseScale,
  setNoiseScale,
  flowStrength,
  setFlowStrength,
  maxSpeed,
  setMaxSpeed,
  colorMode,
  setColorMode,
  onReset,
}: ControlsPanelProps) {
  const [isExpanded, setIsExpanded] = useState(true);

  return (
    <div className="fixed bottom-4 right-4 z-50">
      {/* Toggle Button - Always visible */}
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="absolute -top-2 -right-2 z-10 p-2 rounded-full
          bg-black/80 backdrop-blur-md border border-border
          text-foreground hover:text-accent-teal
          transition-all duration-300 hover:scale-105
          focus:outline-none focus:ring-2 focus:ring-accent-teal focus:ring-offset-2 focus:ring-offset-black"
        aria-label={isExpanded ? "Collapse controls" : "Expand controls"}
      >
        <SettingsIcon
          className={`w-4 h-4 transition-transform duration-300 ${
            isExpanded ? "rotate-90" : ""
          }`}
        />
      </button>

      {/* Panel */}
      <div
        className={`
          bg-black/60 backdrop-blur-xl border border-border rounded-xl
          shadow-2xl transition-all duration-300 ease-out overflow-hidden
          ${isExpanded ? "w-64 opacity-100" : "w-0 h-0 opacity-0 border-0"}
        `}
      >
        <div className={`p-4 ${isExpanded ? "" : "hidden"}`}>
          {/* Header */}
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-medium text-foreground">Controls</h3>
            <button
              onClick={onReset}
              className="p-1.5 rounded-md bg-surface/50 hover:bg-surface
                text-muted hover:text-accent-teal transition-colors
                focus:outline-none focus:ring-2 focus:ring-accent-teal"
              aria-label="Reset particles"
              title="Reset particles"
            >
              <ResetIcon className="w-4 h-4" />
            </button>
          </div>

          {/* Sliders */}
          <div className="space-y-4">
            <Slider
              label="Particles"
              value={particleCount}
              onChange={setParticleCount}
              min={100}
              max={3000}
              step={100}
              displayValue={particleCount.toString()}
            />

            <Slider
              label="Noise Scale"
              value={noiseScale}
              onChange={setNoiseScale}
              min={0.001}
              max={0.02}
              step={0.001}
            />

            <Slider
              label="Flow Strength"
              value={flowStrength}
              onChange={setFlowStrength}
              min={0.01}
              max={0.5}
              step={0.01}
            />

            <Slider
              label="Max Speed"
              value={maxSpeed}
              onChange={setMaxSpeed}
              min={0.5}
              max={5}
              step={0.1}
            />
          </div>

          {/* Color Mode Selector */}
          <div className="mt-4">
            <span className="text-xs text-foreground/80 block mb-2">
              Color Mode
            </span>
            <div className="grid grid-cols-4 gap-1">
              {COLOR_MODES.map(({ value, label }) => (
                <button
                  key={value}
                  onClick={() => setColorMode(value)}
                  className={`
                    px-2 py-1.5 text-xs rounded-md transition-all
                    focus:outline-none focus:ring-2 focus:ring-accent-teal
                    ${
                      colorMode === value
                        ? "bg-accent-teal text-white font-medium"
                        : "bg-surface/50 text-muted hover:bg-surface hover:text-foreground"
                    }
                  `}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ControlsPanel;
