"use client";

import { scrollTo } from "@/lib/scroll";
import Headline from "@/components/ui/Headline";
import Paragraph from "@/components/ui/Paragraph";
import { Button } from "@/components/ui/Button";
import "./Trade.css";

export default function Trade() {
  return (
    <section id="trade" className="trade-section" aria-label="Buy or sell a KTM">
      <div className="trade-pane trade-pane--sell">
        <img
          src="/assets/trade/trade-sell.jpg"
          alt="KTM 1290 Super Duke studio profile"
          className="trade-bg"
          loading="lazy"
        />
        <div className="trade-scrim" aria-hidden="true" />
        <div className="trade-content">
          <Headline text="Want to sell your bike?" as="h2" className="trade-title" />
          <Paragraph
            text="Get an instant valuation and trade in towards your next KTM."
            className="trade-sub"
          />
          <div>
            <Button label="Sell now" variant="dark" onClick={() => scrollTo("footer", { duration: 1.1 })} />
          </div>
        </div>
      </div>

      <div className="trade-pane trade-pane--buy">
        <img
          src="/assets/trade/trade-buy.jpg"
          alt="KTM 1290 R motorcycle"
          className="trade-bg"
          loading="lazy"
        />
        <div className="trade-scrim" aria-hidden="true" />
        <div className="trade-content">
          <Headline text="Looking for a bike?" as="h2" className="trade-title" />
          <Paragraph
            text="Browse our full KTM range and find the one that fits your ride."
            className="trade-sub"
          />
          <div>
            <Button label="Find a bike" variant="orange" onClick={() => scrollTo("showroom", { duration: 1.1 })} />
          </div>
        </div>
      </div>
    </section>
  );
}
