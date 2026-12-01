"use client";

import { useState } from "react";
import { formatMoney, formatMoneyShort, sum } from "@/lib/money";
import type { Paise } from "@/types/domain";

export interface ChartPoint {
  key: string;
  label: string;
  fullLabel: string;
  /** One value per series, stacked from the bottom. */
  values: Paise[];
}

export interface ChartSeries {
  name: string;
  color: string;
}

/** Round the axis up to a tidy step so the bars use the height. */
function niceMax(value: number) {
  if (value <= 0) return 10_000_00;
  const power = 10 ** Math.floor(Math.log10(value));
  return [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].map((s) => s * power).find((n) => n >= value)!;
}

export function BarChart({
  caption,
  data,
  series,
  currentKey,
}: {
  caption: string;
  data: ChartPoint[];
  series: ChartSeries[];
  currentKey: string;
}) {
  const [active, setActive] = useState<number | null>(null);
  const max = niceMax(Math.max(...data.map((d) => sum(d.values))));
  const ticks = [max, max / 2, 0];
  const current = data.findIndex((d) => d.key === currentKey);

  const describe = (point: ChartPoint) =>
    series.length === 1
      ? formatMoney(point.values[0])
      : series.map((s, i) => `${s.name} ${formatMoney(point.values[i])}`).join(", ");

  return (
    <figure>
      {series.length > 1 && (
        <ul className="mb-4 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-2">
          {series.map((s) => (
            <li key={s.name} className="flex items-center gap-1.5">
              <span aria-hidden className={`size-2.5 rounded-sm ${s.color}`} />
              {s.name}
            </li>
          ))}
        </ul>
      )}
      <div className="flex gap-3 pt-9">
        <div aria-hidden className="flex h-52 flex-col justify-between text-right text-xs text-ink-3 tabular-nums">
          {ticks.map((tick) => (
            <span key={tick} className="h-0 -translate-y-2">
              {formatMoneyShort(tick)}
            </span>
          ))}
        </div>
        <div className="min-w-0 flex-1">
          <div className="relative h-52" onPointerLeave={() => setActive(null)}>
            <div aria-hidden className="absolute inset-0 flex flex-col justify-between">
              {ticks.map((tick) => (
                <span key={tick} className={`h-px ${tick === 0 ? "bg-line-strong" : "bg-line"}`} />
              ))}
            </div>
            <ul className="relative flex h-full items-stretch">
              {data.map((point, i) => {
                const total = sum(point.values);
                const height = (total / max) * 100;
                const shown = active === i || (active === null && i === current);
                // Keep the tooltip inside the chart at both ends.
                const align = i === 0 ? "left-0" : i === data.length - 1 ? "right-0" : "";
                return (
                  <li key={point.key} className="flex flex-1">
                    <button
                      type="button"
                      aria-label={`${point.fullLabel}: ${describe(point)}`}
                      onPointerEnter={() => setActive(i)}
                      onFocus={() => setActive(i)}
                      onBlur={() => setActive(null)}
                      onClick={() => setActive(i)}
                      className="relative flex flex-1 !cursor-default flex-col items-center justify-end"
                    >
                      {shown && (
                        <span
                          aria-hidden
                          className={`pointer-events-none absolute z-10 rounded-md bg-ink px-2.5 py-1.5 text-left text-xs whitespace-nowrap text-white tabular-nums ${align}`}
                          style={{ bottom: `calc(${height}% + 6px)` }}
                        >
                          <span className="font-medium">{formatMoney(total)}</span>
                          {series.length > 1 &&
                            point.values[1] > 0 &&
                            series.map((s, n) => (
                              <span key={s.name} className="block text-white/80">
                                {s.name}: {formatMoney(point.values[n])}
                              </span>
                            ))}
                        </span>
                      )}
                      <span
                        aria-hidden
                        className={`flex w-[56%] max-w-10 flex-col-reverse gap-0.5 transition-opacity duration-200 ${
                          active !== null && active !== i ? "opacity-45" : ""
                        }`}
                        style={{ height: `${height}%` }}
                      >
                        {point.values.map(
                          (value, n) =>
                            value > 0 && (
                              <span
                                key={series[n].name}
                                className={`min-h-0 basis-0 last:rounded-t-[4px] ${series[n].color}`}
                                style={{ flexGrow: value }}
                              />
                            ),
                        )}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
          <div aria-hidden className="mt-2 flex text-xs">
            {data.map((point) => (
              <span
                key={point.key}
                className={`flex-1 text-center ${point.key === currentKey ? "font-medium text-ink" : "text-ink-3"}`}
              >
                {point.label}
              </span>
            ))}
          </div>
        </div>
      </div>

      <details className="mt-3 text-sm">
        <summary className="w-fit text-ink-3 transition-colors hover:text-ink">View as a table</summary>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full">
            <caption className="sr-only">{caption}</caption>
            <thead>
              <tr className="text-left text-ink-3">
                <th scope="col" className="py-1.5 font-medium">Month</th>
                {series.map((s) => (
                  <th key={s.name} scope="col" className="py-1.5 pl-3 text-right font-medium">
                    {s.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.map((point) => (
                <tr key={point.key} className="border-t border-line">
                  <th scope="row" className="py-1.5 text-left font-normal">{point.fullLabel}</th>
                  {point.values.map((value, n) => (
                    <td key={series[n].name} className="py-1.5 pl-3 text-right tabular-nums">
                      {formatMoney(value)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  );
}
