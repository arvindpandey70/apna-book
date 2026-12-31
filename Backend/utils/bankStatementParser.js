/**
 * Utility functions for Bank Statement Extraction & Party Name Parsing (Backend)
 */

function normalizeTransactionText(text) {
  if (!text) return "";
  return String(text)
    .replace(/[\r\n]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function detectTransactionType(details) {
  if (!details) return "UNKNOWN";
  const upper = String(details).toUpperCase();
  if (/\bRTGS\b/.test(upper)) return "RTGS";
  if (/\bNEFT\b/.test(upper)) return "NEFT";
  if (/\bIMPS\b/.test(upper)) return "IMPS";
  if (/\bUPI\b/.test(upper)) return "UPI";
  if (/\bCLG\b|\bCLEARING\b/.test(upper)) return "CLG";
  if (/\bTRF\b|\bTRANSFER\b|\bFT\b/.test(upper)) return "TRF";
  if (/\bCHQ\b|\bCHEQUE\b/.test(upper)) return "CHEQUE";
  if (/\bATM\b/.test(upper)) return "ATM";
  if (/\bPOS\b/.test(upper)) return "POS";
  if (/\bINF\b|\bINB\b/.test(upper)) return "NET BANKING";
  return "OTHER";
}

function getNameScore(name) {
  let score = name.length;
  if (/\d/.test(name)) score -= 20;
  if (name.includes(" ")) score += 10;
  if (/[A-Z]\.[A-Z]/i.test(name) || /\b[A-Z]\s+[A-Z]\b/i.test(name)) score += 15;
  if (
    /TRADERS|CORP|CONSTRUCTIONS|MULTICOM|ENTERPRISES|SERVICES|SOLUTIONS|PVT|LTD|LIMITED|COMPANY|INDUSTRIES|WORKS|STORE|STORES|AGENCY|AGENCIES/i.test(
      name
    )
  ) {
    score += 20;
  }
  return score;
}

const IFSC_BANK_CODES = new Set([
  "SBIN", "UTIB", "HDFC", "ICIC", "YESB", "KKBK", "BKID", "PUNB", "BARB",
  "CNRB", "UBIN", "IDIB", "IOBA", "MAHB", "UCBA", "PSIB", "INDB", "FDRL",
  "KARB", "CBIN", "AIRP", "IPOS", "FINO", "GBCB", "AUBL", "PYTM", "SIBL",
  "TMBL", "HSBC", "SCBL", "CITI", "IDFB", "RATN", "DBSS", "ESFB", "CIUB",
  "DCBL", "BDBL", "JAKA", "SRCB", "JSFB", "NKGS",
]);

function repairWrappedName(name) {
  const parts = String(name)
    .replace(/[*]+/g, " ")
    .split(/\s+/)
    .map((part) => part.replace(/^[^A-Za-z0-9]+|[^A-Za-z0-9.]+$/g, ""))
    .filter(Boolean);
  if (parts.length === 0) return "";

  const out = [];
  for (let i = 0; i < parts.length; i++) {
    const token = parts[i];
    const prev = out[out.length - 1];
    const isLast = i === parts.length - 1;
    const prevIsTitle = !!prev && /^(mr|mrs|ms|dr|shri|smt)\.?$/i.test(prev);
    const prevLetters = prev ? prev.replace(/[^A-Za-z]/g, "").length : 0;
    const glueFragment =
      prev &&
      !prevIsTitle &&
      /^[A-Za-z]+$/.test(token) &&
      ((token.length <= 2 && !isLast && prevLetters >= 3) ||
        (token.length === 3 && prevLetters >= 2 && prevLetters <= 3));
    if (glueFragment) {
      out[out.length - 1] = prev + token;
    } else {
      out.push(token);
    }
  }
  return out.join(" ").trim();
}

function isKeywordOnly(value) {
  const left = String(value)
    .replace(
      /\b(RTGS|NEFT|IMPS|UTR|NO|REMT|THRU|THROUGH|CHQ|CHEQUE|DEP|TFR|CASH|CAS|CR|DR|PAYM|PAYMENT|SENT|UPI|INB|INF|REF|NUMBER|BY|TO|OF|THE|AND|FOR|TRANSFER|DEPOSIT|WITHDRAWAL|ATM|POS|TRF|CLG|FT|BILL|INVOICE)\b/gi,
      " "
    )
    .replace(/[^A-Za-z]+/g, " ")
    .trim();
  return left.length < 2;
}

function extractPartyName(transactionDetails) {
  if (!transactionDetails) return "";

  let normalized = normalizeTransactionText(transactionDetails);
  normalized = normalized
    .replace(/\s+AT\s+\d{3,8}\b(?:\s+[A-Za-z]+)*\s*$/i, "")
    .trim();

  const finish = (name) => {
    const repaired = repairWrappedName(name)
      .replace(/^(?:TO|BY)\s+(?:CASH\s+)?/i, "")
      .replace(/\s+(?:DEP\s+TFR|REMT\s+THRU\s+CHQ|CAS\s+CASH\s+CHEQUE)\s*$/i, "")
      .trim();
    if (!repaired || isKeywordOnly(repaired)) return "";
    if (/^(paym|payment|pay|sent|upi|cr|dr)$/i.test(repaired)) return "";
    return repaired;
  };

  const upi = normalized.match(
    /UPI\s*\/\s*(?:(?:CR|DR|P2M|P2A)\s*\/\s*[^/\s]+|[^/\s]+\s*\/\s*(?:CR|DR|P2M|P2A))\s*\/\s*([^/]+)/i
  );
  if (upi && upi[1]) {
    const name = finish(upi[1]);
    if (name) return name;
  }

  const upiDash = normalized.match(
    /\bUPI\s*-\s*(?:(?:CR|DR|P2M|P2A|\d{6,})\s*-\s*)*([A-Za-z][A-Za-z .&']*?)(?:\s*-|$)/i
  );
  if (upiDash && upiDash[1]) {
    const name = finish(upiDash[1]);
    if (name) return name;
  }

  const neft = normalized.match(
    /(?:IB|UNAWB)?(?:NEFT|IMPS|RTGS)\s*[*\/-]\s*(?:(?:CR|DR|P2A|P2M)\s*[*\/-]\s*(?:[A-Z]{4}0[A-Z0-9]{6}\s*[*\/-]\s*)?[A-Z0-9]+|[A-Z0-9]+\s*[*\/-]\s*[A-Z0-9]+)\s*[*\/-]\s*([A-Za-z][^*/-]*?)(?:\s*[*\/-]|$)/i
  );
  if (neft && neft[1]) {
    const name = finish(neft[1]);
    if (name) return name;
  }

  const nach = normalized.match(
    /\b(?:NACH|ECS|ACH)(?:\s+(?:DR|CR|D|C|INW|OUTW|DEBIT|CREDIT|RETURN|CHQ))*\s*[-:/]\s*([A-Za-z][A-Za-z0-9 .&']*?)(?:\s+\d+\s*$|\s*[-/]|$)/i
  );
  if (nach && nach[1] && !/\d{6,}/.test(nach[1])) {
    const name = finish(nach[1]);
    if (name) return name;
  }

  const pos = normalized.match(
    /\b(?:POS|ATM\s*WDL)\s+[\dX*]{6,}\s+([A-Za-z][A-Za-z0-9 .&']*)/i
  );
  if (pos && pos[1]) {
    const name = finish(pos[1]);
    if (name) return name;
  }

  if (/\bSMS\s*CHRG?S?/i.test(normalized)) return "SMS Charges";
  if (/\bATM\s+(?:CARD\s+)?MAINT(?:ENANCE)?\s+CHARGE/i.test(normalized)) return "ATM Card Maint Charge";
  if (/\bNACH\s+MANDATE\s+REG\s+CHG/i.test(normalized)) return "NACH Mandate Charge";
  if (/\b(?:CONSOLIDATED\s+CHARGES|MIN(?:IMUM)?\s+BAL(?:ANCE)?\s+CHRG?S?)/i.test(normalized)) return "Bank Charges";

  const inb = normalized.match(
    /\bINB\b[\s\S]*?\bOF\s+([A-Za-z][A-Za-z .&']{2,})/i
  );
  if (inb && inb[1]) {
    const name = finish(inb[1]);
    if (name) return name;
  }

  const cashCheque = normalized.match(
    /\bCASH\s+CHEQUE\s+([A-Za-z][A-Za-z .]{2,})/i
  );
  if (cashCheque && cashCheque[1]) {
    const name = finish(cashCheque[1]);
    if (name) return name;
  }

  // TO/BY CASH CHETLAL KUMHAR | BY CASH-4805-SELF | BY CASH-4741- MITHILESH KUMAR JHA
  const toByCash = normalized.match(
    /\b(?:TO|BY)\s+CASH(?:\s*[-/]\s*\d+)?\s*[-/ ]\s*([A-Za-z][A-Za-z .&']{1,})/i
  );
  if (toByCash && toByCash[1]) {
    const name = finish(toByCash[1]);
    if (name) return name;
  }

  if (/\bRTGS\b/i.test(normalized) && !/[/*]/.test(normalized)) {
    const without = normalized
      .replace(/\b[A-Z]{4}[A-Z0-9]*\d{8,}\b/gi, "")
      .replace(
        /\b(REMT|THRU|THROUGH|CHQ|CHEQUE|RTGS|UTR|NO|DEP|TFR|CAS|CASH)\b/gi,
        " "
      )
      .replace(/[:]+/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    return finish(without);
  }

  normalized = normalized
    .replace(
      /^(?:DEP(?:OSIT)?\s+TFR|DEPOSIT\s+TRANSFER|REMT\s+THRU\s+CHQ|CAS\s+CASH\s+CHEQUE|(?:TO|BY)\s+CASH)\s+/i,
      ""
    )
    .trim();

  let segments = normalized.split(/[/*]+/).map((s) => s.trim()).filter(Boolean);

  if (segments.length <= 1) {
    if (normalized.includes(" - ")) {
      segments = normalized.split(" - ").map((s) => s.trim()).filter(Boolean);
    } else if (normalized.includes(":")) {
      segments = normalized.split(":").map((s) => s.trim()).filter(Boolean);
    }
  }

  const TYPE_CODES = new Set([
    "NEFT",
    "RTGS",
    "IMPS",
    "IBNEFT",
    "IBRTGS",
    "IMPSUAIB",
    "UNAWB",
    "UNAWBNEFT",
    "UNAWBRTGS",
    "TRF",
    "CLG",
    "UPI",
    "INF",
    "INFT",
    "FT",
    "ACH",
    "NACH",
    "ECS",
    "MMT",
    "BIL",
    "ONL",
    "INW",
    "OUTW",
    "EBANK",
    "SOL",
    "DD",
    "INB",
    "MOB",
    "MB",
    "POS",
    "ATM",
    "INT",
    "SK",
    "P2A",
    "P2M",
    "P2V",
    "WDL",
    "DEP",
    "TR",
    "TP",
    "BY",
    "TO",
    "TRANSFER",
    "CLEARING",
    "PAYMENT",
    "RECEIPT",
    "CREDIT",
    "DEBIT",
    "CR",
    "DR",
    "PAYM",
    "SENT",
  ]);

  const BANK_PATTERNS = [
    /HSBC(\s+BANK)?/i,
    /ICICI(\s+BANK)?/i,
    /HDFC(\s+BANK)?/i,
    /STATE\s+BANK(\s+OF\s+INDIA)?/i,
    /\bSBI\b/i,
    /BANK\s+OF\s+INDIA/i,
    /\bBOI\b/i,
    /PUNJAB\s+NATIONAL\s+BANK/i,
    /\bPNB\b/i,
    /BANK\s+OF\s+BARODA/i,
    /\bBOB\b/i,
    /CANARA(\s+BANK)?/i,
    /UNION\s+BANK(\s+OF\s+INDIA)?/i,
    /INDIAN\s+BANK/i,
    /ALLAHABA(D)?(\s+BANK)?/i,
    /AXIS(\s+BANK)?/i,
    /KOTAK(\s+MAHINDRA)?(\s+BANK)?/i,
    /IDBI(\s+BANK)?/i,
    /YES\s+BANK/i,
    /FEDERAL\s+BANK/i,
    /INDUSIND(\s+BANK)?/i,
    /BANDHAN\s+BANK/i,
    /CENTRAL\s+BANK(\s+OF\s+INDIA)?/i,
    /UCO\s+BANK/i,
    /\bBANK\b/i,
  ];

  const NOISE_PATTERNS = [
    /^BY\s+CHQ$/i,
    /^CHQ$/i,
    /^CHEQUE$/i,
    /^FUNDTRAN$/i,
    /^FUND\s+TRAN$/i,
    /^FUND\s+TRANSFER$/i,
    /^ATTN$/i,
    /^ATTEN$/i,
    /^INVOICE/i,
    /^VENDOR/i,
    /^REF/i,
    /^NO$/i,
    /^NUM$/i,
    /^\d{4}NEFT/i,
    /^MP\s+TRADERS/i,
    /^PAYM(ENT)?$/i,
    /^SENT$/i,
    /^CR$/i,
    /^DR$/i,
    /^AT\s+\d+/i,
  ];

  const filteredSegments = [];

  for (const seg of segments) {
    let cleanSeg = seg.trim();
    const uaibMatch = cleanSeg.match(/^UAIB([A-Za-z][A-Za-z .]{1,})$/);
    if (uaibMatch && uaibMatch[1]) cleanSeg = uaibMatch[1].trim();
    const upperSeg = cleanSeg.toUpperCase();

    if (TYPE_CODES.has(upperSeg)) continue;
    if (IFSC_BANK_CODES.has(upperSeg)) continue;
    if (isKeywordOnly(cleanSeg)) continue;
    if (/^\d+$/.test(cleanSeg)) continue;

    const letters = (cleanSeg.match(/[A-Za-z]/g) || []).length;
    const digits = (cleanSeg.match(/\d/g) || []).length;
    if (digits >= 4 && digits >= letters) continue;

    // Filter numeric ref / account / phone numbers (e.g. 91995592...)
    const numericOnly = cleanSeg.replace(/[^0-9]/g, "");
    if (numericOnly.length >= 5 && /^\d/.test(cleanSeg) && numericOnly.length >= cleanSeg.replace(/\./g, "").length / 2) {
      continue;
    }

    if (
      /^[A-Z0-9]{8,35}$/i.test(cleanSeg) &&
      /\d/.test(cleanSeg) &&
      /[A-Z]/i.test(cleanSeg)
    ) {
      if (!cleanSeg.includes(" ") && !cleanSeg.includes(".")) {
        continue;
      }
    }

    if (/^\d{3,}[A-Z]+/i.test(cleanSeg)) continue;

    let isBank = false;
    for (const bp of BANK_PATTERNS) {
      if (bp.test(cleanSeg)) {
        const withoutBank = cleanSeg.replace(bp, "").trim();
        if (!withoutBank || withoutBank.length < 3) {
          isBank = true;
          break;
        }
      }
    }
    if (isBank) continue;

    let isNoise = false;
    for (const np of NOISE_PATTERNS) {
      if (np.test(cleanSeg)) {
        isNoise = true;
        break;
      }
    }
    if (isNoise) continue;

    if (!/[A-Za-z0-9]/.test(cleanSeg)) continue;

    filteredSegments.push(cleanSeg);
  }

  if (filteredSegments.length === 1) {
    return finish(filteredSegments[0]);
  }

  if (filteredSegments.length > 1) {
    const best = filteredSegments.reduce((acc, curr) => {
      const accScore = getNameScore(acc);
      const currScore = getNameScore(curr);
      return currScore > accScore ? curr : acc;
    }, filteredSegments[0]);
    return finish(best);
  }

  if (segments.length >= 2 && filteredSegments.length === 0) {
    return "";
  }

  let fallback = normalized;
  fallback = fallback.replace(
    /^(RTGS|NEFT|IMPS|TRF|CLG|UPI|INF|FT)\s*[\/\-:]\s*/i,
    ""
  );
  fallback = fallback.replace(
    /[\/\-:]\s*(BY CHQ|FundTran|ATTN|Invoice).*$/i,
    ""
  );
  if (isKeywordOnly(fallback)) return "";
  return finish(fallback);
}

/** Keep narration short (default max 20 words). */
function limitNarrationWords(text, maxWords = 20) {
  if (!text) return "";
  const words = String(text)
    .replace(/[\r\n]+/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length <= maxWords) return words.join(" ");
  return words.slice(0, maxWords).join(" ");
}

function validateStatementTotals(rows) {
  let totalDebit = 0;
  let totalCredit = 0;
  let lastBalance = null;

  (rows || []).forEach((r) => {
    totalDebit += Number(r.debit || r.Debit || 0);
    totalCredit += Number(r.credit || r.Credit || 0);
    const balVal = r.balance !== undefined ? r.balance : r.Balance;
    if (balVal !== undefined && balVal !== null && balVal !== "") {
      const b =
        typeof balVal === "number"
          ? balVal
          : parseFloat(String(balVal).replace(/,/g, ""));
      if (!isNaN(b)) {
        lastBalance = b;
      }
    }
  });

  return {
    totalDebit: Number(totalDebit.toFixed(2)),
    totalCredit: Number(totalCredit.toFixed(2)),
    closingBalance: lastBalance,
    rowCount: (rows || []).length,
  };
}

module.exports = {
  normalizeTransactionText,
  detectTransactionType,
  extractPartyName,
  limitNarrationWords,
  validateStatementTotals,
};
