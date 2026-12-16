export type ProfitSource = "item" | "category" | "default";

export type ResolvedProfit = {
  method: string;
  value: number;
  source: ProfitSource;
};

export type DefaultProfitConfig = {
  wholesale_method?: string | null;
  wholesale_value?: number | string | null;
  retailer_method?: string | null;
  retailer_value?: number | string | null;
  calculation_base?: string | null;
  rounding_method?: string | null;
  decimal_places?: number | string | null;
};

const hasProfitValue = (v: unknown) =>
  v !== null && v !== undefined && v !== "" && Number.isFinite(Number(v));

/**
 * Priority: Item Level > Category Level > Default Settings
 */
export function resolveProfit(
  customerType: "wholesale" | "retailer" | string,
  item: {
    wholesale_profit?: number | string | null;
    retailer_profit?: number | string | null;
    category_wholesale_profit?: number | string | null;
    category_retailer_profit?: number | string | null;
  } | null | undefined,
  defaults: DefaultProfitConfig | null | undefined
): ResolvedProfit {
  const type = customerType === "retailer" ? "retailer" : "wholesale";
  const itemVal = type === "wholesale" ? item?.wholesale_profit : item?.retailer_profit;
  const catVal =
    type === "wholesale"
      ? item?.category_wholesale_profit
      : item?.category_retailer_profit;

  if (hasProfitValue(itemVal)) {
    return {
      method: "profit_percentage",
      value: Number(itemVal),
      source: "item",
    };
  }

  if (hasProfitValue(catVal)) {
    return {
      method: "profit_percentage",
      value: Number(catVal),
      source: "category",
    };
  }

  if (type === "wholesale") {
    return {
      method: defaults?.wholesale_method || "",
      value: Number(defaults?.wholesale_value || 0),
      source: "default",
    };
  }

  return {
    method: defaults?.retailer_method || "",
    value: Number(defaults?.retailer_value || 0),
    source: "default",
  };
}

export function applyRounding(
  amount: number,
  roundingMethod: string = "round",
  decimalPlaces: number = 2
): number {
  const places = Number.isFinite(Number(decimalPlaces)) ? Number(decimalPlaces) : 2;
  const factor = Math.pow(10, places);
  let rounded: number;
  if (roundingMethod === "floor") rounded = Math.floor(amount * factor) / factor;
  else if (roundingMethod === "ceil") rounded = Math.ceil(amount * factor) / factor;
  else rounded = Math.round(amount * factor) / factor;
  return Number(rounded.toFixed(places));
}

export function applyProfitToRate(
  baseRate: number,
  mrp: number,
  customerType: string,
  method: string,
  value: number,
  roundingMethod: string = "round",
  decimalPlaces: number = 2
): number {
  if (customerType === "retailer" && method === "on_mrp") {
    return mrp > 0 ? mrp : baseRate;
  }

  if (method === "profit_percentage" && Number(value) > 0) {
    const selling = baseRate + (baseRate * Number(value)) / 100;
    return applyRounding(selling, roundingMethod, decimalPlaces);
  }

  return baseRate;
}

export function getProfitOwnerKeys() {
  const ownerType = localStorage.getItem("supplier") || "admin";
  const ownerId =
    ownerType === "employee"
      ? localStorage.getItem("employee_id")
      : localStorage.getItem("user_id");
  return { ownerType, ownerId };
}
