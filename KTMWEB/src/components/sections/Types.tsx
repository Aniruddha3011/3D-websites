"use client";

import { useRef, useState } from "react";
import { BIKES } from "@/lib/bikes";
import { Button } from "@/components/ui/Button";
import { isTouchDevice } from "@/lib/sleep";
import "./Types.css";

interface DoorDef {
  id: string;
  name: string;
  line: string;
  models: string[];
}

const DOORS: DoorDef[] = [
  {
    id: "adventure",
    name: "Adventure",
    line: "Leave the road whenever it suits you.",
    models: ["ktm-390-enduro-r", "ktm-1290-super-adventure-s"],
  },
  {
    id: "naked",
    name: "Naked",
    line: "No fairing. Nothing between you and the torque.",
    models: ["ktm-1390-super-duke-r"],
  },
  {
    id: "enduro",
    name: "Enduro",
    line: "Rocks, roots and mud, and light enough to enjoy them.",
    models: ["ktm-350-exc-f", "ktm-390-enduro-r"],
  },
  {
    id: "street",
    name: "Street",
    line: "Weekday commute, weekend corners.",
    models: ["ktm-rc-390"],
  },
  {
    id: "touring",
    name: "Touring",
    line: "Big tank, tall screen, all day in the saddle.",
    models: ["ktm-1290-super-adventure-s"],
  },
];

export default function Types() {
  const [openIdx, setOpenIdx] = useState(2); // Enduro open by default (matches screenshot 08-types.png)
  const [activeModelByDoor, setActiveModelByDoor] = useState<Record<string, string>>({
    adventure: "ktm-390-enduro-r",
    naked: "ktm-1390-super-duke-r",
    enduro: "ktm-350-exc-f",
    street: "ktm-rc-390",
    touring: "ktm-1290-super-adventure-s",
  });

  const hoverTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleEnter = (idx: number) => {
    if (isTouchDevice()) return;
    if (hoverTimer.current) clearTimeout(hoverTimer.current);
    hoverTimer.current = setTimeout(() => setOpenIdx(idx), 90);
  };

  const handleLeave = () => {
    if (hoverTimer.current) clearTimeout(hoverTimer.current);
  };

  const openBike = (bikeId: string) => {
    window.dispatchEvent(new CustomEvent("ktm:open-bike", { detail: { bikeId } }));
  };

  return (
    <section id="types" className="types-section" aria-label="Motorcycle types">
      <div className="types-row">
        {DOORS.map((door, idx) => {
          const isOpen = openIdx === idx;
          const activeModelId = activeModelByDoor[door.id] || door.models[0];
          const activeBike = BIKES.find((b) => b.id === activeModelId) || BIKES[0];

          return (
            <article
              key={door.id}
              className={`type-door ${isOpen ? "is-open" : ""}`}
              onMouseEnter={() => handleEnter(idx)}
              onMouseLeave={handleLeave}
              onClick={() => setOpenIdx(idx)}
            >
              <div className="type-door-inner">
                <h2 className="type-door-title">{door.name}</h2>

                <div className="type-door-body">
                  {isOpen && (
                    <div className="type-door-info">
                      <p className="type-door-desc">{door.line}</p>

                      <div className="type-models">
                        {door.models.map((mid) => {
                          const mb = BIKES.find((b) => b.id === mid);
                          if (!mb) return null;
                          const isModelActive = mid === activeModelId;
                          return (
                            <button
                              key={mid}
                              type="button"
                              className={`type-model-btn ${isModelActive ? "is-active" : ""}`}
                              onClick={(e) => {
                                e.stopPropagation();
                                setActiveModelByDoor((prev) => ({ ...prev, [door.id]: mid }));
                              }}
                            >
                              <span className="type-model-name">{mb.name}</span>
                              <span className="type-model-price">{mb.priceLabel}</span>
                            </button>
                          );
                        })}
                      </div>

                      <div>
                        <Button
                          label="Configure"
                          variant="dark"
                          onClick={() => openBike(activeBike.id)}
                        />
                      </div>
                    </div>
                  )}

                  <div className="type-bike-stage">
                    <img
                      src={activeBike.photo}
                      alt={activeBike.name}
                      className="type-bike-img"
                      loading="lazy"
                    />
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
