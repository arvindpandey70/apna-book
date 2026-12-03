import React, { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";

export interface PeriodFilterProps {
  theme?: "light" | "dark" | string;
  fromDate: string;
  toDate: string;
  onDateChange: (fromDate: string, toDate: string) => void;
  onPresetChange?: (preset: string, label?: string) => void;
  dropdownAlign?: "left" | "right" | "responsive-right";
  className?: string;
  showAllRecords?: boolean;
}

const MONTH_DEFS = [
  { name: "April", short: "Apr", mNum: 4, isNextCalYear: false },
  { name: "May", short: "May", mNum: 5, isNextCalYear: false },
  { name: "June", short: "Jun", mNum: 6, isNextCalYear: false },
  { name: "July", short: "Jul", mNum: 7, isNextCalYear: false },
  { name: "August", short: "Aug", mNum: 8, isNextCalYear: false },
  { name: "September", short: "Sep", mNum: 9, isNextCalYear: false },
  { name: "October", short: "Oct", mNum: 10, isNextCalYear: false },
  { name: "November", short: "Nov", mNum: 11, isNextCalYear: false },
  { name: "December", short: "Dec", mNum: 12, isNextCalYear: false },
  { name: "January", short: "Jan", mNum: 1, isNextCalYear: true },
  { name: "February", short: "Feb", mNum: 2, isNextCalYear: true },
  { name: "March", short: "Mar", mNum: 3, isNextCalYear: true },
];

const PeriodFilter: React.FC<PeriodFilterProps> = ({
  theme = "light",
  fromDate,
  toDate,
  onDateChange,
  onPresetChange,
  dropdownAlign = "left",
  className = "",
  showAllRecords = true,
}) => {
  const isDark = theme === "dark";

  const now = new Date();
  const defaultFyYear = now.getMonth() >= 3 ? now.getFullYear() : now.getFullYear() - 1;

  const [fyYear, setFyYear] = useState<number>(defaultFyYear);
  const [selectedQuarter, setSelectedQuarter] = useState<string>("");
  const [selectedMonth, setSelectedMonth] = useState<string>("");
  const [periodPreset, setPeriodPreset] = useState<string>(
    !fromDate && !toDate ? "all" : "custom"
  );

  const [isQuarterOpen, setIsQuarterOpen] = useState<boolean>(false);
  const [isMonthOpen, setIsMonthOpen] = useState<boolean>(false);

  const quarterRef = useRef<HTMLDivElement>(null);
  const monthRef = useRef<HTMLDivElement>(null);

  const quartersList = useMemo(() => {
    const nextYear = fyYear + 1;
    return [
      {
        id: "Q1",
        label: "Q1 (Apr – Jun)",
        monthsLabel: "Apr – Jun",
        from: `${fyYear}-04-01`,
        to: `${fyYear}-06-30`,
      },
      {
        id: "Q2",
        label: "Q2 (Jul – Sep)",
        monthsLabel: "Jul – Sep",
        from: `${fyYear}-07-01`,
        to: `${fyYear}-09-30`,
      },
      {
        id: "Q3",
        label: "Q3 (Oct – Dec)",
        monthsLabel: "Oct – Dec",
        from: `${fyYear}-10-01`,
        to: `${fyYear}-12-31`,
      },
      {
        id: "Q4",
        label: "Q4 (Jan – Mar)",
        monthsLabel: "Jan – Mar",
        from: `${nextYear}-01-01`,
        to: `${nextYear}-03-31`,
      },
    ];
  }, [fyYear]);

  const monthsList = useMemo(() => {
    const nextYear = fyYear + 1;
    return MONTH_DEFS.map((d) => {
      const yr = d.isNextCalYear ? nextYear : fyYear;
      const lastDay = new Date(yr, d.mNum, 0).getDate();
      const mm = String(d.mNum).padStart(2, "0");
      const dd = String(lastDay).padStart(2, "0");
      return {
        name: d.name,
        short: d.short,
        from: `${yr}-${mm}-01`,
        to: `${yr}-${mm}-${dd}`,
        year: yr,
      };
    });
  }, [fyYear]);

  // Sync preset state if parent resets or programmatically changes fromDate / toDate
  useEffect(() => {
    if (!fromDate && !toDate) {
      setPeriodPreset("all");
      setSelectedQuarter("");
      setSelectedMonth("");
      return;
    }

    const matchingQuarter = quartersList.find(
      (q) => q.from === fromDate && q.to === toDate
    );
    if (matchingQuarter) {
      setSelectedQuarter(matchingQuarter.id);
      setSelectedMonth("");
      setPeriodPreset(`quarter-${matchingQuarter.id.toLowerCase()}`);
      return;
    }

    const matchingMonth = monthsList.find(
      (m) => m.from === fromDate && m.to === toDate
    );
    if (matchingMonth) {
      setSelectedMonth(matchingMonth.name);
      setSelectedQuarter("");
      setPeriodPreset(`month-${matchingMonth.name.toLowerCase()}`);
      return;
    }

    setSelectedQuarter("");
    setSelectedMonth("");
    setPeriodPreset("custom");
  }, [fromDate, toDate, quartersList, monthsList]);

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (quarterRef.current && !quarterRef.current.contains(e.target as Node)) {
        setIsQuarterOpen(false);
      }
      if (monthRef.current && !monthRef.current.contains(e.target as Node)) {
        setIsMonthOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  const handleAllRecords = () => {
    setPeriodPreset("all");
    setSelectedQuarter("");
    setSelectedMonth("");
    setIsQuarterOpen(false);
    setIsMonthOpen(false);
    onDateChange("", "");
    onPresetChange?.("all", "All Records");
  };

  const handleSelectQuarter = (quarterId: string) => {
    const q = quartersList.find((x) => x.id === quarterId);
    if (!q) return;
    setSelectedQuarter(quarterId);
    setSelectedMonth("");
    setPeriodPreset(`quarter-${quarterId.toLowerCase()}`);
    setIsQuarterOpen(false);
    setIsMonthOpen(false);
    onDateChange(q.from, q.to);
    onPresetChange?.(`quarter-${quarterId.toLowerCase()}`, `${q.id} (${q.monthsLabel}) FY ${fyYear}-${String(fyYear + 1).slice(2)}`);
  };

  const handleSelectMonth = (monthName: string) => {
    const m = monthsList.find(
      (x) => x.name.toLowerCase() === monthName.toLowerCase()
    );
    if (!m) return;
    setSelectedMonth(m.name);
    setSelectedQuarter("");
    setPeriodPreset(`month-${m.name.toLowerCase()}`);
    setIsMonthOpen(false);
    setIsQuarterOpen(false);
    onDateChange(m.from, m.to);
    onPresetChange?.(`month-${m.name.toLowerCase()}`, `${m.name} ${m.year}`);
  };

  const handleFyYearChange = (newYear: number) => {
    setFyYear(newYear);
    const nextYear = newYear + 1;
    if (selectedQuarter) {
      const qDates: Record<string, { from: string; to: string; monthsLabel: string }> = {
        Q1: { from: `${newYear}-04-01`, to: `${newYear}-06-30`, monthsLabel: "Apr – Jun" },
        Q2: { from: `${newYear}-07-01`, to: `${newYear}-09-30`, monthsLabel: "Jul – Sep" },
        Q3: { from: `${newYear}-10-01`, to: `${newYear}-12-31`, monthsLabel: "Oct – Dec" },
        Q4: { from: `${nextYear}-01-01`, to: `${nextYear}-03-31`, monthsLabel: "Jan – Mar" },
      };
      const range = qDates[selectedQuarter];
      if (range) {
        onDateChange(range.from, range.to);
        onPresetChange?.(
          `quarter-${selectedQuarter.toLowerCase()}`,
          `${selectedQuarter} (${range.monthsLabel}) FY ${newYear}-${String(nextYear).slice(2)}`
        );
      }
    } else if (selectedMonth) {
      const target = MONTH_DEFS.find((d) => d.name === selectedMonth);
      if (target) {
        const yr = target.isNextCalYear ? nextYear : newYear;
        const lastDay = new Date(yr, target.mNum, 0).getDate();
        const mm = String(target.mNum).padStart(2, "0");
        const dd = String(lastDay).padStart(2, "0");
        onDateChange(`${yr}-${mm}-01`, `${yr}-${mm}-${dd}`);
        onPresetChange?.(`month-${target.name.toLowerCase()}`, `${target.name} ${yr}`);
      }
    }
  };

  const alignClass =
    dropdownAlign === "right"
      ? "right-0 left-auto"
      : dropdownAlign === "responsive-right"
      ? "left-0 lg:right-0 lg:left-auto"
      : "left-0";

  return (
    <div className={`flex flex-wrap items-end gap-3 ${className}`}>
      {/* Period Filter Buttons */}
      <div>
        <label
          className={`block text-xs font-medium mb-1.5 ${
            isDark ? "text-gray-300" : "text-gray-700"
          }`}
        >
          Period:
        </label>
        <div className="flex flex-wrap items-center gap-1.5">
          {showAllRecords && (
            <button
              type="button"
              onClick={handleAllRecords}
              className={`px-3 py-2 text-xs font-medium rounded-lg transition-all ${
                periodPreset === "all"
                  ? "bg-blue-600 text-white shadow-sm"
                  : isDark
                  ? "bg-gray-700 hover:bg-gray-600 text-gray-300"
                  : "bg-gray-100 hover:bg-gray-200 text-gray-700"
              }`}
            >
              All Records
            </button>
          )}

          {/* Quarter Dropdown */}
          <div className="relative" ref={quarterRef}>
            <button
              type="button"
              onClick={() => {
                setIsQuarterOpen((prev) => !prev);
                setIsMonthOpen(false);
              }}
              className={`px-3 py-2 text-xs font-medium rounded-lg transition-all flex items-center gap-1.5 ${
                periodPreset.startsWith("quarter-")
                  ? "bg-blue-600 text-white shadow-sm"
                  : isDark
                  ? "bg-gray-700 hover:bg-gray-600 text-gray-300"
                  : "bg-gray-100 hover:bg-gray-200 text-gray-700"
              }`}
            >
              <span>
                {selectedQuarter ? `Quarter: ${selectedQuarter}` : "Quarter"}
              </span>
              <ChevronDown
                size={14}
                className={`transition-transform duration-200 ${
                  isQuarterOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            {isQuarterOpen && (
              <div
                className={`absolute ${alignClass} top-full mt-1.5 w-64 rounded-xl shadow-xl border p-2.5 z-50 ${
                  isDark
                    ? "bg-gray-800 border-gray-700 text-gray-200"
                    : "bg-white border-gray-200 text-gray-800"
                }`}
              >
                <div className="flex items-center justify-between px-1 py-1 mb-2 border-b border-gray-200 dark:border-gray-700 text-xs">
                  <span
                    className={`font-semibold ${
                      isDark ? "text-gray-300" : "text-gray-600"
                    }`}
                  >
                    Select Quarter
                  </span>
                  <div
                    className={`flex items-center gap-1 px-1.5 py-0.5 rounded-md ${
                      isDark ? "bg-gray-700" : "bg-gray-100"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleFyYearChange(fyYear - 1);
                      }}
                      className={`p-0.5 rounded ${
                        isDark
                          ? "hover:bg-gray-600 text-gray-300 hover:text-white"
                          : "hover:bg-gray-200 text-gray-500 hover:text-gray-900"
                      }`}
                      title="Previous FY"
                    >
                      <ChevronLeft size={12} />
                    </button>
                    <span className="text-[11px] font-bold text-blue-600 dark:text-blue-400">
                      FY {fyYear}-{String(fyYear + 1).slice(2)}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleFyYearChange(fyYear + 1);
                      }}
                      className={`p-0.5 rounded ${
                        isDark
                          ? "hover:bg-gray-600 text-gray-300 hover:text-white"
                          : "hover:bg-gray-200 text-gray-500 hover:text-gray-900"
                      }`}
                      title="Next FY"
                    >
                      <ChevronRight size={12} />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {quartersList.map((q) => {
                    const isSelected = selectedQuarter === q.id;
                    return (
                      <button
                        key={q.id}
                        type="button"
                        onClick={() => handleSelectQuarter(q.id)}
                        className={`p-2 rounded-lg text-left transition-all flex flex-col justify-between ${
                          isSelected
                            ? "bg-blue-600 text-white shadow-sm"
                            : isDark
                            ? "bg-gray-700 hover:bg-gray-600 text-gray-200"
                            : "bg-gray-50 hover:bg-gray-100 text-gray-800 border border-gray-200/60"
                        }`}
                      >
                        <div className="flex items-center justify-between w-full">
                          <span className="font-bold text-xs">{q.id}</span>
                          {isSelected && <Check size={12} className="stroke-[3]" />}
                        </div>
                        <span
                          className={`text-[10px] mt-0.5 ${
                            isSelected
                              ? "text-blue-100"
                              : isDark
                              ? "text-gray-400"
                              : "text-gray-500"
                          }`}
                        >
                          {q.monthsLabel}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Month Dropdown */}
          <div className="relative" ref={monthRef}>
            <button
              type="button"
              onClick={() => {
                setIsMonthOpen((prev) => !prev);
                setIsQuarterOpen(false);
              }}
              className={`px-3 py-2 text-xs font-medium rounded-lg transition-all flex items-center gap-1.5 ${
                periodPreset.startsWith("month-")
                  ? "bg-blue-600 text-white shadow-sm"
                  : isDark
                  ? "bg-gray-700 hover:bg-gray-600 text-gray-300"
                  : "bg-gray-100 hover:bg-gray-200 text-gray-700"
              }`}
            >
              <span>{selectedMonth ? `Month: ${selectedMonth}` : "Month"}</span>
              <ChevronDown
                size={14}
                className={`transition-transform duration-200 ${
                  isMonthOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            {isMonthOpen && (
              <div
                className={`absolute ${alignClass} top-full mt-1.5 w-72 rounded-xl shadow-xl border p-2.5 z-50 ${
                  isDark
                    ? "bg-gray-800 border-gray-700 text-gray-200"
                    : "bg-white border-gray-200 text-gray-800"
                }`}
              >
                <div className="flex items-center justify-between px-1 py-1 mb-2 border-b border-gray-200 dark:border-gray-700 text-xs">
                  <span
                    className={`font-semibold ${
                      isDark ? "text-gray-300" : "text-gray-600"
                    }`}
                  >
                    Select Month (Apr – Mar)
                  </span>
                  <div
                    className={`flex items-center gap-1 px-1.5 py-0.5 rounded-md ${
                      isDark ? "bg-gray-700" : "bg-gray-100"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleFyYearChange(fyYear - 1);
                      }}
                      className={`p-0.5 rounded ${
                        isDark
                          ? "hover:bg-gray-600 text-gray-300 hover:text-white"
                          : "hover:bg-gray-200 text-gray-500 hover:text-gray-900"
                      }`}
                      title="Previous FY"
                    >
                      <ChevronLeft size={12} />
                    </button>
                    <span className="text-[11px] font-bold text-blue-600 dark:text-blue-400">
                      FY {fyYear}-{String(fyYear + 1).slice(2)}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleFyYearChange(fyYear + 1);
                      }}
                      className={`p-0.5 rounded ${
                        isDark
                          ? "hover:bg-gray-600 text-gray-300 hover:text-white"
                          : "hover:bg-gray-200 text-gray-500 hover:text-gray-900"
                      }`}
                      title="Next FY"
                    >
                      <ChevronRight size={12} />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-1.5">
                  {monthsList.map((m) => {
                    const isSelected = selectedMonth === m.name;
                    return (
                      <button
                        key={m.name}
                        type="button"
                        onClick={() => handleSelectMonth(m.name)}
                        className={`px-2 py-1.5 rounded-lg text-center transition-all ${
                          isSelected
                            ? "bg-blue-600 text-white shadow-sm font-bold"
                            : isDark
                            ? "bg-gray-700 hover:bg-gray-600 text-gray-200 font-medium"
                            : "bg-gray-50 hover:bg-gray-100 text-gray-800 border border-gray-200/60 font-medium"
                        }`}
                      >
                        <div className="text-xs">{m.name}</div>
                        <div
                          className={`text-[9px] ${
                            isSelected ? "text-blue-100" : "text-gray-400"
                          }`}
                        >
                          {m.year}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* From Date & To Date pickers */}
      <div className="flex flex-wrap items-center gap-2">
        <div>
          <label
            className={`block text-xs font-medium mb-1.5 ${
              isDark ? "text-gray-300" : "text-gray-700"
            }`}
          >
            From Date:
          </label>
          <input
            type="date"
            title="From Date"
            value={fromDate}
            onChange={(e) => {
              const nextFrom = e.target.value;
              setSelectedQuarter("");
              setSelectedMonth("");
              setPeriodPreset(!nextFrom && !toDate ? "all" : "custom");
              onDateChange(nextFrom, toDate);
              onPresetChange?.(!nextFrom && !toDate ? "all" : "custom");
            }}
            className={`w-36 px-2.5 py-1.5 text-xs rounded-lg border focus:outline-none ${
              isDark
                ? "bg-gray-700 border-gray-600 text-white focus:border-blue-500"
                : "bg-white border-gray-300 text-gray-800 focus:border-blue-500"
            }`}
          />
        </div>
        <div>
          <label
            className={`block text-xs font-medium mb-1.5 ${
              isDark ? "text-gray-300" : "text-gray-700"
            }`}
          >
            To Date:
          </label>
          <input
            type="date"
            title="To Date"
            value={toDate}
            onChange={(e) => {
              const nextTo = e.target.value;
              setSelectedQuarter("");
              setSelectedMonth("");
              setPeriodPreset(!fromDate && !nextTo ? "all" : "custom");
              onDateChange(fromDate, nextTo);
              onPresetChange?.(!fromDate && !nextTo ? "all" : "custom");
            }}
            className={`w-36 px-2.5 py-1.5 text-xs rounded-lg border focus:outline-none ${
              isDark
                ? "bg-gray-700 border-gray-600 text-white focus:border-blue-500"
                : "bg-white border-gray-300 text-gray-800 focus:border-blue-500"
            }`}
          />
        </div>
      </div>
    </div>
  );
};

export default PeriodFilter;
