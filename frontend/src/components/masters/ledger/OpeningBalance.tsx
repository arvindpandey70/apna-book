import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, ChevronRight, Folder, Save } from "lucide-react";
import { useAppContext } from "../../../context/AppContext";
import { allSystemGroups } from "../../../constants/ledgerGroups";
import Swal from "sweetalert2";
import type { Ledger } from "../../../types";

const OpeningBalance: React.FC = () => {
  const { theme } = useAppContext();
  const navigate = useNavigate();
  const [groups, setGroups] = useState<any[]>([]);
  const [ledgers, setLedgers] = useState<Ledger[]>([]);
  const [groupStack, setGroupStack] = useState<any[]>([]);
  const [savingAll, setSavingAll] = useState(false);

  const selectedGroup = groupStack.length > 0 ? groupStack[groupStack.length - 1] : null;

  const handleOpenGroup = (group: any) => {
    setGroupStack((prev) => [...prev, group]);
  };

  const handleBack = () => {
    if (groupStack.length > 0) {
      setGroupStack((prev) => prev.slice(0, -1));
    } else {
      navigate("/app/masters/ledger");
    }
  };

  useEffect(() => {
    const fetchData = async () => {
      try {
        const companyId = localStorage.getItem("company_id");
        const ownerType = localStorage.getItem("supplier");
        const userType = localStorage.getItem("userType");

        let fetchOwnerType = ownerType;
        let fetchOwnerId = ownerType === "employee"
          ? localStorage.getItem("employee_id")
          : localStorage.getItem("user_id");

        if (userType === "ca_employee") {
          fetchOwnerType = "employee";
          fetchOwnerId = localStorage.getItem("employee_id");
        }

        if (!companyId || !fetchOwnerType || !fetchOwnerId) {
          setGroups([...allSystemGroups]);
          return;
        }

        // Fetch groups
        const res = await fetch(
          `${import.meta.env.VITE_API_URL}/api/ledger-groups?company_id=${companyId}&owner_type=${fetchOwnerType}&owner_id=${fetchOwnerId}`
        );
        const data = await res.json();
        const userGroups = Array.isArray(data) ? data : [];
        setGroups([...allSystemGroups, ...userGroups]);

        // Fetch ledgers
        const ledgerRes = await fetch(
          `${import.meta.env.VITE_API_URL}/api/ledger?company_id=${companyId}&owner_type=${fetchOwnerType}&owner_id=${fetchOwnerId}`
        );
        const ledgerData = await ledgerRes.json();
        const loadedLedgers = Array.isArray(ledgerData) ? ledgerData : [];
        setLedgers(loadedLedgers);
      } catch (err) {
        console.error("Failed to load data", err);
        setGroups([...allSystemGroups]);
      }
    };

    fetchData();
  }, []);

  const findSubGroups = (targetGroupId: number, allGroups: any[]): number[] => {
    const visited = new Set<number>();
    const results: number[] = [];

    const traverse = (currentId: number) => {
      if (visited.has(currentId)) return;
      visited.add(currentId);
      results.push(currentId);

      const currentGroup = allGroups.find((g) => Number(g.id) === currentId);
      const currentGroupName = currentGroup ? String(currentGroup.name || "").toLowerCase() : "";

      const childGroups = allGroups.filter((g) => {
        if (visited.has(Number(g.id))) return false;

        const rawParent =
          g.parent !== undefined && g.parent !== null
            ? g.parent
            : g.parent_id !== undefined && g.parent_id !== null
            ? g.parent_id
            : g.under;

        if (rawParent === undefined || rawParent === null || rawParent === "") return false;

        // 1. Compare by numeric ID
        if (!isNaN(Number(rawParent)) && Number(rawParent) === currentId) {
          return true;
        }

        // 2. Compare by Name if rawParent is string
        if (currentGroupName && typeof rawParent === "string" && rawParent.toLowerCase() === currentGroupName) {
          return true;
        }

        return false;
      });

      childGroups.forEach((c) => {
        traverse(Number(c.id));
      });
    };

    traverse(targetGroupId);
    return results;
  };

  const getGroupedLedgersForGroup = (selectedGroupId: number) => {
    const allSubGroupIds = findSubGroups(selectedGroupId, groups);
    const seenLedgerIds = new Set<number | string>();

    interface GroupBucket {
      groupId: number;
      groupName: string;
      isDirect: boolean;
      ledgers: Ledger[];
    }

    const buckets: GroupBucket[] = [];

    allSubGroupIds.forEach((gId) => {
      const groupObj = groups.find((g) => Number(g.id) === gId);
      const groupName = groupObj
        ? String(groupObj.name || "")
        : gId === selectedGroupId
        ? "Direct Ledgers"
        : `Group ${gId}`;
      const groupNameLower = groupName.toLowerCase();
      const isDirect = gId === selectedGroupId;

      const groupLedgers = ledgers.filter((ledger) => {
        if (seenLedgerIds.has(ledger.id)) return false;

        const lGroupId =
          ledger.groupId !== undefined && ledger.groupId !== null
            ? ledger.groupId
            : (ledger as any).group_id;
        const lGroupName = (ledger as any).group_name || (ledger as any).group;

        let isMatch = false;
        if (lGroupId !== undefined && lGroupId !== null && !isNaN(Number(lGroupId))) {
          if (Number(lGroupId) === gId) isMatch = true;
        }

        if (
          !isMatch &&
          lGroupId &&
          typeof lGroupId === "string" &&
          lGroupId.toLowerCase() === groupNameLower
        ) {
          isMatch = true;
        }

        if (
          !isMatch &&
          lGroupName &&
          typeof lGroupName === "string" &&
          lGroupName.toLowerCase() === groupNameLower
        ) {
          isMatch = true;
        }

        if (isMatch) {
          seenLedgerIds.add(ledger.id);
          return true;
        }
        return false;
      });

      if (groupLedgers.length > 0) {
        buckets.push({
          groupId: gId,
          groupName,
          isDirect,
          ledgers: groupLedgers,
        });
      }
    });

    const remainingLedgers = ledgers.filter((ledger) => {
      if (seenLedgerIds.has(ledger.id)) return false;
      const lGroupId =
        ledger.groupId !== undefined && ledger.groupId !== null
          ? ledger.groupId
          : (ledger as any).group_id;
      if (lGroupId !== undefined && lGroupId !== null && allSubGroupIds.includes(Number(lGroupId))) {
        seenLedgerIds.add(ledger.id);
        return true;
      }
      return false;
    });

    if (remainingLedgers.length > 0) {
      buckets.push({
        groupId: -999,
        groupName: "Other Ledgers",
        isDirect: false,
        ledgers: remainingLedgers,
      });
    }

    return buckets;
  };

  const getLedgersForGroup = (groupId: number) => {
    return getGroupedLedgersForGroup(groupId).flatMap((b) => b.ledgers);
  };

  const getDirectSubGroups = (parentGroup: any): any[] => {
    if (!parentGroup) return [];
    const parentId = Number(parentGroup.id);
    const parentNameLower = String(parentGroup.name || "").trim().toLowerCase();
    const seen = new Set<number>();

    return groups.filter((g) => {
      const gId = Number(g.id);
      if (gId === parentId || seen.has(gId)) return false;

      const rawParent =
        g.parent !== undefined && g.parent !== null
          ? g.parent
          : g.parent_id !== undefined && g.parent_id !== null
          ? g.parent_id
          : g.under;

      if (rawParent === undefined || rawParent === null || rawParent === "") return false;

      let isChild = false;
      if (!isNaN(Number(rawParent)) && Number(rawParent) === parentId) {
        isChild = true;
      } else if (
        parentNameLower &&
        typeof rawParent === "string" &&
        rawParent.trim().toLowerCase() === parentNameLower
      ) {
        isChild = true;
      }

      if (isChild) {
        seen.add(gId);
        return true;
      }
      return false;
    });
  };

  const getDirectLedgersForGroup = (targetGroup: any): Ledger[] => {
    if (!targetGroup) return [];
    const targetId = Number(targetGroup.id);
    const targetNameLower = String(targetGroup.name || "").trim().toLowerCase();

    return ledgers.filter((ledger) => {
      const lGroupId =
        ledger.groupId !== undefined && ledger.groupId !== null
          ? ledger.groupId
          : (ledger as any).group_id;
      const lGroupName = (ledger as any).group_name || (ledger as any).group;

      if (lGroupId !== undefined && lGroupId !== null && !isNaN(Number(lGroupId))) {
        if (Number(lGroupId) === targetId) return true;
      }

      if (
        lGroupId &&
        typeof lGroupId === "string" &&
        lGroupId.trim().toLowerCase() === targetNameLower
      ) {
        return true;
      }

      if (
        lGroupName &&
        typeof lGroupName === "string" &&
        lGroupName.trim().toLowerCase() === targetNameLower
      ) {
        return true;
      }

      return false;
    });
  };

  const getLedgerOpeningAmount = (l: Ledger): number => {
    const val =
      l.openingBalance !== undefined && l.openingBalance !== null
        ? l.openingBalance
        : (l as any).opening_balance;
    const num = parseFloat(String(val || 0));
    return isNaN(num) ? 0 : num;
  };

  const getGroupTotalAmount = (groupLedgers: Ledger[]): number => {
    return groupLedgers.reduce((sum, l) => sum + getLedgerOpeningAmount(l), 0);
  };

  const getLedgerBalanceType = (l: Ledger): "debit" | "credit" | "" => {
    const raw = (l.balanceType ?? (l as Ledger & { balance_type?: string }).balance_type ?? "")
      .toString()
      .trim()
      .toLowerCase();
    if (raw === "debit" || raw === "dr") return "debit";
    if (raw === "credit" || raw === "cr") return "credit";
    return "";
  };

  const getGroupNetBalance = (groupLedgers: Ledger[]) => {
    let totalDebit = 0;
    let totalCredit = 0;
    groupLedgers.forEach((l) => {
      const amt = getLedgerOpeningAmount(l);
      const type = getLedgerBalanceType(l);
      if (type === "debit") totalDebit += amt;
      else if (type === "credit") totalCredit += amt;
    });
    const signed = totalDebit - totalCredit;
    const netAmount = Math.abs(signed);
    const type: "Dr" | "Cr" | "" = netAmount < 0.005 ? "" : signed > 0 ? "Dr" : "Cr";
    return { totalDebit, totalCredit, netAmount, type, signed };
  };

  const renderDrCrBadge = (type: "Dr" | "Cr" | "") => {
    if (!type) return null;
    return (
      <span
        className={`ml-1.5 text-xs font-semibold ${
          type === "Dr"
            ? "text-blue-600 dark:text-blue-400"
            : "text-emerald-600 dark:text-emerald-400"
        }`}
      >
        {type}
      </span>
    );
  };

  const formatINR = (amount: number): string => {
    return Number(amount || 0).toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  };

  const liabilityGroupNames = [
    "Capital Account",
    "Loan(Liability)",
    "Current Liabilities",
    "TDS Payables",
  ];

  const assetGroupNames = [
    "Fixed Assets",
    "Current Assets",
  ];

  // Calculate Liabilities Summary strictly from openingBalance (Net Dr/Cr)
  const allLiabilityLedgers = liabilityGroupNames.flatMap((groupName) => {
    const group = groups.find((g) => g.name.toLowerCase() === groupName.toLowerCase());
    return group ? getLedgersForGroup(group.id) : [];
  });
  const uniqueLiabilityLedgers = Array.from(
    new Map(allLiabilityLedgers.map((l) => [l.id, l])).values()
  );
  const totalLiabilitiesLedgersCount = uniqueLiabilityLedgers.length;
  const liabilitiesNet = getGroupNetBalance(uniqueLiabilityLedgers);
  const totalLiabilitiesAmount = liabilitiesNet.netAmount;

  // Calculate Assets Summary strictly from openingBalance (Net Dr/Cr)
  const allAssetLedgers = assetGroupNames.flatMap((groupName) => {
    const group = groups.find((g) => g.name.toLowerCase() === groupName.toLowerCase());
    return group ? getLedgersForGroup(group.id) : [];
  });
  const uniqueAssetLedgers = Array.from(
    new Map(allAssetLedgers.map((l) => [l.id, l])).values()
  );
  const totalAssetsLedgersCount = uniqueAssetLedgers.length;
  const assetsNet = getGroupNetBalance(uniqueAssetLedgers);
  const totalAssetsAmount = assetsNet.netAmount;

  const combinedSigned = liabilitiesNet.signed + assetsNet.signed;
  const differenceAmount = Math.abs(combinedSigned);
  const differenceType: "Dr" | "Cr" | "" =
    differenceAmount < 0.01 ? "" : combinedSigned > 0 ? "Dr" : "Cr";
  const isBalanced = differenceAmount < 0.01;

  const handleLedgerChange = (ledgerId: number, field: string, value: string | number) => {
    setLedgers(prev => prev.map(l => l.id === ledgerId ? { ...l, [field]: value } : l));
  };

  const handleSaveLedger = async (ledger: Ledger) => {
    try {
      const companyId = localStorage.getItem("company_id");
      const rawOwnerType = localStorage.getItem("supplier");
      const userType = localStorage.getItem("userType");

      let ownerType = rawOwnerType;
      let ownerId = rawOwnerType === "employee"
        ? localStorage.getItem("employee_id")
        : localStorage.getItem("user_id");

      if (userType === "ca_employee") {
        ownerType = "employee";
        ownerId = localStorage.getItem("employee_id");
      }
      
      const res = await fetch(
        `${import.meta.env.VITE_API_URL}/api/ledger/${ledger.id}?company_id=${companyId}&owner_type=${ownerType}&owner_id=${ownerId}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(ledger),
        }
      );
      
      if (res.ok) {
        Swal.fire({
          icon: "success",
          title: "Saved!",
          text: "Opening balance updated.",
          timer: 1500,
          showConfirmButton: false,
        });
      } else {
        const errData = await res.json();
        Swal.fire("Error", errData.message || "Failed to update ledger", "error");
      }
    } catch (err) {
      console.error("Update error", err);
      Swal.fire("Error", "Network error occurred", "error");
    }
  };

  const handleSaveAllLedgers = async (targetLedgers: Ledger[]) => {
    if (savingAll || targetLedgers.length === 0) return;
    setSavingAll(true);
    try {
      const companyId = localStorage.getItem("company_id");
      const rawOwnerType = localStorage.getItem("supplier");
      const userType = localStorage.getItem("userType");

      let ownerType = rawOwnerType;
      let ownerId = rawOwnerType === "employee"
        ? localStorage.getItem("employee_id")
        : localStorage.getItem("user_id");

      if (userType === "ca_employee") {
        ownerType = "employee";
        ownerId = localStorage.getItem("employee_id");
      }

      const promises = targetLedgers.map((l) =>
        fetch(
          `${import.meta.env.VITE_API_URL}/api/ledger/${l.id}?company_id=${companyId}&owner_type=${ownerType}&owner_id=${ownerId}`,
          {
            method: "PUT",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify(l),
          }
        )
      );

      await Promise.all(promises);

      Swal.fire({
        icon: "success",
        title: "Saved All!",
        text: "Opening balances updated for all ledgers.",
        timer: 1500,
        showConfirmButton: false,
      });
    } catch (err) {
      console.error("Bulk save error", err);
      Swal.fire("Error", "Failed to update some or all ledgers", "error");
    } finally {
      setSavingAll(false);
    }
  };

  return (
    <div className="p-4 sm:p-6 pt-8 sm:pt-12 max-w-7xl mx-auto mt-2">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-3">
          <button
            title="Back"
            onClick={handleBack}
            className={`p-2 rounded-full transition-colors ${
              theme === "dark" ? "hover:bg-gray-700 text-gray-200" : "hover:bg-gray-200 text-gray-700"
            }`}
          >
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1
              className={`text-2xl font-bold ${
                theme === "dark" ? "text-gray-100" : "text-gray-900"
              }`}
            >
              {selectedGroup ? `Opening Balance - ${selectedGroup.name}` : "Opening Balance Entry"}
            </h1>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
              {selectedGroup ? `Set opening balances for ledgers under ${selectedGroup.name}` : "Select a group to manage ledger opening balances"}
            </p>
          </div>
        </div>
      </div>

      {!selectedGroup ? (
        <>
          {/* Top Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            <div
              className={`p-4 rounded-xl border transition-all ${
                theme === "dark"
                  ? "bg-gray-800/80 border-red-900/40"
                  : "bg-red-50/60 border-red-200 shadow-xs"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-red-600 dark:text-red-400 uppercase tracking-wider">
                  Total Liabilities
                </span>
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-red-100 dark:bg-red-900/50 text-red-700 dark:text-red-300 font-medium">
                  {totalLiabilitiesLedgersCount} {totalLiabilitiesLedgersCount === 1 ? "Ledger" : "Ledgers"}
                </span>
              </div>
              <div className="mt-2 text-2xl font-bold font-mono text-red-600 dark:text-red-400">
                ₹{formatINR(totalLiabilitiesAmount)}
                {renderDrCrBadge(liabilitiesNet.type)}
              </div>
              <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-1">
                Sum of all liabilities opening balances
              </p>
            </div>

            <div
              className={`p-4 rounded-xl border transition-all ${
                theme === "dark"
                  ? "bg-gray-800/80 border-green-900/40"
                  : "bg-green-50/60 border-green-200 shadow-xs"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-green-600 dark:text-green-400 uppercase tracking-wider">
                  Total Assets
                </span>
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-green-100 dark:bg-green-900/50 text-green-700 dark:text-green-300 font-medium">
                  {totalAssetsLedgersCount} {totalAssetsLedgersCount === 1 ? "Ledger" : "Ledgers"}
                </span>
              </div>
              <div className="mt-2 text-2xl font-bold font-mono text-green-600 dark:text-green-400">
                ₹{formatINR(totalAssetsAmount)}
                {renderDrCrBadge(assetsNet.type)}
              </div>
              <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-1">
                Sum of all assets opening balances
              </p>
            </div>

            <div
              className={`p-4 rounded-xl border transition-all ${
                theme === "dark"
                  ? isBalanced
                    ? "bg-gray-800/80 border-emerald-900/40"
                    : "bg-gray-800/80 border-amber-900/40"
                  : isBalanced
                  ? "bg-emerald-50/60 border-emerald-200 shadow-xs"
                  : "bg-amber-50/60 border-amber-200 shadow-xs"
              }`}
            >
              <div className="flex items-center justify-between">
                <span
                  className={`text-xs font-semibold uppercase tracking-wider ${
                    isBalanced
                      ? "text-emerald-600 dark:text-emerald-400"
                      : "text-amber-600 dark:text-amber-400"
                  }`}
                >
                  Difference (Opening Balances)
                </span>
                <span
                  className={`text-xs px-2.5 py-0.5 rounded-full font-medium ${
                    isBalanced
                      ? "bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300"
                      : "bg-amber-100 dark:bg-amber-900/50 text-amber-700 dark:text-amber-300"
                  }`}
                >
                  {isBalanced
                    ? "Balanced"
                    : totalLiabilitiesAmount > totalAssetsAmount
                    ? "Liab Excess"
                    : "Asset Excess"}
                </span>
              </div>
              <div
                className={`mt-2 text-2xl font-bold font-mono ${
                  isBalanced
                    ? "text-emerald-600 dark:text-emerald-400"
                    : "text-amber-600 dark:text-amber-400"
                }`}
              >
                ₹{formatINR(differenceAmount)}
                {renderDrCrBadge(differenceType)}
              </div>
              <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-1">
                {isBalanced
                  ? "Books are perfectly balanced"
                  : "Difference between Liabilities & Assets"}
              </p>
            </div>
          </div>

          <div className="flex flex-col md:flex-row gap-6 mb-6">
            {/* Liabilities Column */}
            <div className={`p-6 rounded-lg w-full md:w-1/2 flex flex-col justify-between ${theme === "dark" ? "bg-gray-800" : "bg-white shadow"}`}>
              <div>
                <h2 className="mb-4 text-xl font-bold text-center border-b pb-2 text-red-600 dark:text-red-400 border-gray-200 dark:border-gray-700">
                  Liabilities
                </h2>
                <div className="grid grid-cols-12 gap-2 pb-2 border-b-2 border-gray-400 dark:border-gray-600 font-semibold text-sm mb-2 text-gray-700 dark:text-gray-300">
                  <div className="col-span-5">Group Particulars</div>
                  <div className="col-span-3 text-right">Ledgers Count</div>
                  <div className="col-span-4 text-right">Total Amount</div>
                </div>
                <div className="space-y-1">
                  {liabilityGroupNames.map((groupName) => {
                    const group = groups.find(g => g.name.toLowerCase() === groupName.toLowerCase());
                    if (!group) return null;
                    const groupLedgers = getLedgersForGroup(group.id);
                    const groupNet = getGroupNetBalance(groupLedgers);
                    
                    return (
                      <div 
                        key={group.id}
                        onClick={() => handleOpenGroup(group)}
                        className="grid grid-cols-12 gap-2 items-center py-2.5 px-2 border-b border-gray-200 dark:border-gray-700 cursor-pointer transition-colors hover:bg-gray-50 dark:hover:bg-gray-700/50 rounded"
                      >
                        <span className="col-span-5 text-blue-600 font-semibold hover:underline flex items-center gap-1.5 truncate" title={group.name}>
                          {group.name}
                        </span>
                        <div className="col-span-3 text-right">
                          <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full inline-block ${
                            groupLedgers.length > 0 
                              ? (theme === "dark" ? "bg-red-900/50 text-red-300" : "bg-red-100 text-red-800")
                              : (theme === "dark" ? "bg-gray-700 text-gray-400" : "bg-gray-200 text-gray-600")
                          }`}>
                            {groupLedgers.length} {groupLedgers.length === 1 ? "Ledger" : "Ledgers"}
                          </span>
                        </div>
                        <div className="col-span-4 text-right font-mono font-medium text-sm text-gray-900 dark:text-gray-100">
                          ₹{formatINR(groupNet.netAmount)}
                          {renderDrCrBadge(groupNet.type)}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Grand Total Row */}
              <div className="grid grid-cols-12 gap-2 items-center pt-3 px-2 mt-4 border-t-2 border-gray-400 dark:border-gray-600 font-bold bg-gray-50 dark:bg-gray-700/40 rounded">
                <div className="col-span-5 text-gray-900 dark:text-gray-100 font-bold text-sm">
                  Grand Total
                </div>
                <div className="col-span-3 text-right text-xs text-gray-600 dark:text-gray-300 font-semibold">
                  {totalLiabilitiesLedgersCount} {totalLiabilitiesLedgersCount === 1 ? "Ledger" : "Ledgers"}
                </div>
                <div className="col-span-4 text-right font-mono font-bold text-base text-red-600 dark:text-red-400">
                  ₹{formatINR(totalLiabilitiesAmount)}
                  {renderDrCrBadge(liabilitiesNet.type)}
                </div>
              </div>
            </div>

            {/* Assets Column */}
            <div className={`p-6 rounded-lg w-full md:w-1/2 flex flex-col justify-between ${theme === "dark" ? "bg-gray-800" : "bg-white shadow"}`}>
              <div>
                <h2 className="mb-4 text-xl font-bold text-center border-b pb-2 text-green-600 dark:text-green-400 border-gray-200 dark:border-gray-700">
                  Assets
                </h2>
                <div className="grid grid-cols-12 gap-2 pb-2 border-b-2 border-gray-400 dark:border-gray-600 font-semibold text-sm mb-2 text-gray-700 dark:text-gray-300">
                  <div className="col-span-5">Group Particulars</div>
                  <div className="col-span-3 text-right">Ledgers Count</div>
                  <div className="col-span-4 text-right">Total Amount</div>
                </div>
                <div className="space-y-1">
                  {assetGroupNames.map((groupName) => {
                    const group = groups.find(g => g.name.toLowerCase() === groupName.toLowerCase());
                    if (!group) return null;
                    const groupLedgers = getLedgersForGroup(group.id);
                    const groupNet = getGroupNetBalance(groupLedgers);
                    
                    return (
                      <div 
                        key={group.id}
                        onClick={() => handleOpenGroup(group)}
                        className="grid grid-cols-12 gap-2 items-center py-2.5 px-2 border-b border-gray-200 dark:border-gray-700 cursor-pointer transition-colors hover:bg-gray-50 dark:hover:bg-gray-700/50 rounded"
                      >
                        <span className="col-span-5 text-blue-600 font-semibold hover:underline flex items-center gap-1.5 truncate" title={group.name}>
                          {group.name}
                        </span>
                        <div className="col-span-3 text-right">
                          <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full inline-block ${
                            groupLedgers.length > 0 
                              ? (theme === "dark" ? "bg-green-900/50 text-green-300" : "bg-green-100 text-green-800")
                              : (theme === "dark" ? "bg-gray-700 text-gray-400" : "bg-gray-200 text-gray-600")
                          }`}>
                            {groupLedgers.length} {groupLedgers.length === 1 ? "Ledger" : "Ledgers"}
                          </span>
                        </div>
                        <div className="col-span-4 text-right font-mono font-medium text-sm text-gray-900 dark:text-gray-100">
                          ₹{formatINR(groupNet.netAmount)}
                          {renderDrCrBadge(groupNet.type)}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Grand Total Row */}
              <div className="grid grid-cols-12 gap-2 items-center pt-3 px-2 mt-4 border-t-2 border-gray-400 dark:border-gray-600 font-bold bg-gray-50 dark:bg-gray-700/40 rounded">
                <div className="col-span-5 text-gray-900 dark:text-gray-100 font-bold text-sm">
                  Grand Total
                </div>
                <div className="col-span-3 text-right text-xs text-gray-600 dark:text-gray-300 font-semibold">
                  {totalAssetsLedgersCount} {totalAssetsLedgersCount === 1 ? "Ledger" : "Ledgers"}
                </div>
                <div className="col-span-4 text-right font-mono font-bold text-base text-green-600 dark:text-green-400">
                  ₹{formatINR(totalAssetsAmount)}
                  {renderDrCrBadge(assetsNet.type)}
                </div>
              </div>
            </div>
          </div>
        </>
      ) : (
        <div className="space-y-6">
          {(() => {
            const subGroups = getDirectSubGroups(selectedGroup);
            const directLedgers = getDirectLedgersForGroup(selectedGroup);
            const debitLedgers = directLedgers.filter((l) => getLedgerBalanceType(l) === "debit");
            const creditLedgers = directLedgers.filter((l) => getLedgerBalanceType(l) === "credit");
            const totalDebit = getGroupTotalAmount(debitLedgers);
            const totalCredit = getGroupTotalAmount(creditLedgers);
            const netDifference = Math.abs(totalDebit - totalCredit);
            const netType = totalDebit > totalCredit ? "DEBIT" : totalCredit > totalDebit ? "CREDIT" : "BALANCED";

            const subGroupsGrandTotalLedgers = subGroups.reduce(
              (sum, sg) => sum + getLedgersForGroup(Number(sg.id)).length,
              0
            );
            const allSubGroupLedgers = Array.from(
              new Map(
                subGroups
                  .flatMap((sg) => getLedgersForGroup(Number(sg.id)))
                  .map((l) => [l.id, l])
              ).values()
            );
            const subGroupsGrandTotalNet = getGroupNetBalance(allSubGroupLedgers);

            return (
              <>
                {/* Breadcrumb & Quick Actions Bar */}
                <div
                  className={`px-4 py-3 rounded-lg flex flex-wrap items-center justify-between gap-3 ${
                    theme === "dark" ? "bg-gray-800 text-gray-200" : "bg-white shadow-xs border border-gray-200 text-gray-700"
                  }`}
                >
                  <div className="flex flex-wrap items-center gap-1.5 text-sm">
                    <button
                      onClick={() => setGroupStack([])}
                      className="text-blue-600 dark:text-blue-400 hover:underline font-medium cursor-pointer"
                    >
                      All Groups
                    </button>
                    {groupStack.map((grp, idx) => {
                      const isLast = idx === groupStack.length - 1;
                      return (
                        <React.Fragment key={grp.id}>
                          <ChevronRight size={14} className="text-gray-400" />
                          {isLast ? (
                            <span className="font-semibold text-gray-900 dark:text-gray-100">
                              {grp.name}
                            </span>
                          ) : (
                            <button
                              onClick={() => setGroupStack(groupStack.slice(0, idx + 1))}
                              className="text-blue-600 dark:text-blue-400 hover:underline font-medium cursor-pointer"
                            >
                              {grp.name}
                            </button>
                          )}
                        </React.Fragment>
                      );
                    })}
                  </div>

                  <button
                    onClick={handleBack}
                    className={`text-xs font-semibold px-3 py-1.5 rounded border transition-colors cursor-pointer ${
                      theme === "dark"
                        ? "border-gray-600 hover:bg-gray-700 text-gray-300"
                        : "border-gray-300 hover:bg-gray-100 text-gray-700"
                    }`}
                  >
                    ← {groupStack.length > 1 ? `Back to ${groupStack[groupStack.length - 2].name}` : "Choose Another Group"}
                  </button>
                </div>

                {/* Sub-Groups Section (like Balance Sheet -> SubGroupSummary) */}
                {subGroups.length > 0 && (
                  <div className={`p-6 rounded-lg ${theme === "dark" ? "bg-gray-800 text-white" : "bg-white shadow"}`}>
                    <div className="flex items-center justify-between mb-4 border-b pb-3 border-gray-200 dark:border-gray-700">
                      <div>
                        <h2 className="text-xl font-bold text-blue-600 dark:text-blue-400">
                          Sub-Groups in {selectedGroup.name}
                        </h2>
                        <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                          Click a sub-group to view its sub-groups or manage its ledger opening balances
                        </p>
                      </div>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b-2 dark:border-gray-700 border-gray-400">
                            <th className="py-3 px-4 font-semibold text-sm">Sub-Group Name</th>
                            <th className="py-3 px-4 text-right font-semibold text-sm">Ledgers Count</th>
                            <th className="py-3 px-4 text-right font-semibold text-sm">Opening Balance</th>
                          </tr>
                        </thead>
                        <tbody>
                          {subGroups.map((subGroup) => {
                            const subGroupLedgers = getLedgersForGroup(Number(subGroup.id));
                            const subGroupNet = getGroupNetBalance(subGroupLedgers);
                            const childSubGroups = getDirectSubGroups(subGroup);

                            return (
                              <tr
                                key={subGroup.id}
                                onClick={() => handleOpenGroup(subGroup)}
                                className={`border-b cursor-pointer transition-colors ${
                                  theme === "dark"
                                    ? "border-gray-700 hover:bg-gray-700/50"
                                    : "border-gray-200 hover:bg-gray-50"
                                }`}
                              >
                                <td className="py-3 px-4 text-blue-600 dark:text-blue-400 font-semibold">
                                  <div className="flex items-center gap-2">
                                    <Folder size={16} className="shrink-0 opacity-80" />
                                    <span className="hover:underline">{subGroup.name}</span>
                                    {childSubGroups.length > 0 && (
                                      <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300">
                                        {childSubGroups.length} {childSubGroups.length === 1 ? "Sub-Group" : "Sub-Groups"}
                                      </span>
                                    )}
                                    {subGroupLedgers.length === 0 && childSubGroups.length === 0 && (
                                      <span className="text-gray-400 text-xs font-normal">(No ledgers)</span>
                                    )}
                                  </div>
                                </td>
                                <td className="py-3 px-4 text-right">
                                  <span
                                    className={`text-xs font-semibold px-2.5 py-0.5 rounded-full inline-block ${
                                      subGroupLedgers.length > 0
                                        ? theme === "dark"
                                          ? "bg-blue-900/50 text-blue-300"
                                          : "bg-blue-100 text-blue-800"
                                        : theme === "dark"
                                        ? "bg-gray-700 text-gray-400"
                                        : "bg-gray-200 text-gray-600"
                                    }`}
                                  >
                                    {subGroupLedgers.length} {subGroupLedgers.length === 1 ? "Ledger" : "Ledgers"}
                                  </span>
                                </td>
                                <td className="py-3 px-4 text-right font-mono font-semibold text-sm">
                                  ₹{formatINR(subGroupNet.netAmount)}
                                  {renderDrCrBadge(subGroupNet.type)}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                        <tfoot>
                          <tr
                            className={`font-bold border-t-2 ${
                              theme === "dark"
                                ? "border-gray-600 bg-gray-700/60"
                                : "border-gray-300 bg-gray-100"
                            }`}
                          >
                            <td className="py-3 px-4 text-sm">Grand Total (Sub-Groups)</td>
                            <td className="py-3 px-4 text-right text-xs font-semibold">
                              {subGroupsGrandTotalLedgers} {subGroupsGrandTotalLedgers === 1 ? "Ledger" : "Ledgers"}
                            </td>
                            <td className="py-3 px-4 text-right font-mono text-base">
                              ₹{formatINR(subGroupsGrandTotalNet.netAmount)}
                              {renderDrCrBadge(subGroupsGrandTotalNet.type)}
                            </td>
                          </tr>
                        </tfoot>
                      </table>
                    </div>
                  </div>
                )}

                {/* Direct Ledgers Section */}
                {directLedgers.length > 0 && (
                  <div className={`px-4 py-3 rounded-lg ${theme === "dark" ? "bg-gray-800 text-white" : "bg-white shadow"}`}>
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-3 border-b pb-3 border-gray-200 dark:border-gray-700">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="text-base font-bold leading-tight">
                            {subGroups.length > 0 ? `Direct Ledgers in ${selectedGroup.name}` : `Ledgers in ${selectedGroup.name}`}
                          </h2>
                          <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-blue-100 dark:bg-blue-900/50 text-blue-800 dark:text-blue-300 font-mono">
                            Dr: ₹{formatINR(totalDebit)}
                          </span>
                          <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-emerald-100 dark:bg-emerald-900/50 text-emerald-800 dark:text-emerald-300 font-mono">
                            Cr: ₹{formatINR(totalCredit)}
                          </span>
                        </div>
                        <p className="text-[11px] leading-tight text-gray-500 dark:text-gray-400 mt-0.5">
                          Enter opening balance values and select Debit or Credit balance type for each ledger
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto justify-end">
                        <button
                          onClick={() => handleSaveAllLedgers(directLedgers)}
                          disabled={savingAll}
                          className="flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded bg-emerald-600 hover:bg-emerald-700 text-white transition-colors disabled:opacity-50 cursor-pointer shadow-xs"
                        >
                          <Save size={14} />
                          {savingAll ? "Saving..." : "Save All"}
                        </button>
                      </div>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b-2 dark:border-gray-700 border-gray-400">
                            <th className="py-2 px-4 font-semibold text-sm">Ledger Name</th>
                            <th className="py-2 px-4 font-semibold text-sm">GST Number</th>
                            <th className="py-2 px-4 text-right font-semibold text-sm">Opening Balance</th>
                            <th className="py-2 px-4 text-center font-semibold text-sm">Type</th>
                            <th className="py-2 px-4 text-center font-semibold text-sm">Action</th>
                          </tr>
                        </thead>
                        <tbody>
                          {directLedgers.map((ledger) => (
                            <tr
                              key={ledger.id}
                              className={`border-b transition-colors ${
                                theme === "dark"
                                  ? "border-gray-700 hover:bg-gray-700/40"
                                  : "border-gray-200 hover:bg-gray-50"
                              }`}
                            >
                              <td className="py-2 px-4 text-sm text-blue-600 font-medium">
                                {ledger.name}
                              </td>
                              <td className="py-2 px-4 font-mono text-xs opacity-80">{ledger.gstNumber || "-"}</td>
                              <td className="py-2 px-4 text-right font-mono">
                                <input
                                  type="number"
                                  value={ledger.openingBalance || ""}
                                  onChange={(e) => handleLedgerChange(ledger.id, "openingBalance", e.target.value)}
                                  className={`w-36 px-3 py-1.5 text-right font-mono text-sm border rounded outline-none transition-colors ${
                                    theme === "dark"
                                      ? "bg-gray-700 border-gray-600 text-white focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                                      : "bg-white border-gray-300 text-gray-900 focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                                  }`}
                                  placeholder="0.00"
                                />
                              </td>
                              <td className="py-2 px-4 text-center">
                                <select
                                  value={getLedgerBalanceType(ledger)}
                                  onChange={(e) => handleLedgerChange(ledger.id, "balanceType", e.target.value)}
                                  className={`w-28 px-2 py-1.5 text-sm border rounded outline-none transition-colors ${
                                    theme === "dark"
                                      ? "bg-gray-700 border-gray-600 text-white focus:border-blue-500"
                                      : "bg-white border-gray-300 text-gray-900 focus:border-blue-500"
                                  }`}
                                >
                                  <option value="">Select</option>
                                  <option value="debit">DEBIT</option>
                                  <option value="credit">CREDIT</option>
                                </select>
                              </td>
                              <td className="py-2 px-4 text-center">
                                <button
                                  onClick={() => handleSaveLedger(ledger)}
                                  className={`p-2 rounded-lg transition-colors flex items-center justify-center mx-auto cursor-pointer ${
                                    theme === "dark"
                                      ? "bg-blue-600 hover:bg-blue-700 text-white"
                                      : "bg-blue-600 hover:bg-blue-700 text-white"
                                  }`}
                                  title="Save Opening Balance"
                                >
                                  <Save size={16} />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                        <tfoot>
                          <tr className="border-t-2 border-gray-400 dark:border-gray-600 font-semibold bg-gray-50/80 dark:bg-gray-700/30">
                            <td className="py-2.5 px-4 text-sm text-blue-700 dark:text-blue-300">
                              Total Debit ({debitLedgers.length} {debitLedgers.length === 1 ? "Ledger" : "Ledgers"})
                            </td>
                            <td className="py-2.5 px-4"></td>
                            <td className="py-2.5 px-4 text-right font-mono font-bold text-sm text-blue-600 dark:text-blue-400">
                              ₹{formatINR(totalDebit)}
                            </td>
                            <td className="py-2.5 px-4 text-center">
                              <span className="text-xs font-semibold px-2 py-0.5 rounded bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300">
                                DEBIT
                              </span>
                            </td>
                            <td className="py-2.5 px-4"></td>
                          </tr>
                          <tr className="border-t border-gray-200 dark:border-gray-700 font-semibold bg-gray-50/80 dark:bg-gray-700/30">
                            <td className="py-2.5 px-4 text-sm text-emerald-700 dark:text-emerald-300">
                              Total Credit ({creditLedgers.length} {creditLedgers.length === 1 ? "Ledger" : "Ledgers"})
                            </td>
                            <td className="py-2.5 px-4"></td>
                            <td className="py-2.5 px-4 text-right font-mono font-bold text-sm text-emerald-600 dark:text-emerald-400">
                              ₹{formatINR(totalCredit)}
                            </td>
                            <td className="py-2.5 px-4 text-center">
                              <span className="text-xs font-semibold px-2 py-0.5 rounded bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300">
                                CREDIT
                              </span>
                            </td>
                            <td className="py-2.5 px-4"></td>
                          </tr>
                          <tr className="border-t-2 border-gray-400 dark:border-gray-600 font-bold bg-gray-100 dark:bg-gray-700/60">
                            <td className="py-3 px-4 font-bold text-sm">
                              Total ({directLedgers.length} {directLedgers.length === 1 ? "Ledger" : "Ledgers"}) — Net Balance
                            </td>
                            <td className="py-3 px-4"></td>
                            <td className="py-3 px-4 text-right font-mono font-bold text-base text-gray-900 dark:text-gray-100">
                              ₹{formatINR(netDifference)}
                            </td>
                            <td className="py-3 px-4 text-center">
                              <span
                                className={`text-xs font-bold px-2 py-0.5 rounded ${
                                  netType === "DEBIT"
                                    ? "bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300"
                                    : netType === "CREDIT"
                                    ? "bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300"
                                    : "bg-gray-200 dark:bg-gray-600 text-gray-700 dark:text-gray-200"
                                }`}
                              >
                                {netType}
                              </span>
                            </td>
                            <td className="py-3 px-4"></td>
                          </tr>
                        </tfoot>
                      </table>
                    </div>
                  </div>
                )}

                {/* Empty State */}
                {subGroups.length === 0 && directLedgers.length === 0 && (
                  <div className={`p-6 rounded-lg text-center ${theme === "dark" ? "bg-gray-800 text-white" : "bg-white shadow"}`}>
                    <p className="opacity-75 italic py-10">
                      No sub-groups or ledgers found in {selectedGroup.name}.
                    </p>
                  </div>
                )}
              </>
            );
          })()}
        </div>
      )}
    </div>
  );
};

export default OpeningBalance;
