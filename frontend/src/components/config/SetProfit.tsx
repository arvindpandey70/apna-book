import React, { useEffect, useState } from "react";
import {
  TrendingUp,
  Save,
  RefreshCw,
  ArrowLeft,
  Calculator,
  Percent,
  DollarSign,
  Plus,
  Edit,
  Trash2,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import Swal from "sweetalert2";

interface ProfitRule {
  id: string;
  name: string;
  type: "percentage" | "fixed_amount" | "markup";
  value: number;
  applicableToCategories: string[];
  applicableToItems: string[];
  minQuantity?: number;
  maxQuantity?: number;
  isActive: boolean;
  priority: number;
}

const SetProfit: React.FC = () => {
  const navigate = useNavigate();

  const companyId = localStorage.getItem("company_id");
  const ownerType = localStorage.getItem("supplier");
  const ownerId = localStorage.getItem(
    ownerType === "employee" ? "employee_id" : "user_id"
  );

  const [profitSettings, setProfitSettings] = useState({
    defaultProfitMethod: "percentage", // percentage, fixed_amount, markup
    defaultProfitValue: 20,
    allowNegativeProfit: false,
    profitRoundingMethod: "round", // round, floor, ceil
    profitDecimalPlaces: 2,
    autoCalculateSellingPrice: true,
    showProfitInVouchers: true,
    profitCalculationBase: "cost_price", // cost_price, last_purchase_price, average_cost
    enableDynamicPricing: false,
    enableQuantityBasedProfit: false,
    enableCustomerGroupPricing: false,
  });
  const [isSaving, setIsSaving] = useState(false);

  const [profitRules, setProfitRules] = useState<ProfitRule[]>([]);

  const [showAddRuleModal, setShowAddRuleModal] = useState(false);
  const [editingRule, setEditingRule] = useState<ProfitRule | null>(null);

  /*  wholsel and retailer section state */
  const [profitConfig, setProfitConfig] = useState({
    customerType: "wholesale",
    wholesale: {
      method: "",
      value: "",
    },
    retailer: {
      method: "",
      value: "",
    },
  });

  // Separate display of values already saved in DB (not shown in input fields)
  const [savedProfit, setSavedProfit] = useState({
    wholesale: { method: "", value: "" },
    retailer: { method: "", value: "" },
  });

  const [isLoading] = useState(false);
  const [newRule, setNewRule] = useState<ProfitRule>({
    id: crypto.randomUUID(),
    name: "",
    type: "percentage",
    value: 0,
    applicableToCategories: [],
    applicableToItems: [],
    minQuantity: undefined,
    maxQuantity: undefined,
    isActive: true,
    priority: 1,
  });

  const [mappedData, setMappedData] = useState<any[]>([]);
  useEffect(() => {
    if (!companyId || !ownerType || !ownerId) return;

    const fetchAllData = async () => {
      try {
        // 1️⃣ Fetch stock groups
        const groupRes = await fetch(
          `${import.meta.env.VITE_API_URL
          }/api/stock-groups/list?company_id=${companyId}&owner_type=${ownerType}&owner_id=${ownerId}`
        );
        const groups = await groupRes.json();
        console.log("this ", groups);

        // 2️⃣ Fetch stock categories
        const catRes = await fetch(
          `${import.meta.env.VITE_API_URL
          }/api/stock-categories?company_id=${companyId}&owner_type=${ownerType}&owner_id=${ownerId}`
        );
        const categories = await catRes.json();

        // 3️⃣ MATCH & MAP DATA
        const result = categories.map((cat: any) => {
          const parentId = cat.parent_id ?? cat.parent;

          const parentGroup = groups.find(
            (group: any) => Number(group.id) === Number(parentId)
          );

          return {
            id: cat.id,
            categoryName: cat.name,
            description: cat.description || "-",
            parent: parentId || null,
            groupId: parentGroup?.id || parentId || null,
            groupName: parentGroup?.name || "-",
            wholesaleProfit:
              cat.wholesale_profit !== null &&
              cat.wholesale_profit !== undefined
                ? String(cat.wholesale_profit)
                : "",
            retailerProfit:
              cat.retailer_profit !== null && cat.retailer_profit !== undefined
                ? String(cat.retailer_profit)
                : "",
          };
        });

        console.log("FINAL MAPPED DATA:", result);
        setMappedData(result);
      } catch (err) {
        console.error("Error fetching data:", err);
      }
    };

    fetchAllData();
  }, [companyId, ownerType, ownerId]);


  //get setProfit
  // 🔽 Load saved profit from backend
  const applyLoadedConfig = (d: any) => {
    const wholesaleMethod =
      d.wholesale_method ||
      (Number(d.wholesale_value) > 0 ? "profit_percentage" : "");
    const retailerMethod =
      d.retailer_method ||
      (Number(d.retailer_value) > 0 ? "profit_percentage" : "");

    const wholesaleValue =
      d.wholesale_value !== null && d.wholesale_value !== undefined
        ? String(d.wholesale_value)
        : "";
    const retailerValue =
      retailerMethod === "on_mrp"
        ? "0"
        : d.retailer_value !== null && d.retailer_value !== undefined
          ? String(d.retailer_value)
          : "";

    setSavedProfit({
      wholesale: { method: wholesaleMethod, value: wholesaleValue },
      retailer: { method: retailerMethod, value: retailerValue },
    });

    // Methods load for radio; values stay empty in inputs — shown separately as Saved
    setProfitConfig({
      customerType:
        d.customer_type ||
        (wholesaleMethod ? "wholesale" : retailerMethod ? "retailer" : "wholesale"),
      wholesale: {
        method: wholesaleMethod,
        value: "",
      },
      retailer: {
        method: retailerMethod,
        value: retailerMethod === "on_mrp" ? "0" : "",
      },
    });

    setProfitSettings((prev) => ({
      ...prev,
      profitCalculationBase: d.calculation_base || prev.profitCalculationBase,
      profitRoundingMethod: d.rounding_method || prev.profitRoundingMethod,
      profitDecimalPlaces:
        d.decimal_places !== null && d.decimal_places !== undefined
          ? Number(d.decimal_places)
          : prev.profitDecimalPlaces,
      autoCalculateSellingPrice:
        d.auto_calculate_selling_price !== null &&
        d.auto_calculate_selling_price !== undefined
          ? Boolean(Number(d.auto_calculate_selling_price))
          : prev.autoCalculateSellingPrice,
      showProfitInVouchers:
        d.show_profit_in_vouchers !== null &&
        d.show_profit_in_vouchers !== undefined
          ? Boolean(Number(d.show_profit_in_vouchers))
          : prev.showProfitInVouchers,
      allowNegativeProfit:
        d.allow_negative_profit !== null &&
        d.allow_negative_profit !== undefined
          ? Boolean(Number(d.allow_negative_profit))
          : prev.allowNegativeProfit,
      enableDynamicPricing:
        d.enable_dynamic_pricing !== null &&
        d.enable_dynamic_pricing !== undefined
          ? Boolean(Number(d.enable_dynamic_pricing))
          : prev.enableDynamicPricing,
      enableQuantityBasedProfit:
        d.enable_quantity_based_profit !== null &&
        d.enable_quantity_based_profit !== undefined
          ? Boolean(Number(d.enable_quantity_based_profit))
          : prev.enableQuantityBasedProfit,
      enableCustomerGroupPricing:
        d.enable_customer_group_pricing !== null &&
        d.enable_customer_group_pricing !== undefined
          ? Boolean(Number(d.enable_customer_group_pricing))
          : prev.enableCustomerGroupPricing,
    }));
  };

  const fetchProfitConfig = async () => {
    if (!ownerId || !ownerType) return;

    try {
      const res = await fetch(
        `${import.meta.env.VITE_API_URL}/api/set-profit/${ownerId}/${ownerType}`
      );

      const result = await res.json();

      if (result.success && result.data) {
        applyLoadedConfig(result.data);
      }
    } catch (err) {
      console.error("Fetch profit failed:", err);
    }
  };

  useEffect(() => {
    fetchProfitConfig();
  }, [ownerId, ownerType]);

  const handleSave = async () => {
    // Keep the same owner key used for load (fixes save/display mismatch)
    const saveOwnerType = localStorage.getItem("supplier") || "admin";
    const saveOwnerId = localStorage.getItem(
      saveOwnerType === "employee" ? "employee_id" : "user_id"
    );

    if (!saveOwnerId || !saveOwnerType) {
      Swal.fire({
        icon: "error",
        title: "Failed",
        text: "Owner information missing. Please login again.",
      });
      return;
    }

    // Keep previously saved value if input left empty
    const wholesaleMethod =
      profitConfig.wholesale.method ||
      savedProfit.wholesale.method ||
      (Number(profitConfig.wholesale.value) > 0 ? "profit_percentage" : "");
    const retailerMethod =
      profitConfig.retailer.method ||
      savedProfit.retailer.method ||
      (Number(profitConfig.retailer.value) > 0 ? "profit_percentage" : "");
    const wholesaleValue =
      profitConfig.wholesale.value !== ""
        ? profitConfig.wholesale.value
        : savedProfit.wholesale.value;
    const retailerValue =
      profitConfig.retailer.method === "on_mrp"
        ? "0"
        : profitConfig.retailer.value !== ""
          ? profitConfig.retailer.value
          : savedProfit.retailer.value;

    setIsSaving(true);
    try {
      const response = await fetch(
        `${import.meta.env.VITE_API_URL}/api/set-profit`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            wholesale_method: wholesaleMethod,
            wholesale_value: wholesaleValue,
            retailer_method: retailerMethod,
            retailer_value: retailerValue,
            customer_type: profitConfig.customerType,
            calculation_base: profitSettings.profitCalculationBase,
            rounding_method: profitSettings.profitRoundingMethod,
            decimal_places: profitSettings.profitDecimalPlaces,
            auto_calculate_selling_price: profitSettings.autoCalculateSellingPrice,
            show_profit_in_vouchers: profitSettings.showProfitInVouchers,
            allow_negative_profit: profitSettings.allowNegativeProfit,
            enable_dynamic_pricing: profitSettings.enableDynamicPricing,
            enable_quantity_based_profit: profitSettings.enableQuantityBasedProfit,
            enable_customer_group_pricing: profitSettings.enableCustomerGroupPricing,
            ownerType: saveOwnerType,
            ownerId: saveOwnerId,
          }),
        }
      );

      const data = await response.json();

      if (!data.success) throw new Error(data.message);

      if (data.data) {
        applyLoadedConfig(data.data);
      } else {
        await fetchProfitConfig();
      }

      // Save category-wise profit to stock_categories
      await Promise.all(
        mappedData.map((row) =>
          fetch(
            `${import.meta.env.VITE_API_URL}/api/stock-categories/${row.id}`,
            {
              method: "PUT",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                name: row.categoryName,
                parent: row.parent || row.groupId || null,
                description:
                  row.description === "-" ? "" : row.description || "",
                wholesale_profit: row.wholesaleProfit,
                retailer_profit: row.retailerProfit,
                ownerType: saveOwnerType,
                ownerId: saveOwnerId,
              }),
            }
          )
        )
      );

      Swal.fire({
        icon: "success",
        title: "Saved Successfully!",
        text: "Default and category profit settings saved.",
        timer: 2000,
        showConfirmButton: false,
      });
    } catch (error) {
      Swal.fire({
        icon: "error",
        title: "Failed",
        text: "Unable to save profit settings",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleCategoryProfitChange = (
    id: string,
    field: "wholesaleProfit" | "retailerProfit",
    value: string
  ) => {
    setMappedData((prev) =>
      prev.map((row) => (row.id === id ? { ...row, [field]: value } : row))
    );
  };

  const handleReset = () => {
    if (
      confirm(
        "Are you sure you want to reset all profit settings to default values?"
      )
    ) {
      setProfitSettings({
        defaultProfitMethod: "percentage",
        defaultProfitValue: 20,
        allowNegativeProfit: false,
        profitRoundingMethod: "round",
        profitDecimalPlaces: 2,
        autoCalculateSellingPrice: true,
        showProfitInVouchers: true,
        profitCalculationBase: "cost_price",
        enableDynamicPricing: false,
        enableQuantityBasedProfit: false,
        enableCustomerGroupPricing: false,
      });
      setProfitRules([]);
    }
  };

  // 🔄 Toggle Rule Active
  const toggleRuleActive = (id: string) => {
    setProfitRules((prev) =>
      prev.map((rule) =>
        rule.id === id ? { ...rule, isActive: !rule.isActive } : rule
      )
    );
  };

  // ✏ Edit Rule
  const handleEditRule = (rule: ProfitRule) => {
    setEditingRule(rule);
    setNewRule(rule);
    setShowAddRuleModal(true);
  };

  // 🗑 Delete Rule
  const handleDeleteRule = (id: string) => {
    setProfitRules((prev) => prev.filter((rule) => rule.id !== id));
  };

  // ➕ Add Rule
  const handleAddRule = () => {
    const id = crypto.randomUUID();
    setProfitRules((prev) => [...prev, { ...newRule, id }]);
    resetRuleForm();
  };

  // ♻ Update Rule
  const handleUpdateRule = () => {
    if (!editingRule) return;
    setProfitRules((prev) =>
      prev.map((rule) => (rule.id === editingRule.id ? newRule : rule))
    );
    resetRuleForm();
  };

  // 🔙 Reset Form
  const resetRuleForm = () => {
    setShowAddRuleModal(false);
    setEditingRule(null);
    setNewRule({
      id: "",
      name: "",
      type: "percentage",
      value: 0,
      applicableToCategories: [],
      applicableToItems: [],
      isActive: true,
      priority: profitRules.length + 1,
    });
  };

  return (
    <div className="pt-[56px] px-4">
      <div className="mb-6">
        <div className="flex items-center mb-4">
          <button
            title="Back to Config"
            type="button"
            onClick={() => navigate("/app/config")}
            className="mr-4 p-2 rounded-full hover:bg-gray-200"
          >
            <ArrowLeft size={20} />
          </button>
          <h2 className="text-xl font-semibold text-gray-900">
            Set Profit Configuration
          </h2>
        </div>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-gray-600 mt-1">
              Configure profit calculation methods and custom profit rules
            </p>
          </div>
          <div className="flex items-center space-x-4">
            <button
              onClick={handleReset}
              className="flex items-center space-x-2 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
            >
              <RefreshCw className="h-4 w-4" />
              <span>Reset</span>
            </button>
            <button
              onClick={handleSave}
              disabled={isLoading || isSaving}
              className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
            >
              <Save className="h-4 w-4" />
              <span>{isSaving ? "Saving..." : "Save Settings"}</span>
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Default Profit Settings */}
        <div className="bg-white border rounded-lg p-6">
          <div className="flex items-center space-x-2 mb-4">
            <TrendingUp className="h-5 w-5 text-blue-600" />
            <h3 className="text-lg font-semibold text-gray-900">
              Default Profit Settings
            </h3>
          </div>

          {/* Saved values — shown separately, not inside input fields */}
          <div className="mb-5 rounded-xl border border-slate-200 bg-gradient-to-br from-slate-50 to-white p-4 shadow-sm">
            <div className="mb-3 flex items-center gap-2">
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                <Percent className="h-3.5 w-3.5" />
              </span>
              <div>
                <p className="text-sm font-semibold text-slate-800">
                  Currently Saved
                </p>
                <p className="text-xs text-slate-500">
                  Default profit applied when category/item has no override
                </p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-lg border border-blue-100 bg-blue-50/70 px-3 py-3">
                <p className="text-xs font-medium uppercase tracking-wide text-blue-600">
                  Wholesale
                </p>
                <p className="mt-1 text-xl font-semibold text-slate-900">
                  {savedProfit.wholesale.method === "profit_percentage" &&
                  savedProfit.wholesale.value !== ""
                    ? `${Number(savedProfit.wholesale.value)}%`
                    : savedProfit.wholesale.method
                      ? savedProfit.wholesale.method
                      : "—"}
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  {savedProfit.wholesale.method === "profit_percentage"
                    ? "Profit percentage"
                    : savedProfit.wholesale.method
                      ? "Configured"
                      : "Not set"}
                </p>
              </div>
              <div className="rounded-lg border border-violet-100 bg-violet-50/70 px-3 py-3">
                <p className="text-xs font-medium uppercase tracking-wide text-violet-600">
                  Retailer
                </p>
                <p className="mt-1 text-xl font-semibold text-slate-900">
                  {savedProfit.retailer.method === "on_mrp"
                    ? "On MRP"
                    : savedProfit.retailer.method === "profit_percentage" &&
                        savedProfit.retailer.value !== ""
                      ? `${Number(savedProfit.retailer.value)}%`
                      : savedProfit.retailer.method
                        ? savedProfit.retailer.method
                        : "—"}
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  {savedProfit.retailer.method === "on_mrp"
                    ? "Sell at MRP"
                    : savedProfit.retailer.method === "profit_percentage"
                      ? "Profit percentage"
                      : savedProfit.retailer.method
                        ? "Configured"
                        : "Not set"}
                </p>
              </div>
            </div>
          </div>

          {/*  wholsel and retailer section */}
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Default Customer Type
              </label>

              <div className="flex items-center gap-6 mb-4">
                {/* Wholesale */}
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="customerType"
                    value="wholesale"
                    checked={profitConfig.customerType === "wholesale"}
                    onChange={(e) =>
                      setProfitConfig({
                        ...profitConfig,
                        customerType: e.target.value,
                      })
                    }
                    className="h-4 w-4 text-blue-600"
                  />
                  <span className="font-medium text-gray-700">Wholesale</span>
                </label>

                {/* Retailer */}
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="customerType"
                    value="retailer"
                    checked={profitConfig.customerType === "retailer"}
                    onChange={(e) =>
                      setProfitConfig({
                        ...profitConfig,
                        customerType: e.target.value,
                      })
                    }
                    className="h-4 w-4 text-blue-600"
                  />
                  <span className="font-medium text-gray-700">Retailer</span>
                </label>
              </div>

              {/* Wholesale Options */}
              {profitConfig.customerType === "wholesale" && (
                <>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Wholesale Profit Method
                  </label>

                  <div className="flex items-center gap-6 mb-3">
                    <label className="flex items-center gap-2">
                      <input
                        type="radio"
                        name="wholesaleMethod"
                        value="profit_percentage"
                        checked={
                          profitConfig.wholesale.method === "profit_percentage"
                        }
                        onChange={(e) =>
                          setProfitConfig({
                            ...profitConfig,
                            wholesale: {
                              method: e.target.value,
                              value: "",
                            },
                          })
                        }
                        className="h-4 w-4"
                      />
                      <span className="text-sm">Profit Percentage %</span>
                    </label>
                  </div>

                  {/* Wholesale Value Input */}
                  <input
                    type="number"
                    placeholder="Enter wholesale percentage"
                    value={profitConfig.wholesale.value}
                    onChange={(e) =>
                      setProfitConfig({
                        ...profitConfig,
                        wholesale: {
                          method:
                            profitConfig.wholesale.method || "profit_percentage",
                          value: e.target.value,
                        },
                      })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  />
                </>
              )}

              {/* Retailer Options */}
              {profitConfig.customerType === "retailer" && (
                <>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Retailer Profit Method
                  </label>

                  <div className="flex items-center gap-6 mb-3 flex-wrap">
                    {/* Profit Percentage */}
                    <label className="flex items-center gap-2">
                      <input
                        type="radio"
                        name="retailerMethod"
                        value="profit_percentage"
                        checked={
                          profitConfig.retailer.method === "profit_percentage"
                        }
                        onChange={(e) =>
                          setProfitConfig({
                            ...profitConfig,
                            retailer: {
                              method: e.target.value,
                              value: "",
                            },
                          })
                        }
                        className="h-4 w-4"
                      />
                      <span className="text-sm">Profit Percentage %</span>
                    </label>

                    {/* On MRP — auto 0 */}
                    <label className="flex items-center gap-2">
                      <input
                        type="radio"
                        name="retailerMethod"
                        value="on_mrp"
                        checked={profitConfig.retailer.method === "on_mrp"}
                        onChange={() =>
                          setProfitConfig({
                            ...profitConfig,
                            retailer: {
                              method: "on_mrp",
                              value: "0",
                            },
                          })
                        }
                        className="h-4 w-4"
                      />
                      <span className="text-sm">On MRP</span>
                    </label>
                  </div>

                  {/* Retailer Value Input (hide when on_mrp) */}
                  {profitConfig.retailer.method !== "on_mrp" && (
                    <input
                      type="number"
                      placeholder="Enter retailer percentage"
                      value={profitConfig.retailer.value}
                      onChange={(e) =>
                        setProfitConfig({
                          ...profitConfig,
                          retailer: {
                            method:
                              profitConfig.retailer.method ||
                              "profit_percentage",
                            value: e.target.value,
                          },
                        })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                    />
                  )}
                </>
              )}
            </div>

            {/* £££££££££££££££££££££££££££££££££££££££££££££££££££££££££ */}

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Profit Calculation Base
              </label>
              <select
                title="Profit Calculation Base"
                value={profitSettings.profitCalculationBase}
                onChange={(e) =>
                  setProfitSettings({
                    ...profitSettings,
                    profitCalculationBase: e.target.value,
                  })
                }
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="cost_price">Cost Price</option>
                <option value="last_purchase_price">Last Purchase Price</option>
                <option value="average_cost">Average Cost</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Rounding Method
                </label>
                <select
                  title="Rounding Method"
                  value={profitSettings.profitRoundingMethod}
                  onChange={(e) =>
                    setProfitSettings({
                      ...profitSettings,
                      profitRoundingMethod: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="round">Round</option>
                  <option value="floor">Round Down</option>
                  <option value="ceil">Round Up</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Decimal Places
                </label>
                <input
                  title="Decimal Places"
                  type="number"
                  min="0"
                  max="4"
                  value={profitSettings.profitDecimalPlaces}
                  onChange={(e) =>
                    setProfitSettings({
                      ...profitSettings,
                      profitDecimalPlaces: parseInt(e.target.value) || 2,
                    })
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Advanced Settings */}
        <div className="bg-white border rounded-lg p-6">
          <div className="flex items-center space-x-2 mb-4">
            <Calculator className="h-5 w-5 text-green-600" />
            <h3 className="text-lg font-semibold text-gray-900">
              Advanced Profit Options
            </h3>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium text-gray-700">
                Auto Calculate Selling Price
              </label>
              <input
                title="Auto Calculate Selling Price"
                type="checkbox"
                checked={profitSettings.autoCalculateSellingPrice}
                onChange={(e) =>
                  setProfitSettings({
                    ...profitSettings,
                    autoCalculateSellingPrice: e.target.checked,
                  })
                }
                className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
              />
            </div>

            <div className="flex items-center justify-between">
              <label className="text-sm font-medium text-gray-700">
                Show Profit in Vouchers
              </label>
              <input
                title="Show Profit in Vouchers"
                type="checkbox"
                checked={profitSettings.showProfitInVouchers}
                onChange={(e) =>
                  setProfitSettings({
                    ...profitSettings,
                    showProfitInVouchers: e.target.checked,
                  })
                }
                className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
              />
            </div>

            <div className="flex items-center justify-between">
              <label className="text-sm font-medium text-gray-700">
                Allow Negative Profit
              </label>
              <input
                title="Allow Negative Profit"
                type="checkbox"
                checked={profitSettings.allowNegativeProfit}
                onChange={(e) =>
                  setProfitSettings({
                    ...profitSettings,
                    allowNegativeProfit: e.target.checked,
                  })
                }
                className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
              />
            </div>

            <div className="flex items-center justify-between">
              <label className="text-sm font-medium text-gray-700">
                Enable Dynamic Pricing
              </label>
              <input
                title="Enable Dynamic Pricing"
                type="checkbox"
                checked={profitSettings.enableDynamicPricing}
                onChange={(e) =>
                  setProfitSettings({
                    ...profitSettings,
                    enableDynamicPricing: e.target.checked,
                  })
                }
                className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
              />
            </div>

            <div className="flex items-center justify-between">
              <label className="text-sm font-medium text-gray-700">
                Quantity Based Profit
              </label>
              <input
                title="Quantity Based Profit"
                type="checkbox"
                checked={profitSettings.enableQuantityBasedProfit}
                onChange={(e) =>
                  setProfitSettings({
                    ...profitSettings,
                    enableQuantityBasedProfit: e.target.checked,
                  })
                }
                className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
              />
            </div>

            <div className="flex items-center justify-between">
              <label className="text-sm font-medium text-gray-700">
                Customer Group Pricing
              </label>
              <input
                title="Customer Group Pricing"
                type="checkbox"
                checked={profitSettings.enableCustomerGroupPricing}
                onChange={(e) =>
                  setProfitSettings({
                    ...profitSettings,
                    enableCustomerGroupPricing: e.target.checked,
                  })
                }
                className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Custom Profit Rules Section */}
      <div className="mt-6 bg-white border rounded-lg p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-2">
            <Percent className="h-5 w-5 text-purple-600" />
            <h3 className="text-lg font-semibold text-gray-900">
              Stock Category Profit
            </h3>
          </div>
        </div>
        <p className="text-sm text-gray-600 mb-4">
          Set Wholesale and Retailer profit % for each stock category. These
          values come from Stock Categories and apply to all items under that
          category.
        </p>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse border border-gray-300">
            <thead>
              <tr className="bg-gray-50">
                <th className="border border-gray-300 px-4 py-2 text-left">
                  Stock Category
                </th>
                <th className="border border-gray-300 px-4 py-2 text-left">
                  Parent Category
                </th>
                <th className="border border-gray-300 px-4 py-2 text-left">
                  Wholesale Profit (%)
                </th>
                <th className="border border-gray-300 px-4 py-2 text-left">
                  Retailer Profit (%)
                </th>
              </tr>
            </thead>
            <tbody>
              {mappedData.length === 0 ? (
                <tr>
                  <td
                    colSpan={4}
                    className="border border-gray-300 px-4 py-4 text-center text-gray-500"
                  >
                    No stock categories found
                  </td>
                </tr>
              ) : (
                mappedData.map((row) => (
                  <tr key={row.id} className="hover:bg-gray-50">
                    <td className="border border-gray-300 px-4 py-2">
                      {row.categoryName}
                    </td>
                    <td className="border border-gray-300 px-4 py-2">
                      {row.groupName}
                    </td>
                    <td className="border border-gray-300 px-4 py-2">
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        placeholder="e.g. 2"
                        value={
                          row.wholesaleProfit !== null &&
                          row.wholesaleProfit !== undefined
                            ? row.wholesaleProfit
                            : ""
                        }
                        onChange={(e) =>
                          handleCategoryProfitChange(
                            row.id,
                            "wholesaleProfit",
                            e.target.value
                          )
                        }
                        className="w-full px-2 py-1 border border-gray-300 rounded"
                      />
                    </td>
                    <td className="border border-gray-300 px-4 py-2">
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        placeholder="e.g. 3"
                        value={
                          row.retailerProfit !== null &&
                          row.retailerProfit !== undefined
                            ? row.retailerProfit
                            : ""
                        }
                        onChange={(e) =>
                          handleCategoryProfitChange(
                            row.id,
                            "retailerProfit",
                            e.target.value
                          )
                        }
                        className="w-full px-2 py-1 border border-gray-300 rounded"
                      />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add/Edit Rule Modal */}
      {showAddRuleModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-2xl mx-4">
            <h3 className="text-lg font-semibold mb-4">
              {editingRule ? "Edit Profit Rule" : "Add New Profit Rule"}
            </h3>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Rule Name
                </label>
                <input
                  title="Rule Name"
                  type="text"
                  value={newRule.name || ""}
                  onChange={(e) =>
                    setNewRule({ ...newRule, name: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="Enter rule name"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Profit Type
                </label>
                <select
                  title="Profit Type"
                  value={newRule.type || "percentage"}
                  onChange={(e) =>
                    setNewRule({
                      ...newRule,
                      type: e.target.value as
                        | "percentage"
                        | "fixed_amount"
                        | "markup",
                    })
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="percentage">Percentage</option>
                  <option value="fixed_amount">Fixed Amount</option>
                  <option value="markup">Markup</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Profit Value ({newRule.type === "fixed_amount" ? "₹" : "%"})
                </label>
                <input
                  title="Profit Value"
                  type="number"
                  step="0.01"
                  value={newRule.value || 0}
                  onChange={(e) =>
                    setNewRule({
                      ...newRule,
                      value: parseFloat(e.target.value) || 0,
                    })
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Priority
                </label>
                <input
                  title="Priority"
                  type="number"
                  min="1"
                  value={newRule.priority || 1}
                  onChange={(e) =>
                    setNewRule({
                      ...newRule,
                      priority: parseInt(e.target.value) || 1,
                    })
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Min Quantity
                </label>
                <input
                  title="Min Quantity"
                  type="number"
                  min="0"
                  value={newRule.minQuantity || ""}
                  onChange={(e) =>
                    setNewRule({
                      ...newRule,
                      minQuantity: parseInt(e.target.value) || undefined,
                    })
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Max Quantity
                </label>
                <input
                  title="Max Quantity"
                  type="number"
                  min="0"
                  value={newRule.maxQuantity || ""}
                  onChange={(e) =>
                    setNewRule({
                      ...newRule,
                      maxQuantity: parseInt(e.target.value) || undefined,
                    })
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
            </div>

            <div className="mt-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Applicable Categories (comma separated)
              </label>
              <input
                title="Applicable Categories"
                type="text"
                value={newRule.applicableToCategories?.join(", ") || ""}
                onChange={(e) =>
                  setNewRule({
                    ...newRule,
                    applicableToCategories: e.target.value
                      .split(",")
                      .map((s) => s.trim())
                      .filter((s) => s),
                  })
                }
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="Electronics, Mobile, etc."
              />
            </div>

            <div className="flex items-center mt-4">
              <input
                title="Is Active"
                type="checkbox"
                checked={newRule.isActive || false}
                onChange={(e) =>
                  setNewRule({ ...newRule, isActive: e.target.checked })
                }
                className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded mr-2"
              />
              <label className="text-sm font-medium text-gray-700">
                Active
              </label>
            </div>

            <div className="flex justify-end space-x-4 mt-6">
              <button
                onClick={() => {
                  setShowAddRuleModal(false);
                  setEditingRule(null);
                  setNewRule({
                    id: crypto.randomUUID(),
                    name: "",
                    type: "percentage",
                    value: 0,
                    applicableToCategories: [],
                    applicableToItems: [],
                    isActive: true,
                    priority: profitRules.length + 1,
                  });
                }}
                className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={editingRule ? handleUpdateRule : handleAddRule}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                {editingRule ? "Update Rule" : "Add Rule"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Profit Calculation Examples */}
      <div className="mt-6 bg-blue-50 border border-blue-200 rounded-lg p-6">
        <div className="flex items-center space-x-2 mb-4">
          <DollarSign className="h-5 w-5 text-blue-600" />
          <h3 className="text-lg font-semibold text-blue-900">
            Profit Calculation Examples
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
          <div className="bg-white p-4 rounded-lg">
            <h4 className="font-medium text-gray-900 mb-2">
              Percentage Method
            </h4>
            <p className="text-gray-600">Cost Price: ₹1000</p>
            <p className="text-gray-600">Profit: 20%</p>
            <p className="font-medium text-green-600">Selling Price: ₹1200</p>
          </div>

          <div className="bg-white p-4 rounded-lg">
            <h4 className="font-medium text-gray-900 mb-2">
              Fixed Amount Method
            </h4>
            <p className="text-gray-600">Cost Price: ₹1000</p>
            <p className="text-gray-600">Profit: ₹300</p>
            <p className="font-medium text-green-600">Selling Price: ₹1300</p>
          </div>

          <div className="bg-white p-4 rounded-lg">
            <h4 className="font-medium text-gray-900 mb-2">Markup Method</h4>
            <p className="text-gray-600">Cost Price: ₹1000</p>
            <p className="text-gray-600">Markup: 25%</p>
            <p className="font-medium text-green-600">Selling Price: ₹1250</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SetProfit;
