"use client";

import { useEffect, useState } from "react";
import { useAdminTheme } from "../AdminThemeContext";

type PaymentsData = {
  chartData: { date: string; credits: number; deployment: number; total: number }[];
  tableData: { method: string; amount: number; count: number; average: number }[];
  gridData?: number[][]; // grid[month][day-1] = amount
  totalAmount: number;
  totalCount: number;
  totalAverage: number;
};

type ProfitsData = {
  creditsRevenue: number;
  subscriptionRevenue: number;
  mrrUsd: number;
  totalRevenue: number;
  creditsCost: number;
  subscriptionCost: number;
  totalCost: number;
  totalProfit: number;
  profitMargin: number;
};

function formatDateLabel(iso: string) {
  const [y, m, d] = iso.split("-");
  return `${y.slice(2)}-${m}-${d}`;
}

function LineChart({
  data,
  maxVal,
  darkMode,
}: {
  data: { date: string; total: number }[];
  maxVal: number;
  darkMode: boolean;
}) {
  const w = 800;
  const h = 280;
  const pad = { top: 20, right: 20, bottom: 40, left: 50 };
  const chartW = w - pad.left - pad.right;
  const chartH = h - pad.top - pad.bottom;

  if (data.length === 0) return null;

  const points = data.map((d, i) => {
    const x = pad.left + (i / Math.max(1, data.length - 1)) * chartW;
    const y = pad.top + chartH - (d.total / Math.max(maxVal, 1)) * chartH;
    return `${x},${y}`;
  });
  const pathD = `M ${points.join(" L ")}`;

  const gridColor = darkMode ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.08)";
  const textColor = darkMode ? "rgba(255,255,255,0.5)" : "rgba(0,0,0,0.5)";
  const lineColor = "#22c55e";

  const yTicks = 5;
  const yLabels = Array.from({ length: yTicks + 1 }, (_, i) => {
    const val = (maxVal * (yTicks - i)) / yTicks;
    return { val, y: pad.top + (i / yTicks) * chartH };
  });

  return (
    <svg width="100%" viewBox={`0 0 ${w} ${h}`} className="overflow-visible">
      {/* Grid lines */}
      {yLabels.slice(1, -1).map(({ y }, i) => (
        <line
          key={i}
          x1={pad.left}
          y1={y}
          x2={w - pad.right}
          y2={y}
          stroke={gridColor}
          strokeWidth={1}
        />
      ))}
      {/* Y-axis labels */}
      {yLabels.map(({ val, y }) => (
        <text
          key={val}
          x={pad.left - 8}
          y={y + 4}
          textAnchor="end"
          fontSize={10}
          fill={textColor}
        >
          {Math.round(val)}
        </text>
      ))}
      {/* Line */}
      <path
        d={pathD}
        fill="none"
        stroke={lineColor}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* X-axis labels */}
      {data.map((d, i) => {
        const x = pad.left + (i / Math.max(1, data.length - 1)) * chartW;
        const show = data.length <= 12 || i % Math.ceil(data.length / 8) === 0;
        return (
          show && (
            <text
              key={d.date}
              x={x}
              y={h - 8}
              textAnchor="middle"
              fontSize={9}
              fill={textColor}
            >
              {formatDateLabel(d.date)}
            </text>
          )
        );
      })}
    </svg>
  );
}

export function ReportsClient() {
  const darkMode = useAdminTheme();
  const [tab, setTab] = useState<"payments" | "profits">("payments");
  const [view, setView] = useState<"chart" | "table">("chart");
  const [range, setRange] = useState("month");
  const [payments, setPayments] = useState<PaymentsData | null>(null);
  const [profits, setProfits] = useState<ProfitsData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    if (tab === "payments") {
      // Table view needs full year for month-day grid
      const fetchRange = view === "table" ? "year" : range;
      fetch(`/api/admin/reports/payments?range=${fetchRange}`)
        .then((r) => r.json())
        .then(setPayments)
        .catch(() => setPayments(null))
        .finally(() => setLoading(false));
    } else {
      fetch(`/api/admin/reports/profits?range=${range}`)
        .then((r) => r.json())
        .then(setProfits)
        .catch(() => setProfits(null))
        .finally(() => setLoading(false));
    }
  }, [tab, range, view]);

  const maxVal = payments?.chartData?.length
    ? Math.max(...payments.chartData.map((d) => d.total), 1) * 1.1
    : 600;

  const tabBase = "text-sm font-medium transition-colors";
  const tabInactive = darkMode
    ? "text-white/60 hover:text-white/80"
    : "text-gray-500 hover:text-gray-700";
  const tabActive = darkMode ? "text-[#60a5fa]" : "!text-[#1a73e8]";

  const chartBg = darkMode ? "bg-[#1e1f24]" : "bg-white";
  const chartBorder = darkMode ? "border-white/10" : "border-gray-200";

  return (
    <div className="space-y-0">
      {/* Report type tabs - like Settings submenu (General, Payments, etc.) */}
      <nav
        className={`reports-nav flex gap-4 border-b pb-3 mb-4 ${
          darkMode ? "border-white/10" : "border-gray-200"
        }`}
      >
        <button
          type="button"
          onClick={() => setTab("payments")}
          data-active={tab === "payments"}
          className={`${tabBase} ${tab === "payments" ? tabActive : tabInactive}`}
        >
          Payments
        </button>
        <button
          type="button"
          onClick={() => setTab("profits")}
          data-active={tab === "profits"}
          className={`${tabBase} ${tab === "profits" ? tabActive : tabInactive}`}
        >
          Profits
        </button>
      </nav>

      {/* Time range + Chart/Table toggle (Payments only) */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex-1 flex justify-center">
          {tab === "payments" && (
            <div
              className={`inline-flex rounded-md border ${
                darkMode ? "border-white/15" : "border-gray-300"
              }`}
            >
              <button
                type="button"
                onClick={() => setView("chart")}
                className={`px-4 py-2 text-sm font-medium rounded-l-md border-r ${
                  darkMode ? "border-white/10" : "border-gray-300"
                } ${
                  view === "chart"
                    ? darkMode
                      ? "bg-white/15 text-white"
                      : "bg-gray-200 text-gray-900"
                    : darkMode
                      ? "bg-transparent text-white/70 hover:bg-white/5"
                      : "bg-white text-gray-700 hover:bg-gray-50"
                }`}
              >
                Chart
              </button>
              <button
                type="button"
                onClick={() => setView("table")}
                className={`px-4 py-2 text-sm font-medium rounded-r-md ${
                  view === "table"
                    ? darkMode
                      ? "bg-white/15 text-white"
                      : "bg-gray-200 text-gray-900"
                    : darkMode
                      ? "bg-transparent text-white/70 hover:bg-white/5"
                      : "bg-white text-gray-700 hover:bg-gray-50"
                }`}
              >
                Table
              </button>
            </div>
          )}
        </div>
        <select
          value={range}
          onChange={(e) => setRange(e.target.value)}
          className={`text-sm py-2 px-3 rounded border ${
            darkMode
              ? "bg-white/5 border-white/15 text-white"
              : "bg-white border-gray-200 text-gray-900"
          }`}
        >
          <option value="month">This month</option>
          <option value="year">This year</option>
        </select>
      </div>

      {loading ? (
        <div
          className={`rounded-lg border p-12 text-center ${chartBg} ${chartBorder}`}
        >
          <span className={darkMode ? "text-white/55" : "text-gray-500"}>
            Loading...
          </span>
        </div>
      ) : tab === "payments" ? (
        <div className={`rounded-lg border ${chartBg} ${chartBorder} overflow-hidden`}>
          {view === "chart" && payments ? (
            <div className="p-6">
              <div
                className={`text-sm mb-4 ${darkMode ? "text-white/55" : "text-gray-500"}`}
              >
                Total: ${payments.totalAmount.toFixed(2)} · {payments.totalCount}{" "}
                transactions
              </div>
              {payments.chartData.length === 0 ? (
                <div
                  className={`h-64 flex items-center justify-center ${
                    darkMode ? "text-white/45" : "text-gray-400"
                  }`}
                >
                  No data for this period
                </div>
              ) : (
                <div className="w-full" style={{ minHeight: 280 }}>
                  <LineChart
                    data={payments.chartData.map((d) => ({ date: d.date, total: d.total }))}
                    maxVal={maxVal}
                    darkMode={darkMode}
                  />
                </div>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto p-6 w-full">
              <table className="w-full min-w-[800px] text-sm table-fixed">
                <thead>
                  <tr
                    className={`text-xs font-medium ${
                      darkMode ? "text-white/55" : "text-gray-500"
                    }`}
                  >
                    <th
                      className={`w-12 px-2 py-3 text-left sticky left-0 z-10 border-r ${
                        darkMode
                          ? "bg-[#1e1f24] border-white/10"
                          : "bg-white border-gray-200"
                      }`}
                    >
                      Day
                    </th>
                    <th className="px-2 py-3 text-right">January</th>
                    <th className="px-2 py-3 text-right">February</th>
                    <th className="px-2 py-3 text-right">March</th>
                    <th className="px-2 py-3 text-right">April</th>
                    <th className="px-2 py-3 text-right">May</th>
                    <th className="px-2 py-3 text-right">June</th>
                    <th className="px-2 py-3 text-right">July</th>
                    <th className="px-2 py-3 text-right">August</th>
                    <th className="px-2 py-3 text-right">September</th>
                    <th className="px-2 py-3 text-right">October</th>
                    <th className="px-2 py-3 text-right">November</th>
                    <th className="px-2 py-3 text-right">December</th>
                  </tr>
                </thead>
                <tbody>
                  {Array.from({ length: 31 }, (_, i) => i + 1).map((day) => (
                    <tr
                      key={day}
                      className={`border-t ${
                        darkMode ? "border-white/5 text-white/85" : "border-gray-100 text-gray-700"
                      }`}
                    >
                      <td
                        className={`w-12 px-2 py-2 text-left sticky left-0 z-10 font-medium border-r ${
                          darkMode
                            ? "bg-[#1e1f24] border-white/10"
                            : "bg-white border-gray-200"
                        }`}
                      >
                        {day}
                      </td>
                      {(payments?.gridData ?? Array.from({ length: 12 }, () => Array(31).fill(0))).map(
                        (monthData: number[], monthIdx: number) => {
                          const val = monthData[day - 1] ?? 0;
                          return (
                            <td
                              key={monthIdx}
                              className={`px-2 py-2 text-right ${
                                darkMode ? "text-white/85" : "text-gray-700"
                              }`}
                            >
                              {val > 0 ? val.toFixed(2) : "—"}
                            </td>
                          );
                        }
                      )}
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr
                    className={`border-t-2 font-semibold ${
                      darkMode
                        ? "bg-white/5 border-white/10 text-white"
                        : "bg-gray-100 border-gray-200 text-gray-900"
                    }`}
                  >
                    <td
                      className={`w-12 px-2 py-3 text-left sticky left-0 z-10 border-r ${
                        darkMode
                          ? "bg-white/5 border-white/10"
                          : "bg-gray-100 border-gray-200"
                      }`}
                    >
                      Total
                    </td>
                    {(payments?.gridData ?? Array.from({ length: 12 }, () => Array(31).fill(0))).map(
                      (monthData: number[], monthIdx: number) => {
                        const total = (monthData as number[]).reduce((s, v) => s + (v ?? 0), 0);
                        return (
                          <td
                            key={monthIdx}
                            className={`px-2 py-3 text-right ${
                              darkMode ? "text-white" : "text-gray-900"
                            }`}
                          >
                            {total > 0 ? total.toFixed(2) : "—"}
                          </td>
                        );
                      }
                    )}
                  </tr>
                </tfoot>
              </table>
              <div
                className={`mt-4 text-xs ${
                  darkMode ? "text-white/55" : "text-gray-500"
                }`}
              >
                Grand total: ${(payments?.totalAmount ?? 0).toFixed(2)} ·{" "}
                {payments?.totalCount ?? 0} transactions
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className={`rounded-lg border ${chartBg} ${chartBorder} overflow-hidden`}>
          {profits ? (
            <div className="p-6 space-y-6">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div
                  className={`p-4 rounded-lg ${
                    darkMode ? "bg-white/5" : "bg-gray-50"
                  }`}
                >
                  <div className={`text-xs ${darkMode ? "text-white/55" : "text-gray-500"}`}>
                    Total Revenue
                  </div>
                  <div className="text-xl font-semibold text-emerald-500 mt-1">
                    ${profits.totalRevenue.toFixed(2)}
                  </div>
                </div>
                <div
                  className={`p-4 rounded-lg ${
                    darkMode ? "bg-white/5" : "bg-gray-50"
                  }`}
                >
                  <div className={`text-xs ${darkMode ? "text-white/55" : "text-gray-500"}`}>
                    Total Cost
                  </div>
                  <div className="text-xl font-semibold text-red-500 mt-1">
                    ${profits.totalCost.toFixed(2)}
                  </div>
                </div>
                <div
                  className={`p-4 rounded-lg ${
                    darkMode ? "bg-white/5" : "bg-gray-50"
                  }`}
                >
                  <div className={`text-xs ${darkMode ? "text-white/55" : "text-gray-500"}`}>
                    Profit
                  </div>
                  <div
                    className={`text-xl font-semibold mt-1 ${
                      darkMode ? "text-white" : "text-gray-900"
                    }`}
                  >
                    ${profits.totalProfit.toFixed(2)}
                  </div>
                </div>
                <div
                  className={`p-4 rounded-lg ${
                    darkMode ? "bg-white/5" : "bg-gray-50"
                  }`}
                >
                  <div className={`text-xs ${darkMode ? "text-white/55" : "text-gray-500"}`}>
                    Margin
                  </div>
                  <div
                    className={`text-xl font-semibold mt-1 ${
                      darkMode ? "text-white" : "text-gray-900"
                    }`}
                  >
                    {profits.profitMargin.toFixed(1)}%
                  </div>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr
                      className={`text-left text-xs font-medium ${
                        darkMode ? "text-white/55" : "text-gray-500"
                      }`}
                    >
                      <th className="px-4 py-3">Source</th>
                      <th className="px-4 py-3">Revenue $</th>
                      <th className="px-4 py-3">Cost $</th>
                      <th className="px-4 py-3">Profit $</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr
                      className={`border-t ${
                        darkMode ? "border-white/5 text-white/85" : "border-gray-100 text-gray-700"
                      }`}
                    >
                      <td className="px-4 py-3">AI Credits</td>
                      <td className="px-4 py-3">${profits.creditsRevenue.toFixed(2)}</td>
                      <td className="px-4 py-3">${profits.creditsCost.toFixed(2)}</td>
                      <td className="px-4 py-3">
                        ${(profits.creditsRevenue - profits.creditsCost).toFixed(2)}
                      </td>
                    </tr>
                    <tr
                      className={`border-t ${
                        darkMode ? "border-white/5 text-white/85" : "border-gray-100 text-gray-700"
                      }`}
                    >
                      <td className="px-4 py-3">Subscriptions</td>
                      <td className="px-4 py-3">
                        ${(profits.subscriptionRevenue + profits.mrrUsd).toFixed(2)}
                      </td>
                      <td className="px-4 py-3">${profits.subscriptionCost.toFixed(2)}</td>
                      <td className="px-4 py-3">
                        $
                        {(
                          profits.subscriptionRevenue +
                          profits.mrrUsd -
                          profits.subscriptionCost
                        ).toFixed(2)}
                      </td>
                    </tr>
                    <tr
                      className={`font-medium border-t ${
                        darkMode ? "border-white/10 text-white" : "border-gray-200 text-gray-900"
                      }`}
                    >
                      <td className="px-4 py-3">Total</td>
                      <td className="px-4 py-3">${profits.totalRevenue.toFixed(2)}</td>
                      <td className="px-4 py-3">${profits.totalCost.toFixed(2)}</td>
                      <td className="px-4 py-3">${profits.totalProfit.toFixed(2)}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div
              className={`py-12 text-center ${
                darkMode ? "text-white/45" : "text-gray-400"
              }`}
            >
              Failed to load profits data
            </div>
          )}
        </div>
      )}
    </div>
  );
}
