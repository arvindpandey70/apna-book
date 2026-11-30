import Swal from "sweetalert2";
import { extractStateCode, STATE_CODES } from "./ledgerUtils";

export type CompanyStateEnsureResult = {
  ok: boolean;
  gstNumber: string;
  state: string;
};

type CompanyLike = {
  gstNumber?: string;
  gst_number?: string;
  gstin?: string;
  state?: string;
  name?: string;
  financialYear?: string;
  booksBeginningYear?: string;
  address?: string;
  pin?: string;
  phoneNumber?: string;
  email?: string;
  panNumber?: string;
  tanNumber?: string;
  vatNumber?: string;
  country?: string;
  taxType?: string;
  maintainBy?: string;
  accountantName?: string;
  backDateAllowed?: boolean;
  assesseeName?: string;
  companyType?: string;
  [key: string]: unknown;
};

function readCompanyGstin(companyInfo: CompanyLike | null | undefined): string {
  return String(
    companyInfo?.gstNumber || companyInfo?.gst_number || companyInfo?.gstin || ""
  ).trim();
}

function readCompanyState(companyInfo: CompanyLike | null | undefined): string {
  return String(companyInfo?.state || "").trim();
}

async function persistCompanyGstState(params: {
  companyInfo: CompanyLike | null | undefined;
  companyId: string;
  gstNumber: string;
  state: string;
  updateCompany: (companyId: string | number, updates: Partial<CompanyLike>) => void;
}): Promise<void> {
  const { companyInfo, companyId, gstNumber, state, updateCompany } = params;
  const apiUrl = import.meta.env.VITE_API_URL;
  const token = localStorage.getItem("token");
  const employeeId = localStorage.getItem("employee_id");

  const payload = {
    name: companyInfo?.name || "",
    financialYear: companyInfo?.financialYear || (companyInfo as any)?.financial_year || "",
    booksBeginningYear:
      companyInfo?.booksBeginningYear || (companyInfo as any)?.books_beginning_year || "",
    address: companyInfo?.address || "",
    pin: companyInfo?.pin || "",
    phoneNumber: companyInfo?.phoneNumber || (companyInfo as any)?.phone_number || "",
    email: companyInfo?.email || "",
    panNumber: companyInfo?.panNumber || (companyInfo as any)?.pan_number || "",
    tanNumber: companyInfo?.tanNumber || (companyInfo as any)?.tan_number || "",
    gstNumber,
    vatNumber: companyInfo?.vatNumber || (companyInfo as any)?.vat_number || "",
    state,
    country: companyInfo?.country || "India",
    taxType: companyInfo?.taxType || (companyInfo as any)?.tax_type || "GST",
    employeeId,
    maintainBy: companyInfo?.maintainBy || (companyInfo as any)?.fdAccountType || "self",
    accountantName: companyInfo?.accountantName || (companyInfo as any)?.fdAccountantName || "",
    backDateAllowed: companyInfo?.backDateAllowed,
    assesseeName: companyInfo?.assesseeName || (companyInfo as any)?.assessee_name || null,
    companyType: companyInfo?.companyType || (companyInfo as any)?.company_type || null,
  };

  if (apiUrl && companyId) {
    const response = await fetch(`${apiUrl}/api/company/company/${companyId}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      throw new Error((data as { message?: string }).message || "Failed to update company profile");
    }
  }

  updateCompany(companyId, { gstNumber, state, gst_number: gstNumber });
}

/**
 * If company GSTIN/State is missing, prompt once, save to Company Profile, and return values for import validation.
 */
export async function ensureCompanyStateForImport(params: {
  companyInfo: CompanyLike | null | undefined;
  companyId: string;
  updateCompany: (companyId: string | number, updates: Partial<CompanyLike>) => void;
  /** When true, always show the prompt even if state is already known (used for "Fix now" banner). */
  forcePrompt?: boolean;
}): Promise<CompanyStateEnsureResult> {
  const { companyInfo, companyId, updateCompany, forcePrompt = false } = params;
  const existingGst = readCompanyGstin(companyInfo);
  const existingState = readCompanyState(companyInfo);
  const resolved = extractStateCode(existingGst || existingState);

  if (resolved.code && !forcePrompt) {
    return {
      ok: true,
      gstNumber: existingGst,
      state: existingState || resolved.name || "",
    };
  }

  const stateOptions = Object.entries(STATE_CODES)
    .map(
      ([code, name]) =>
        `<option value="${name}" ${
          existingState.toLowerCase() === name.toLowerCase() ? "selected" : ""
        }>${code} - ${name}</option>`
    )
    .join("");

  const result = await Swal.fire({
    icon: "warning",
    title: "Company GSTIN / State Missing",
    html: `
      <p style="text-align:left;font-size:13px;margin-bottom:12px;color:#4b5563;">
        Import needs your company state to decide CGST+SGST vs IGST.
        Enter GSTIN or State — it will be saved to Company Profile automatically.
      </p>
      <input id="swal-company-gstin" class="swal2-input" placeholder="Company GSTIN (15 chars)" value="${existingGst.replace(/"/g, "&quot;")}" />
      <select id="swal-company-state" class="swal2-select" style="display:block;width:80%;margin:0.5em auto;">
        <option value="">Select State</option>
        ${stateOptions}
      </select>
    `,
    showCancelButton: true,
    confirmButtonText: "Save & Continue",
    cancelButtonText: "Cancel",
    focusConfirm: false,
    preConfirm: () => {
      const gstin =
        (document.getElementById("swal-company-gstin") as HTMLInputElement | null)?.value
          ?.trim()
          .toUpperCase() || "";
      const state =
        (document.getElementById("swal-company-state") as HTMLSelectElement | null)?.value?.trim() ||
        "";
      const check = extractStateCode(gstin || state);
      if (!check.code) {
        Swal.showValidationMessage("Enter a valid GSTIN or select State");
        return false;
      }
      return {
        gstNumber: gstin,
        state: state || check.name || "",
      };
    },
  });

  if (!result.isConfirmed || !result.value) {
    return { ok: false, gstNumber: existingGst, state: existingState };
  }

  const { gstNumber, state } = result.value as { gstNumber: string; state: string };

  try {
    await persistCompanyGstState({
      companyInfo,
      companyId,
      gstNumber: gstNumber || existingGst,
      state,
      updateCompany,
    });

    await Swal.fire({
      icon: "success",
      title: "Company Profile Updated",
      text: `State set to ${state}. Continuing import validation…`,
      timer: 1400,
      showConfirmButton: false,
    });

    return { ok: true, gstNumber: gstNumber || existingGst, state };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Could not save company profile";
    await Swal.fire({ icon: "error", title: "Save Failed", text: message });
    return { ok: false, gstNumber: existingGst, state: existingState };
  }
}
