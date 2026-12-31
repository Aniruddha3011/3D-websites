"use client";

import { useEffect, useRef, useState } from "react";
import { BIKES, FINISHES, formatINR } from "@/lib/bikes";
import { cartStore, CartItem } from "@/lib/store";
import { getLenis, scrollTo } from "@/lib/scroll";
import Headline from "@/components/ui/Headline";
import Odometer from "@/components/ui/Odometer";
import { Button, IconButton } from "@/components/ui/Button";
import "./Cart.css";

export default function Cart() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [items, setItems] = useState<CartItem[]>([]);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const sync = () => {
      const s = cartStore.get();
      setItems([...s.items]);
      setOpen(s.open);
    };
    sync();
    return cartStore.subscribe(sync);
  }, []);

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    const lenis = getLenis();
    if (open) {
      if (!dlg.open) dlg.showModal();
      lenis?.stop();
    } else {
      if (dlg.open) dlg.close();
      lenis?.start();
    }
  }, [open]);

  const close = () => cartStore.setOpen(false);
  const total = items.reduce((s, i) => s + i.price, 0);

  return (
    <dialog
      ref={dialogRef}
      className="cart-dialog"
      aria-label="Shopping cart"
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) close();
      }}
    >
      <div className="cart-head">
        <Headline text="Your garage" as="h2" className="cart-title" active={open} />
        <IconButton job="close" dark ariaLabel="Close cart" onClick={close}>
          ✕
        </IconButton>
      </div>

      {items.length === 0 ? (
        <div className="cart-empty">
          <p>Nothing here yet. Pick a bike, choose its finish and add it.</p>
          <Button
            label="Browse bikes"
            variant="orange"
            onClick={() => {
              close();
              scrollTo("showroom", { duration: 1.1 });
            }}
          />
        </div>
      ) : (
        <>
          <div className="cart-items">
            {items.map((item, idx) => {
              const bike = BIKES.find((b) => b.id === item.bikeId);
              const finish = FINISHES.find((f) => f.id === item.finishId);
              return (
                <div key={`${item.bikeId}-${item.finishId}`} className="cart-item">
                  {bike && <img src={bike.photo} alt={bike.name} className="cart-item-img" />}
                  <div>
                    <div className="cart-item-name">{item.name}</div>
                    <div className="cart-item-meta">
                      <span
                        className="cart-item-dot"
                        style={{ backgroundColor: finish?.hex ?? "#ff6600" }}
                      />
                      <span>{finish?.label ?? item.finishId}</span>
                    </div>
                    <div className="cart-item-foot">
                      <span className="cart-item-price">{formatINR(item.price)}</span>
                      <div className="cart-item-actions">
                        <button
                          type="button"
                          onClick={() => {
                            close();
                            window.dispatchEvent(
                              new CustomEvent("ktm:open-bike", { detail: { bikeId: item.bikeId } })
                            );
                          }}
                        >
                          Edit
                        </button>
                        <button type="button" onClick={() => cartStore.remove(idx)}>
                          Remove
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="cart-foot">
            <div className="cart-total-row">
              <span className="cart-total-lbl">Estimated total</span>
              <span className="cart-total-val">
                <Odometer value={formatINR(total)} />
              </span>
            </div>
            <Button
              label="Book showroom visit"
              variant="orange"
              halo
              onClick={() => {
                close();
                scrollTo("footer", { duration: 1.2 });
              }}
            />
          </div>
        </>
      )}
    </dialog>
  );
}
