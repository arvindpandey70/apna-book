import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, Layers, Eye, EyeOff } from 'lucide-react';
import { allSystemGroups } from '../../constants/ledgerGroups';

interface Company {
  id: number;
  name: string;
}

interface Ledger {
  id: number;
  name: string;
  groupId: number;
  openingBalance: number;
  balanceType: 'debit' | 'credit';
  groupName: string;
  companyId: number;
  closing_balance?: number;
}

interface LedgerGroup {
  id: number;
  name: string;
  type: string | null;
  parent: number | null;
  companyId: number;
}

interface ConsolidationAnnexureProps {
  theme: string;
  companies: Company[];
  ledgers: Ledger[];
  ledgerGroups: LedgerGroup[];
  calculateClosingBalance: (ledger: Ledger) => number;
}

const PRIMARY_SCHEDULES = [
  { id: -4, name: 'Capital Account', title: 'SCHEDULE OF CAPITAL ACCOUNT', annexure: 'ANNEXURE-A' },
  { id: -6, name: 'Current Liabilities', title: 'SCHEDULE OF CURRENT LIABILITIES', annexure: 'ANNEXURE-B' },
  { id: -13, name: 'Loans (Liability)', title: 'SCHEDULE OF LOAN (LIABILITY)', annexure: 'ANNEXURE-C' },
  { id: -9, name: 'Fixed Assets', title: 'SCHEDULE OF FIXED ASSETS', annexure: 'ANNEXURE-D' },
  { id: -5, name: 'Current Assets', title: 'SCHEDULE OF CURRENT ASSETS', annexure: 'ANNEXURE-E' },
];

const formatAmount = (amt: number) => {
  if (!amt || isNaN(amt)) return '—';
  return Math.abs(amt).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
};

/** Build unique child group names under a parent (across all companies), keyed by normalized name */
const getChildGroupNames = (
  parentId: number,
  allGroups: { id: number; name: string; parent: number | null }[]
): { name: string; ids: number[] }[] => {
  const children = allGroups.filter((g) => Number(g.parent) === Number(parentId));
  const map = new Map<string, { name: string; ids: number[] }>();
  children.forEach((g) => {
    const key = g.name.trim().toLowerCase();
    if (!map.has(key)) {
      map.set(key, { name: g.name.trim(), ids: [g.id] });
    } else {
      map.get(key)!.ids.push(g.id);
    }
  });
  return Array.from(map.values());
};

/** Unique ledger names that sit directly under any of the given group IDs */
const getDirectLedgerNames = (
  groupIds: number[],
  ledgers: Ledger[]
): string[] => {
  const names = new Set<string>();
  ledgers.forEach((l) => {
    if (groupIds.includes(Number(l.groupId))) {
      names.add(l.name.trim());
    }
  });
  return Array.from(names).sort((a, b) => a.localeCompare(b));
};

const ConsolidationAnnexure: React.FC<ConsolidationAnnexureProps> = ({
  theme,
  companies,
  ledgers,
  ledgerGroups,
  calculateClosingBalance,
}) => {
  const [collapsedSchedules, setCollapsedSchedules] = useState<Record<number, boolean>>({});
  const isDark = theme === 'dark';

  const allGroups = useMemo(() => {
    const systemMapped = allSystemGroups.map((g) => ({
      id: g.id,
      name: (g.name || '').trim(),
      parent: g.parent ?? null,
      type: g.nature || null,
      companyId: 0,
    }));
    const map = new Map<number, { id: number; name: string; parent: number | null; type: string | null; companyId: number }>();
    [...systemMapped, ...ledgerGroups].forEach((g) => {
      // Keep first occurrence; company-specific groups may share negative system IDs already in system map
      if (!map.has(g.id) || g.companyId) {
        map.set(Number(g.id), {
          id: Number(g.id),
          name: (g.name || '').trim(),
          parent: g.parent != null ? Number(g.parent) : null,
          type: g.type || null,
          companyId: g.companyId || 0,
        });
      }
    });
    // Also index all company groups by their own IDs (positive IDs)
    ledgerGroups.forEach((g) => {
      map.set(Number(g.id), {
        id: Number(g.id),
        name: (g.name || '').trim(),
        parent: g.parent != null ? Number(g.parent) : null,
        type: g.type || null,
        companyId: g.companyId,
      });
    });
    return Array.from(map.values());
  }, [ledgerGroups]);

  const getLedgerAmountForCompany = (ledgerName: string, groupIds: number[], companyId: number): number => {
    const match = ledgers.find(
      (l) =>
        l.companyId === companyId &&
        l.name.trim().toLowerCase() === ledgerName.trim().toLowerCase() &&
        groupIds.includes(Number(l.groupId))
    );
    if (!match) return 0;
    return Math.abs(calculateClosingBalance(match));
  };

  /** Sum of all ledgers under groupIds (including nested) for a company */
  const getAmountUnderGroups = (groupIds: number[], companyId: number): number => {
    const collectDescendants = (ids: number[]): number[] => {
      let all = [...ids];
      allGroups
        .filter((g) => ids.includes(Number(g.parent)))
        .forEach((child) => {
          all = [...all, ...collectDescendants([child.id])];
        });
      return all;
    };
    const allIds = collectDescendants(groupIds);
    return ledgers
      .filter((l) => l.companyId === companyId && allIds.includes(Number(l.groupId)))
      .reduce((sum, l) => sum + Math.abs(calculateClosingBalance(l)), 0);
  };

  const toggleSchedule = (schedId: number) => {
    setCollapsedSchedules((prev) => ({ ...prev, [schedId]: !prev[schedId] }));
  };

  const collapseAll = () => {
    const next: Record<number, boolean> = {};
    PRIMARY_SCHEDULES.forEach((s) => {
      next[s.id] = true;
    });
    setCollapsedSchedules(next);
  };

  const expandAll = () => {
    setCollapsedSchedules({});
  };

  const thClass = `px-3 py-2 text-left font-semibold border ${isDark ? 'bg-gray-700 border-gray-600' : 'bg-gray-100 border-gray-300'}`;
  const thRightClass = `px-3 py-2 text-right font-semibold border ${isDark ? 'bg-gray-700 border-gray-600' : 'bg-gray-100 border-gray-300'}`;
  const tdClass = `px-3 py-1.5 border ${isDark ? 'border-gray-600' : 'border-gray-300'}`;
  const tdRightClass = `px-3 py-1.5 text-right font-mono border ${isDark ? 'border-gray-600' : 'border-gray-300'}`;

  if (companies.length === 0) return null;

  return (
    <div className="space-y-8 mt-6 pb-8">
      <div
        className={`p-4 rounded-xl border flex flex-wrap items-center justify-between gap-4 ${
          isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200 shadow-sm'
        }`}
      >
        <div className="flex items-center space-x-3">
          <Layers className="text-indigo-600 dark:text-indigo-400" size={24} />
          <div>
            <h2 className="text-lg font-bold">Consolidated Schedule Annexures</h2>
            <p className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
              Side-by-side Annexure A–E across {companies.length}{' '}
              {companies.length === 1 ? 'company' : 'companies'}
            </p>
          </div>
        </div>
        <div className="flex items-center space-x-2 print:hidden">
          <button
            type="button"
            onClick={expandAll}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg flex items-center space-x-1.5 border transition-all ${
              isDark
                ? 'bg-gray-700 border-gray-600 text-gray-200 hover:bg-gray-600'
                : 'bg-gray-100 border-gray-300 text-gray-800 hover:bg-gray-200'
            }`}
          >
            <Eye size={14} />
            <span>Expand All</span>
          </button>
          <button
            type="button"
            onClick={collapseAll}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg flex items-center space-x-1.5 border transition-all ${
              isDark
                ? 'bg-gray-700 border-gray-600 text-gray-200 hover:bg-gray-600'
                : 'bg-gray-100 border-gray-300 text-gray-800 hover:bg-gray-200'
            }`}
          >
            <EyeOff size={14} />
            <span>Collapse All</span>
          </button>
        </div>
      </div>

      {PRIMARY_SCHEDULES.map((schedule) => {
        const isCollapsed = !!collapsedSchedules[schedule.id];

        // Direct child groups of this schedule (union across companies)
        const childGroups = getChildGroupNames(schedule.id, allGroups);
        // Also include system subgroups whose parent is this schedule
        const systemChildren = allSystemGroups
          .filter((g) => Number(g.parent) === schedule.id)
          .map((g) => ({ name: g.name.trim(), ids: [g.id] }));
        const groupMap = new Map<string, { name: string; ids: number[] }>();
        [...systemChildren, ...childGroups].forEach((g) => {
          const key = g.name.toLowerCase();
          if (!groupMap.has(key)) {
            groupMap.set(key, { name: g.name, ids: [...g.ids] });
          } else {
            const existing = groupMap.get(key)!;
            g.ids.forEach((id) => {
              if (!existing.ids.includes(id)) existing.ids.push(id);
            });
          }
        });
        // Also match company custom groups by parent + same name as system children
        allGroups.forEach((g) => {
          if (Number(g.parent) === schedule.id) {
            const key = g.name.trim().toLowerCase();
            if (groupMap.has(key)) {
              const existing = groupMap.get(key)!;
              if (!existing.ids.includes(g.id)) existing.ids.push(g.id);
            } else {
              groupMap.set(key, { name: g.name.trim(), ids: [g.id] });
            }
          }
        });
        const groups = Array.from(groupMap.values());

        const directScheduleLedgerNames = getDirectLedgerNames([schedule.id], ledgers);

        const scheduleTotalByCompany = (cid: number) => getAmountUnderGroups([schedule.id], cid);
        const scheduleGrandTotal = companies.reduce((s, c) => s + scheduleTotalByCompany(c.id), 0);

        return (
          <div key={schedule.id} className="space-y-2">
            <div
              onClick={() => toggleSchedule(schedule.id)}
              className="flex justify-between items-baseline font-bold tracking-wide text-sm md:text-base border-b-2 border-gray-900 dark:border-gray-100 pb-1.5 cursor-pointer select-none group"
            >
              <div className="flex items-center space-x-2 uppercase text-gray-900 dark:text-gray-100 font-extrabold tracking-wider">
                <span className="p-1 rounded group-hover:bg-indigo-100 dark:group-hover:bg-gray-800 transition-colors print:hidden">
                  {isCollapsed ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                </span>
                <span>{schedule.title}</span>
                {isCollapsed && (
                  <span className="normal-case text-xs px-2 py-0.5 rounded bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 font-semibold ml-2">
                    [ Closed — ₹{formatAmount(scheduleGrandTotal)} ]
                  </span>
                )}
              </div>
              <span className="uppercase text-gray-900 dark:text-gray-100 font-extrabold tracking-wider">
                {schedule.annexure}
              </span>
            </div>

            {!isCollapsed && (
              <div
                className={`rounded border overflow-hidden shadow-sm ${
                  isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-300'
                }`}
              >
                <div className="overflow-x-auto">
                  <table className="w-full text-sm border-collapse">
                    <thead>
                      <tr>
                        <th className={thClass} style={{ minWidth: '250px' }}>
                          Particulars
                        </th>
                        {companies.map((c) => (
                          <th key={c.id} className={thRightClass} style={{ minWidth: '120px' }}>
                            {c.name}
                          </th>
                        ))}
                        <th className={`${thRightClass} text-indigo-600`}>Consolidated Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {/* Direct ledgers under schedule */}
                      {directScheduleLedgerNames.map((ledgerName) => {
                        const amounts = companies.map((c) =>
                          getLedgerAmountForCompany(ledgerName, [schedule.id], c.id)
                        );
                        const total = amounts.reduce((a, b) => a + b, 0);
                        return (
                          <tr key={`sched-l-${ledgerName}`} className={isDark ? 'hover:bg-gray-700' : 'hover:bg-gray-50'}>
                            <td className={`${tdClass} pl-6 font-semibold`}>{ledgerName}</td>
                            {amounts.map((amt, i) => (
                              <td key={companies[i].id} className={tdRightClass}>
                                {amt ? formatAmount(amt) : '—'}
                              </td>
                            ))}
                            <td className={`${tdRightClass} font-bold text-indigo-600`}>
                              {total ? formatAmount(total) : '—'}
                            </td>
                          </tr>
                        );
                      })}

                      {groups.length === 0 && directScheduleLedgerNames.length === 0 && (
                        <tr>
                          <td
                            colSpan={companies.length + 2}
                            className={`${tdClass} text-center italic text-gray-500`}
                          >
                            No records found under this schedule.
                          </td>
                        </tr>
                      )}

                      {groups.map((group) => {
                        // Merge subgroups from all matching group ids (across companies)
                        const sgMap = new Map<string, { name: string; ids: number[] }>();
                        group.ids.forEach((gid) => {
                          getChildGroupNames(gid, allGroups).forEach((sg) => {
                            const key = sg.name.toLowerCase();
                            if (!sgMap.has(key)) {
                              sgMap.set(key, { name: sg.name, ids: [...sg.ids] });
                            } else {
                              const ex = sgMap.get(key)!;
                              sg.ids.forEach((id) => {
                                if (!ex.ids.includes(id)) ex.ids.push(id);
                              });
                            }
                          });
                        });
                        // Also pull system subgroups under any of these group ids
                        allSystemGroups
                          .filter((g) => group.ids.includes(Number(g.parent)))
                          .forEach((g) => {
                            const key = g.name.trim().toLowerCase();
                            if (!sgMap.has(key)) {
                              sgMap.set(key, { name: g.name.trim(), ids: [g.id] });
                            } else {
                              const ex = sgMap.get(key)!;
                              if (!ex.ids.includes(g.id)) ex.ids.push(g.id);
                            }
                          });
                        const subgroupList = Array.from(sgMap.values());

                        const directLedgerNames = getDirectLedgerNames(group.ids, ledgers);

                        const groupAmounts = companies.map((c) => getAmountUnderGroups(group.ids, c.id));
                        const groupTotal = groupAmounts.reduce((a, b) => a + b, 0);

                        return (
                          <React.Fragment key={`grp-${group.name}`}>
                            {/* Group header */}
                            <tr className={`font-bold ${isDark ? 'bg-gray-700/60' : 'bg-gray-50'}`}>
                              <td className={`${tdClass} uppercase font-black`}>{group.name}</td>
                              {groupAmounts.map((amt, i) => (
                                <td key={companies[i].id} className={`${tdRightClass} font-black`}>
                                  {amt ? formatAmount(amt) : '—'}
                                </td>
                              ))}
                              <td className={`${tdRightClass} font-black text-indigo-600`}>
                                {groupTotal ? formatAmount(groupTotal) : '—'}
                              </td>
                            </tr>

                            {/* Direct ledgers under group */}
                            {directLedgerNames.map((ledgerName) => {
                              const amounts = companies.map((c) =>
                                getLedgerAmountForCompany(ledgerName, group.ids, c.id)
                              );
                              const total = amounts.reduce((a, b) => a + b, 0);
                              return (
                                <tr
                                  key={`grp-l-${group.name}-${ledgerName}`}
                                  className={`text-xs ${isDark ? 'hover:bg-gray-700' : 'hover:bg-gray-50'}`}
                                >
                                  <td className={`${tdClass} pl-8 font-semibold`}>{ledgerName}</td>
                                  {amounts.map((amt, i) => (
                                    <td key={companies[i].id} className={`${tdRightClass} text-gray-500`}>
                                      {amt ? formatAmount(amt) : '—'}
                                    </td>
                                  ))}
                                  <td className={`${tdRightClass} text-indigo-500 font-medium`}>
                                    {total ? formatAmount(total) : '—'}
                                  </td>
                                </tr>
                              );
                            })}

                            {/* Subgroups */}
                            {subgroupList.map((sg) => {
                              const sgAmounts = companies.map((c) => getAmountUnderGroups(sg.ids, c.id));
                              const sgTotal = sgAmounts.reduce((a, b) => a + b, 0);
                              const sgLedgers = getDirectLedgerNames(sg.ids, ledgers);

                              return (
                                <React.Fragment key={`sg-${group.name}-${sg.name}`}>
                                  <tr className={`font-bold text-sm ${isDark ? 'bg-gray-750' : 'bg-gray-100/60'}`}>
                                    <td className={`${tdClass} pl-8 font-black`}>{sg.name}</td>
                                    {sgAmounts.map((amt, i) => (
                                      <td key={companies[i].id} className={`${tdRightClass} font-black`}>
                                        {amt ? formatAmount(amt) : '—'}
                                      </td>
                                    ))}
                                    <td className={`${tdRightClass} font-black text-indigo-600`}>
                                      {sgTotal ? formatAmount(sgTotal) : '—'}
                                    </td>
                                  </tr>
                                  {sgLedgers.map((ledgerName) => {
                                    const amounts = companies.map((c) =>
                                      getLedgerAmountForCompany(ledgerName, sg.ids, c.id)
                                    );
                                    const total = amounts.reduce((a, b) => a + b, 0);
                                    return (
                                      <tr
                                        key={`sg-l-${sg.name}-${ledgerName}`}
                                        className={`text-xs ${isDark ? 'hover:bg-gray-700' : 'hover:bg-gray-50'}`}
                                      >
                                        <td className={`${tdClass} pl-12 font-semibold`}>{ledgerName}</td>
                                        {amounts.map((amt, i) => (
                                          <td key={companies[i].id} className={`${tdRightClass} text-gray-500`}>
                                            {amt ? formatAmount(amt) : '—'}
                                          </td>
                                        ))}
                                        <td className={`${tdRightClass} text-indigo-500 font-medium`}>
                                          {total ? formatAmount(total) : '—'}
                                        </td>
                                      </tr>
                                    );
                                  })}
                                </React.Fragment>
                              );
                            })}
                          </React.Fragment>
                        );
                      })}

                      {/* Schedule total */}
                      <tr className={`font-bold border-t-2 ${isDark ? 'bg-gray-700' : 'bg-gray-200'}`}>
                        <td className={`${tdClass} text-right italic uppercase pr-6`}>Total:-</td>
                        {companies.map((c) => (
                          <td key={c.id} className={`${tdRightClass} font-black`}>
                            {formatAmount(scheduleTotalByCompany(c.id))}
                          </td>
                        ))}
                        <td className={`${tdRightClass} font-black text-indigo-600`}>
                          {formatAmount(scheduleGrandTotal)}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};

export default ConsolidationAnnexure;
