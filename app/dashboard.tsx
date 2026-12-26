"use client";

import { useEffect, useMemo, useState } from "react";
import { nextReloadAt } from "@/lib/reload-schedule";
import type { ShipStatus } from "@/lib/status";

const POLL_MS = 30_000;
const fmt = (n: number) => n.toLocaleString("en-US");
const pad = (n: number) => String(n).padStart(2, "0");

function countdownLabel(deadline: string, now: number): string {
  const ms = Date.parse(deadline) - now;
  if (!Number.isFinite(ms) || ms <= 0) return "Deadline passed";
  const secsTotal = Math.floor(ms / 1000);
  const days = Math.floor(secsTotal / 86400);
  const hours = Math.floor((secsTotal % 86400) / 3600);
  const mins = Math.floor((secsTotal % 3600) / 60);
  const secs = secsTotal % 60;
  return `${days}d ${pad(hours)}h ${pad(mins)}m ${pad(secs)}s`;
}

function deadlineLabel(deadline: string): string {
  const date = new Date(deadline);
  if (Number.isNaN(date.getTime())) return "";
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Chicago",
    weekday: "long",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZoneName: "short",
  }).formatToParts(date);
  const value = (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value ?? "";
  return `${value("weekday")}, ${value("month")} ${value("day")} at ${value("hour")}:${value("minute")} ${value("dayPeriod")} ${value("timeZoneName")}`;
}

export default function Dashboard({ initial }: { initial: ShipStatus | null }) {
  const [status, setStatus] = useState<ShipStatus | null>(initial);
  const [now, setNow] = useState<number>(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    let timer = 0;
    const schedule = () => {
      const target = nextReloadAt(Date.now());
      const delay = Math.max(250, target - Date.now());
      timer = window.setTimeout(() => {
        if (Date.now() >= target) {
          window.location.reload();
          return;
        }
        schedule();
      }, delay);
    };
    schedule();
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function refresh() {
      try {
        const response = await fetch("/api/status", { cache: "no-store" });
        if (!response.ok) return;
        const next = (await response.json()) as ShipStatus;
        if (!cancelled && typeof next.itemsLeft === "number" && Array.isArray(next.topCategories)) {
          setStatus(next);
        }
      } catch {
        // Keep the last good values and retry on the next tick.
      }
    }

    if (!initial) {
      void refresh();
    }

    const id = window.setInterval(() => {
      void refresh();
    }, POLL_MS);

    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, [initial]);

  const categories = useMemo(() => {
    const list = [...(status?.topCategories ?? [])];
    list.sort((a, b) => b.left - a.left || a.name.localeCompare(b.name));
    return list.slice(0, 4);
  }, [status]);

  const maxLeft = Math.max(1, ...categories.map((category) => category.left));
  const deadline = status?.deadline?.trim() || null;
  const showCountdown = Boolean(deadline && Number.isFinite(Date.parse(deadline)));
  const clock = showCountdown && deadline ? countdownLabel(deadline, now) : "";
  const deadlineText = showCountdown && deadline ? deadlineLabel(deadline) : "";

  return (
    <main className="shell">
      <section className={showCountdown ? "hero" : "hero no-deadline"}>
        <div>
          <div className="eyebrow">Items left to ship</div>
          <div className="hero-number">{status ? fmt(status.itemsLeft) : "—"}</div>
        </div>
        {showCountdown ? (
          <div>
            <div className="eyebrow">Time left to ship</div>
            <div className="hero-clock">{clock}</div>
            <div className="hero-sub">{deadlineText}</div>
          </div>
        ) : null}
      </section>

      <section className="categories">
        <h2>Top 4 categories left to ship</h2>
        <div className="chart-card">
          {categories.map((category, index) => (
            <div className="bar-row" key={category.name}>
              <div className="bar-label" title={category.name}>
                {category.name}
              </div>
              <div className="bar-track" aria-hidden="true">
                <div
                  className={index === 0 ? "bar-fill" : "bar-fill rest"}
                  style={{ width: `${Math.max(0, (category.left / maxLeft) * 100)}%` }}
                />
              </div>
              <div className="bar-value">{fmt(category.left)} items</div>
            </div>
          ))}
        </div>
        <p className="caption">
          Site Flow Shipped Items as of {status?.asOf ?? "Monday, Dec 21, 2026 at 11:22 AM CST"}.
        </p>
      </section>
    </main>
  );
}
