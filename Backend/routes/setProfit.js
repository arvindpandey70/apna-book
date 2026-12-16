const express = require("express");
const router = express.Router();
const db = require("../db");

/* ======================================================
   🔥 AUTO MIGRATION (SERVER START PE)
====================================================== */
const ensureTableAndColumns = async () => {
  try {
    // 1️⃣ Table exist check
    await db.query(`
      CREATE TABLE IF NOT EXISTS set_profit (
        id INT AUTO_INCREMENT PRIMARY KEY,
        owner_type VARCHAR(50) NOT NULL,
        owner_id INT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // 2️⃣ Existing columns fetch
    const [columns] = await db.query(`
      SHOW COLUMNS FROM set_profit;
    `);

    const columnNames = columns.map((c) => c.Field);

    // 3️⃣ Required columns list (making them nullable to avoid 'no default value' errors)
    const requiredColumns = [
      { name: "wholesale_method", type: "VARCHAR(50) NULL" },
      { name: "wholesale_value", type: "DECIMAL(10,2) NULL" },
      { name: "retailer_method", type: "VARCHAR(50) NULL" },
      { name: "retailer_value", type: "DECIMAL(10,2) NULL" },
      { name: "customer_type", type: "VARCHAR(50) NULL" },
      { name: "method", type: "VARCHAR(50) NULL" },
      { name: "value", type: "DECIMAL(10,2) NULL" },
      { name: "calculation_base", type: "VARCHAR(50) NULL DEFAULT 'cost_price'" },
      { name: "rounding_method", type: "VARCHAR(20) NULL DEFAULT 'round'" },
      { name: "decimal_places", type: "INT NULL DEFAULT 2" },
      { name: "auto_calculate_selling_price", type: "TINYINT(1) NULL DEFAULT 1" },
      { name: "show_profit_in_vouchers", type: "TINYINT(1) NULL DEFAULT 1" },
      { name: "allow_negative_profit", type: "TINYINT(1) NULL DEFAULT 0" },
      { name: "enable_dynamic_pricing", type: "TINYINT(1) NULL DEFAULT 0" },
      { name: "enable_quantity_based_profit", type: "TINYINT(1) NULL DEFAULT 0" },
      { name: "enable_customer_group_pricing", type: "TINYINT(1) NULL DEFAULT 0" },
    ];

    // 4️⃣ Add missing columns or update existing to be nullable
    for (const col of requiredColumns) {
      if (!columnNames.includes(col.name)) {
        await db.query(`
          ALTER TABLE set_profit
          ADD COLUMN ${col.name} ${col.type};
        `);
      } else {
        // Force existing columns to be nullable if they weren't before
        await db.query(`
          ALTER TABLE set_profit
          MODIFY COLUMN ${col.name} ${col.type};
        `);
      }
    }

    // 5️⃣ Ensure unique index on owner_type + owner_id so we can upsert
    try {
      const [existingIndex] = await db.query(
        "SHOW INDEX FROM set_profit WHERE Key_name = 'uq_owner'"
      );
      if (!existingIndex || existingIndex.length === 0) {
        await db.query(
          `ALTER TABLE set_profit ADD UNIQUE KEY uq_owner (owner_type, owner_id)`
        );
      }
    } catch (err) {
      // If index exists or any error, just log and continue
      console.log("ℹ️ uq_owner index check/create skipped or failed:", err.message || err);
    }

  } catch (err) {
    console.error("❌ Migration error:", err);
  }
};

const ensureCategoryProfitColumns = async () => {
  try {
    const ensureColumn = async (table, column, definition) => {
      const [rows] = await db.query(
        `
        SELECT COUNT(*) AS count
        FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE()
          AND TABLE_NAME = ?
          AND COLUMN_NAME = ?
        `,
        [table, column]
      );
      if (rows[0].count === 0) {
        await db.query(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
      }
    };

    await ensureColumn("stock_categories", "wholesale_profit", "DECIMAL(10,2) NULL");
    await ensureColumn("stock_categories", "retailer_profit", "DECIMAL(10,2) NULL");
    await ensureColumn("stock_items", "wholesale_profit", "DECIMAL(10,2) NULL");
    await ensureColumn("stock_items", "retailer_profit", "DECIMAL(10,2) NULL");
  } catch (err) {
    console.error("❌ Category/item profit column migration error:", err);
  }
};

// 🔥 RUN MIGRATION ON SERVER START
ensureTableAndColumns();
ensureCategoryProfitColumns();

const parseNumeric = (v, fallback = 0) => {
  if (v === null || v === undefined || v === "") return fallback;
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
};

const parseBool = (v, fallback = 0) => {
  if (v === null || v === undefined || v === "") return fallback;
  if (typeof v === "boolean") return v ? 1 : 0;
  if (v === "true" || v === "1" || v === 1) return 1;
  if (v === "false" || v === "0" || v === 0) return 0;
  return fallback;
};

const applyRounding = (amount, roundingMethod = "round", decimalPlaces = 2) => {
  const places = Number.isFinite(Number(decimalPlaces)) ? Number(decimalPlaces) : 2;
  const factor = Math.pow(10, places);
  const method = roundingMethod || "round";
  let rounded;
  if (method === "floor") rounded = Math.floor(amount * factor) / factor;
  else if (method === "ceil") rounded = Math.ceil(amount * factor) / factor;
  else rounded = Math.round(amount * factor) / factor;
  return Number(rounded.toFixed(places));
};

/**
 * Resolve profit by priority: Item > Category > Default
 */
const resolveProfitForCustomerType = ({
  customerType,
  itemWholesale,
  itemRetailer,
  categoryWholesale,
  categoryRetailer,
  defaultWholesaleMethod,
  defaultWholesaleValue,
  defaultRetailerMethod,
  defaultRetailerValue,
}) => {
  const type = customerType === "retailer" ? "retailer" : "wholesale";

  if (type === "wholesale") {
    if (itemWholesale !== null && itemWholesale !== undefined && itemWholesale !== "") {
      return {
        method: "profit_percentage",
        value: Number(itemWholesale),
        source: "item",
      };
    }
    if (categoryWholesale !== null && categoryWholesale !== undefined && categoryWholesale !== "") {
      return {
        method: "profit_percentage",
        value: Number(categoryWholesale),
        source: "category",
      };
    }
    return {
      method: defaultWholesaleMethod || "",
      value: Number(defaultWholesaleValue || 0),
      source: "default",
    };
  }

  if (itemRetailer !== null && itemRetailer !== undefined && itemRetailer !== "") {
    return {
      method: "profit_percentage",
      value: Number(itemRetailer),
      source: "item",
    };
  }
  if (categoryRetailer !== null && categoryRetailer !== undefined && categoryRetailer !== "") {
    return {
      method: "profit_percentage",
      value: Number(categoryRetailer),
      source: "category",
    };
  }
  return {
    method: defaultRetailerMethod || "",
    value: Number(defaultRetailerValue || 0),
    source: "default",
  };
};

/* ======================================================
   🔥 SAVE / UPDATE PROFIT (WHOLESALE + RETAILER + SETTINGS)
====================================================== */
router.put("/", async (req, res) => {
  try {
    let {
      wholesale_method,
      wholesale_value,
      retailer_method,
      retailer_value,
      customer_type,
      calculation_base,
      rounding_method,
      decimal_places,
      auto_calculate_selling_price,
      show_profit_in_vouchers,
      allow_negative_profit,
      enable_dynamic_pricing,
      enable_quantity_based_profit,
      enable_customer_group_pricing,
      ownerType,
      ownerId,
    } = req.body;

    if (!ownerType || !ownerId) {
      return res.status(400).json({
        success: false,
        message: "Owner information missing",
      });
    }

    // Normalize values: empty string -> null for methods, numeric parse for values
    wholesale_method = wholesale_method || null;
    retailer_method = retailer_method || null;

    wholesale_value = parseNumeric(wholesale_value);
    retailer_value = parseNumeric(retailer_value);

    // Auto-set percentage method when a value is provided without a method
    if (!wholesale_method && wholesale_value > 0) {
      wholesale_method = "profit_percentage";
    }
    if (!retailer_method && retailer_value > 0) {
      retailer_method = "profit_percentage";
    }

    calculation_base = calculation_base || "cost_price";
    rounding_method = rounding_method || "round";
    decimal_places = parseNumeric(decimal_places, 2);
    customer_type = customer_type || "wholesale";

    auto_calculate_selling_price = parseBool(auto_calculate_selling_price, 1);
    show_profit_in_vouchers = parseBool(show_profit_in_vouchers, 1);
    allow_negative_profit = parseBool(allow_negative_profit, 0);
    enable_dynamic_pricing = parseBool(enable_dynamic_pricing, 0);
    enable_quantity_based_profit = parseBool(enable_quantity_based_profit, 0);
    enable_customer_group_pricing = parseBool(enable_customer_group_pricing, 0);

    // Use INSERT ... ON DUPLICATE KEY UPDATE to upsert both wholesale & retailer values atomically
    await db.query(
      `INSERT INTO set_profit (
         wholesale_method, wholesale_value, retailer_method, retailer_value,
         customer_type, calculation_base, rounding_method, decimal_places,
         auto_calculate_selling_price, show_profit_in_vouchers, allow_negative_profit,
         enable_dynamic_pricing, enable_quantity_based_profit, enable_customer_group_pricing,
         owner_type, owner_id
       )
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         wholesale_method = VALUES(wholesale_method),
         wholesale_value = VALUES(wholesale_value),
         retailer_method = VALUES(retailer_method),
         retailer_value = VALUES(retailer_value),
         customer_type = VALUES(customer_type),
         calculation_base = VALUES(calculation_base),
         rounding_method = VALUES(rounding_method),
         decimal_places = VALUES(decimal_places),
         auto_calculate_selling_price = VALUES(auto_calculate_selling_price),
         show_profit_in_vouchers = VALUES(show_profit_in_vouchers),
         allow_negative_profit = VALUES(allow_negative_profit),
         enable_dynamic_pricing = VALUES(enable_dynamic_pricing),
         enable_quantity_based_profit = VALUES(enable_quantity_based_profit),
         enable_customer_group_pricing = VALUES(enable_customer_group_pricing)`,
      [
        wholesale_method,
        wholesale_value,
        retailer_method,
        retailer_value,
        customer_type,
        calculation_base,
        rounding_method,
        decimal_places,
        auto_calculate_selling_price,
        show_profit_in_vouchers,
        allow_negative_profit,
        enable_dynamic_pricing,
        enable_quantity_based_profit,
        enable_customer_group_pricing,
        ownerType,
        ownerId,
      ]
    );

    const [rows] = await db.query(
      `SELECT
        wholesale_method,
        wholesale_value,
        retailer_method,
        retailer_value,
        customer_type,
        calculation_base,
        rounding_method,
        decimal_places,
        auto_calculate_selling_price,
        show_profit_in_vouchers,
        allow_negative_profit,
        enable_dynamic_pricing,
        enable_quantity_based_profit,
        enable_customer_group_pricing
       FROM set_profit
       WHERE owner_id = ? AND owner_type = ?
       LIMIT 1`,
      [ownerId, ownerType]
    );

    return res.json({
      success: true,
      message: "Profit configuration saved successfully",
      data: rows[0] || null,
    });
  } catch (error) {
    console.error("🔥 Save error:", error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
});

/* ======================================================
   🔍 RESOLVE PROFIT FOR ITEM / CATEGORY / DEFAULT
   Must be registered BEFORE /:ownerId/:ownerType
====================================================== */
router.get("/resolve/:ownerId/:ownerType", async (req, res) => {
  try {
    const { ownerId, ownerType } = req.params;
    const { itemId, categoryId, customerType } = req.query;
    const type = customerType === "retailer" ? "retailer" : "wholesale";

    const [defaults] = await db.query(
      `SELECT
        wholesale_method, wholesale_value, retailer_method, retailer_value,
        calculation_base, rounding_method, decimal_places
       FROM set_profit
       WHERE owner_id = ? AND owner_type = ?
       LIMIT 1`,
      [ownerId, ownerType]
    );
    const def = defaults[0] || {};

    let itemWholesale = null;
    let itemRetailer = null;
    let categoryWholesale = null;
    let categoryRetailer = null;
    let resolvedCategoryId = categoryId || null;

    if (itemId) {
      const [items] = await db.query(
        `SELECT s.wholesale_profit, s.retailer_profit, s.categoryId,
                c.wholesale_profit AS category_wholesale_profit,
                c.retailer_profit AS category_retailer_profit
         FROM stock_items s
         LEFT JOIN stock_categories c ON s.categoryId = c.id
         WHERE s.id = ?
         LIMIT 1`,
        [itemId]
      );
      if (items[0]) {
        itemWholesale = items[0].wholesale_profit;
        itemRetailer = items[0].retailer_profit;
        categoryWholesale = items[0].category_wholesale_profit;
        categoryRetailer = items[0].category_retailer_profit;
        resolvedCategoryId = items[0].categoryId || resolvedCategoryId;
      }
    } else if (categoryId) {
      const [cats] = await db.query(
        `SELECT wholesale_profit, retailer_profit FROM stock_categories WHERE id = ? LIMIT 1`,
        [categoryId]
      );
      if (cats[0]) {
        categoryWholesale = cats[0].wholesale_profit;
        categoryRetailer = cats[0].retailer_profit;
      }
    }

    const resolveArgs = {
      itemWholesale,
      itemRetailer,
      categoryWholesale,
      categoryRetailer,
      defaultWholesaleMethod: def.wholesale_method,
      defaultWholesaleValue: def.wholesale_value,
      defaultRetailerMethod: def.retailer_method,
      defaultRetailerValue: def.retailer_value,
    };
    const resolved = resolveProfitForCustomerType({
      customerType: type,
      ...resolveArgs,
    });
    const wholesale = resolveProfitForCustomerType({
      customerType: "wholesale",
      ...resolveArgs,
    });
    const retailer = resolveProfitForCustomerType({
      customerType: "retailer",
      ...resolveArgs,
    });

    res.json({
      success: true,
      data: {
        customerType: type,
        method: resolved.method,
        value: resolved.value,
        source: resolved.source,
        categoryId: resolvedCategoryId,
        calculation_base: def.calculation_base || "cost_price",
        rounding_method: def.rounding_method || "round",
        decimal_places: def.decimal_places ?? 2,
        wholesale,
        retailer,
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: "Server error" });
  }
});

/* ======================================================
   🔍 GET PROFIT CONFIG (VOUCHER KE LIYE)
====================================================== */
router.get("/:ownerId/:ownerType", async (req, res) => {
  try {
    const { ownerId, ownerType } = req.params;

    const [rows] = await db.query(
      `SELECT
        wholesale_method,
        wholesale_value,
        retailer_method,
        retailer_value,
        customer_type,
        calculation_base,
        rounding_method,
        decimal_places,
        auto_calculate_selling_price,
        show_profit_in_vouchers,
        allow_negative_profit,
        enable_dynamic_pricing,
        enable_quantity_based_profit,
        enable_customer_group_pricing
       FROM set_profit
       WHERE owner_id = ? AND owner_type = ?
       LIMIT 1`,
      [ownerId, ownerType]
    );

    res.json({
      success: true,
      data: rows[0] || null,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false });
  }
});

module.exports = router;
module.exports.resolveProfitForCustomerType = resolveProfitForCustomerType;
module.exports.applyRounding = applyRounding;
