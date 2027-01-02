import { useEffect, Suspense, lazy } from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import { AppProvider } from "./context/AppContext";
import { CompanyProvider } from "./context/CompanyContext";
import MainLayout from "./components/layout/MainLayout";
import RequireCompany from "./components/layout/RequireCompany";
import RequireSubscription from "./components/layout/RequireSubscription";
import RequireVoucherModule from "./components/layout/RequireVoucherModule";

// // Masters Components

// // Vouchers Components

// Voucher Register Components

//Accounting

//inventry

// // Reports Components
// import TradingAccount from './components/reports/TradingAccount';
// import ProfitLoss from './components/accounting/ProfitLoss';

// GST Module Components


//TDSvModules

//Audit Modules

// Income Tax Modules

// Other Modules
// import AccountingModule from './components/accounting/AccountingModule';
// import InventoryModule from './components/inventory/InventoryModule';

// Home Pages
import { AuthProvider } from "./home/context/AuthContext";

//config module
import AccountantProtectedRoute from "./routes/AccountantProtectedRoute";
import AccountantLayout from "./components/accountantLayout/AccountantLayout";


// Route-level code splitting (same components/routes; loaded on demand)
const Dashboard = lazy(() => import("./components/dashboard/Dashboard"));
const CompanyForm = lazy(() => import("./components/company/CompanyForm"));
const MastersIndex = lazy(() => import("./components/masters/MastersIndex"));
const LedgerList = lazy(() => import("./components/masters/ledger/LedgerList"));
const LedgerForm = lazy(() => import("./components/masters/ledger/LedgerForm"));
const MultiLedgerForm = lazy(() => import("./components/masters/ledger/MultiLedgerForm"));
const OpeningBalance = lazy(() => import("./components/masters/ledger/OpeningBalance"));
const GroupList = lazy(() => import("./components/masters/group/GroupList"));
const GroupForm = lazy(() => import("./components/masters/group/GroupForm"));
const BudgetList = lazy(() => import("./components/masters/budget/BudgetList"));
const BudgetForm = lazy(() => import("./components/masters/budget/BudgetForm"));
const CurrencyList = lazy(() => import("./components/masters/currency/CurrencyList"));
const CurrencyForm = lazy(() => import("./components/masters/currency/CurrencyForm"));
const CostCenterList = lazy(() => import("./components/masters/costcenter/CostCenterList"));
const CostCenterForm = lazy(() => import("./components/masters/costcenter/CostCnterForm"));
const StockCategoryList = lazy(() => import("./components/masters/stock/StockCategoryList"));
const StockCategoryForm = lazy(() => import("./components/masters/stock/StockCategoryForm"));
const StockItemList = lazy(() => import("./components/masters/stock/StockItemList"));
const StockItemForm = lazy(() => import("./components/masters/stock/StockItemForm"));
const StockItemEdit = lazy(() => import("./components/masters/stock/StockItemEdit"));
const BulkStockItemCreate = lazy(() => import("./components/masters/stock/BulkStockItemCreate"));
const StockPerchaseItem = lazy(() => import("./components/masters/stock/StocPerchaseItem"));
const BatchList = lazy(() => import("./components/masters/batch/BatchList"));
const BarcodeList = lazy(() => import("./components/masters/barcode/Barcode"));
const BatchSelectionPage = lazy(() => import("./components/masters/batch/BatchSelectionPage"));
const ItemManagement = lazy(() => import("./components/masters/ItemManagement"));
const StockGroupList = lazy(() => import("./components/masters/stock/StockGroupList"));
const StockGroupForm = lazy(() => import("./components/masters/stock/StockGroupForm"));
const UnitList = lazy(() => import("./components/masters/unit/UnitList"));
const UnitForm = lazy(() => import("./components/masters/unit/UnitForm"));
const GodownList = lazy(() => import("./components/masters/godown/GodownList"));
const GodownForm = lazy(() => import("./components/masters/godown/GodownForm"));
const ScenarioList = lazy(() => import("./components/masters/scenario/ScenarioList"));
const ScenarioForm = lazy(() => import("./components/masters/scenario/ScenarioForm"));
const SalesTypeList = lazy(() => import("./components/masters/salesTypes/SalesTypeList"));
const SalesTypeForm = lazy(() => import("./components/masters/salesTypes/SalesTypeForm"));
const VouchersIndex = lazy(() => import("./components/vouchers/VouchersIndex"));
const PaymentVoucher = lazy(() => import("./components/vouchers/payment/PaymentVouchers"));
const ContraVoucher = lazy(() => import("./components/vouchers/Contra/ContraVoucher"));
const CreditNoteVoucher = lazy(() => import("./components/vouchers/creditnote/CreditNoteVoucher"));
const DebitNoteVoucher = lazy(() => import("./components/vouchers/debitnote/DebitNoteVoucher"));
const CreditNoteToDebtorVoucher = lazy(() => import("./components/vouchers/creditnote/CreditNoteToDebtorVoucher"));
const DebitNoteToDebtorVoucher = lazy(() => import("./components/vouchers/debitnote/DebitNoteToDebtorVoucher"));
const DeliveryNoteVoucher = lazy(() => import("./components/vouchers/deliverynote/DeliveryNoteVoucher"));
const JournalVoucher = lazy(() => import("./components/vouchers/journal/JournalVoucher"));
const SalesVoucher1 = lazy(() => import("./components/vouchers/sales/SalesVoucher1"));
const SalesOrder = lazy(() => import("./components/vouchers/salesOrder/SalesOrder"));
const PurchaseOrderVoucher = lazy(() => import("./components/vouchers/purchaseOrder/PurchaseOrderVoucher"));
const PurchaseVoucher1 = lazy(() => import("./components/vouchers/purches/PurcheseVoucher1"));
const StockJournalVoucher1 = lazy(() => import("./components/vouchers/stockjournal/StockJournalVoucher1"));
const ReceiptVoucher = lazy(() => import("./components/vouchers/receipt/ReceiptVoucher"));
const VoucherImport = lazy(() => import("./components/vouchers/import/VoucherImport"));
const BankStatementImport = lazy(() => import("./components/vouchers/import/BankStatementImport"));
const PurchaseImport = lazy(() => import("./components/vouchers/import/PurchaseImport"));
const SalesImport = lazy(() => import("./components/vouchers/import/SalesImport"));
const Form26AsImportPage = lazy(() => import("./components/vouchers/import/Form26AsImportPage"));
const Gstr1VsGstr3bImportPage = lazy(() => import("./components/vouchers/import/Gstr1VsGstr3bImportPage"));
const Gstr2aVsGstr2bImportPage = lazy(() => import("./components/vouchers/import/Gstr2aVsGstr2bImportPage"));
const BooksVs2aImportPage = lazy(() => import("./components/vouchers/import/BooksVs2aImportPage"));
const BooksVsGstr1ImportPage = lazy(() => import("./components/vouchers/import/BooksVsGstr1ImportPage"));
const BooksVsGstr3bImportPage = lazy(() => import("./components/vouchers/import/BooksVsGstr3bImportPage"));
const BooksVs2bImportPage = lazy(() => import("./components/vouchers/import/BooksVs2bImportPage"));
const BooksVsAisImportPage = lazy(() => import("./components/vouchers/import/BooksVsAisImportPage"));
const QuotationList = lazy(() => import("./components/vouchers/quotation/QuotationList"));
const QuotationCreate = lazy(() => import("./components/vouchers/quotation/QuotationCreate"));
const VoucherRegisterIndex = lazy(() => import("./components/voucherRegister/VoucherRegisterIndex"));
const PaymentRegister = lazy(() => import("./components/voucherRegister/PaymentRegister"));
const ReceiptRegister = lazy(() => import("./components/voucherRegister/ReceiptRegister"));
const ContraRegister = lazy(() => import("./components/voucherRegister/ContraRegister"));
const JournalRegister = lazy(() => import("./components/voucherRegister/JournalRegister"));
const SalesRegister = lazy(() => import("./components/voucherRegister/salesVoucherRegister/SalesRegister"));
const PurchaseRegister = lazy(() => import("./components/voucherRegister/purchaseVoucherRegister/PurchaseRegister"));
const CreditNoteRegister = lazy(() => import("./components/voucherRegister/CreditNoteRegister"));
const CreditNoteToDebtorRegister = lazy(() => import("./components/voucherRegister/CreditNoteToDebtorRegister"));
const DebitNoteToDebtorRegister = lazy(() => import("./components/voucherRegister/DebitNoteToDebtorRegister"));
const DebitNoteRegister = lazy(() => import("./components/voucherRegister/DebitNoteRegister"));
const SalesOrderRegister = lazy(() => import("./components/voucherRegister/SalesOrderRegister"));
const PurchaseReturnRegister = lazy(() => import("./components/voucherRegister/PurchaseReturnRegister"));
const StockJournalRegister = lazy(() => import("./components/voucherRegister/StockJournalRegister"));
const DeliveryNoteRegister = lazy(() => import("./components/voucherRegister/DeliveryNoteRegister"));
const QuotationRegister = lazy(() => import("./components/voucherRegister/QuotationRegister"));
const SalesReturnRegister = lazy(() => import("./components/voucherRegister/SalesReturnRegister"));
const ReportsIndex = lazy(() => import("./components/reports/ReportsIndex"));
const AccountSummary = lazy(() => import("./components/reports/AccountSummary"));
const DayBook = lazy(() => import("./components/reports/DayBook"));
const LedgerReport = lazy(() => import("./components/reports/LedgerReport"));
const LedgerConfirmationReport = lazy(() => import("./components/reports/LedgerConfirmationReport"));
const CreditorsStatement = lazy(() => import("./components/reports/CreditorsStatement"));
const TrialBalance = lazy(() => import("./components/reports/TrialBalance"));
const ProfitLoss = lazy(() => import("./components/reports/ProfitLoss"));
const SalesDetail = lazy(() => import("./components/reports/profit_loss/SalesDetail"));
const SalesAddDetails = lazy(() => import("./components/reports/profit_loss/SalesAddDetails"));
const BalanceSheet = lazy(() => import("./components/reports/BalanceSheet"));
const GroupSummary = lazy(() => import("./components/reports/GroupSummary"));
const GroupSummaryIndex = lazy(() => import("./components/reports/GroupSummaryIndex"));
const SubGroupSummary = lazy(() => import("./components/reports/SubGroupSummary"));
const CashFlow = lazy(() => import("./components/reports/CashFlow"));
const CashFlowSummary = lazy(() => import("./components/reports/CashFlowSummary"));
const GroupCashFlow = lazy(() => import("./components/reports/GroupCashFlow"));
const FundFlow = lazy(() => import("./components/reports/FundFlow"));
const FinancialChanges = lazy(() => import("./components/reports/FinancialChanges"));
const RatioAnalysis = lazy(() => import("./components/reports/RatioAnalysis"));
const LedgerVouchers = lazy(() => import("./components/reports/LedgerVouchers"));
const VoucherView = lazy(() => import("./components/vouchers/view/VoucherView"));
const StockSummary = lazy(() => import("./components/reports/StockSummary"));
const MovementAnalysis = lazy(() => import("./components/reports/MovementAnalysis"));
const ItemMonthlySummary = lazy(() => import("./components/reports/ItemMonthlySummary"));
const StockVouchers = lazy(() => import("./components/reports/StockVouchers"));
const AgeingAnalysis = lazy(() => import("./components/reports/AgeingAnalysis"));
const GodownSummary = lazy(() => import("./components/reports/GodownSummary"));
const DeadStockReport = lazy(() => import("./components/reports/DeadStockReport"));
const BooksMatchingReport = lazy(() => import("./components/reports/BooksMatchingReport"));
const GSTAnalysis = lazy(() => import("./components/reports/GSTAnalysis"));
const OutstandingReports = lazy(() => import("./components/reports/outstanding/OutstandingReports"));
const SalesReport = lazy(() => import("./components/reports/SalesReport"));
const SalesInvoiceMatching = lazy(() => import("./components/reports/SalesInvoiceMatching"));
const ExtractSales = lazy(() => import("./components/reports/ExtractSales"));
const ExtractPurchase = lazy(() => import("./components/reports/ExtractPurchase"));
const PurchaseReport1 = lazy(() => import("./components/reports/PurchaseReport1"));
const PurchaseInvoiceMatching1 = lazy(() => import("./components/reports/PurchaseInvoiceMatching"));
const B2B = lazy(() => import("./components/reports/B2B"));
const B2C = lazy(() => import("./components/reports/B2C"));
const Consolidation = lazy(() => import("./components/reports/Consolidation"));
const FixedAssetsSchedule = lazy(() => import("./components/reports/FixedAssetsSchedule"));
const Form26ASReport = lazy(() => import("./components/reports/Form26ASReport"));
const Gstr1VsGstr3bReport = lazy(() => import("./components/reports/Gstr1VsGstr3bReport"));
const Gstr2aVsGstr2bReport = lazy(() => import("./components/reports/Gstr2aVsGstr2bReport"));
const BooksVs2aReport = lazy(() => import("./components/reports/BooksVs2aReport"));
const BooksVs2bReport = lazy(() => import("./components/reports/BooksVs2bReport"));
const BooksVsGstr1Report = lazy(() => import("./components/reports/BooksVsGstr1Report"));
const BooksVsGstr3bReport = lazy(() => import("./components/reports/BooksVsGstr3bReport"));
const BooksVsAisReport = lazy(() => import("./components/reports/BooksVsAisReport"));
const BooksComparisonSummary = lazy(() => import("./components/reports/BooksComparisonSummary"));
const RCMReport = lazy(() => import("./components/reports/RCMReport"));
const ReceiptPaymentAccount = lazy(() => import("./components/reports/ReceiptPaymentAccount"));
const IncomeExpenditure = lazy(() => import("./components/reports/IncomeExpenditure"));
const CapitalAccount = lazy(() => import("./components/reports/CapitalAccount"));
const TaxStatusReport = lazy(() => import("./components/reports/TaxStatusReport"));
const ReportComingSoon = lazy(() => import("./components/reports/ReportComingSoon"));
const LedgerCaraction = lazy(() => import("./components/reports/LedgerCaraction"));
const AttributeSummary = lazy(() => import("./components/reports/AttributeSummary"));
const QuantityCorrection = lazy(() => import("./components/reports/QuantityCorrection"));
const VoucherReportComingSoon = lazy(() => import("./components/reports/voucher/VoucherReportComingSoon"));
const PaymentVoucherReport = lazy(() => import("./components/reports/voucher/PaymentVoucherReport"));
const PaymentVoucherReportDetail = lazy(() => import("./components/reports/voucher/PaymentVoucherReportDetail"));
const ReceiptVoucherReport = lazy(() => import("./components/reports/voucher/ReceiptVoucherReport"));
const ReceiptVoucherReportDetail = lazy(() => import("./components/reports/voucher/ReceiptVoucherReportDetail"));
const ContraVoucherReport = lazy(() => import("./components/reports/voucher/ContraVoucherReport"));
const ContraVoucherReportDetail = lazy(() => import("./components/reports/voucher/ContraVoucherReportDetail"));
const JournalVoucherReport = lazy(() => import("./components/reports/voucher/JournalVoucherReport"));
const JournalVoucherReportDetail = lazy(() => import("./components/reports/voucher/JournalVoucherReportDetail"));
const PurchaseVoucherReport = lazy(() => import("./components/reports/voucher/PurchaseVoucherReport"));
const PurchaseVoucherReportDetail = lazy(() => import("./components/reports/voucher/PurchaseVoucherReportDetail"));
const SalesVoucherReport = lazy(() => import("./components/reports/voucher/SalesVoucherReport"));
const SalesVoucherReportDetail = lazy(() => import("./components/reports/voucher/SalesVoucherReportDetail"));
const GSTModule = lazy(() => import("./components/modules/gst/GSTModul"));
const GSTCalculator = lazy(() => import("./components/modules/gst/GSTCalculator"));
const GSTRates = lazy(() => import("./components/modules/gst/GSTRates"));
const HSNCodes = lazy(() => import("./components/modules/gst/HSNCode"));
const GSTR1 = lazy(() => import("./components/modules/gst/GSTR1"));
const GSTR3B = lazy(() => import("./components/modules/gst/GSTR3B"));
const GSTR9 = lazy(() => import("./components/modules/gst/GSTR9"));
const GSTR9C = lazy(() => import("./components/modules/gst/GSTR9C"));
const GSTRegistration = lazy(() => import("./components/modules/gst/GSTRegistration"));
const ComplianceCheck = lazy(() => import("./components/modules/gst/ComplianceCheck"));
const ImportData = lazy(() => import("./components/modules/gst/ImportData"));
const Reconciliation = lazy(() => import("./components/modules/gst/Reconciliation"));
const ExportReturns = lazy(() => import("./components/modules/gst/ExportReturns"));
const GSTSummary = lazy(() => import("./components/modules/gst/GSTSummary"));
const EWayBill = lazy(() => import("./components/modules/gst/EWayBill"));
const ComingSoon = lazy(() => import("./components/modules/gst/ComingSoon"));
const TDSSummary = lazy(() => import("./components/modules/tds/TDSSummary"));
const TDSModule = lazy(() => import("./components/modules/tds/TDSModule"));
const TDSReportModule = lazy(() => import("./components/modules/tds/TDSReportModule"));
const Form24Q = lazy(() => import("./components/modules/tds/Form24Q"));
const Form26Q = lazy(() => import("./components/modules/tds/Form26Q"));
const Form26QReport = lazy(() => import("./components/modules/tds/Form26QReport"));
const Form27QPage = lazy(() => import("./components/modules/tds/Form27QPage"));
const Form27EQ = lazy(() => import("./components/modules/tds/Form27EQ"));
const TDSRates = lazy(() => import("./components/modules/tds/TDSRates"));
const Form16 = lazy(() => import("./components/modules/tds/Form16"));
const ComplianceCheck2 = lazy(() => import("./components/modules/tds/ComplianceCheck"));
const DeducteeMaster = lazy(() => import("./components/modules/tds/DeducteeMaster"));
const TANRegistration = lazy(() => import("./components/modules/tds/TANRegistration"));
const AuditCompliance = lazy(() => import("./components/audit/ComplianceCheck"));
const FraudDetection = lazy(() => import("./components/audit/FraudDetection"));
const Form3CB = lazy(() => import("./components/audit/Form3CB"));
const Form3CA = lazy(() => import("./components/audit/Form3CA"));
const Form3CD = lazy(() => import("./components/modules/audit/Form3CD"));
const Form26QB = lazy(() => import("./components/modules/tds/Form26QB"));
const Form26QC = lazy(() => import("./components/modules/tds/Form26QC"));
const AuditModule = lazy(() => import("./components/modules/AuditModule"));
const AuditSummary = lazy(() => import("./components/audit/AuditSummary"));
const TransactionLog = lazy(() => import("./components/audit/TransactionLog"));
const UserActivity = lazy(() => import("./components/audit/UserActivity"));
const LoginHistory = lazy(() => import("./components/audit/LoginHistory"));
const DataChanges = lazy(() => import("./components/audit/DataChanges"));
const SecuritySettings = lazy(() => import("./components/audit/SecuritySettings"));
const RiskAssessment = lazy(() => import("./components/audit/RiskAssessment"));
const CMAModule = lazy(() => import("./components/modules/CMAModule"));
const CMAReport = lazy(() => import("./components/audit/CMAReport"));
const DPRReport = lazy(() => import("./components/loan/DPRReport"));
const ExceptionReports = lazy(() => import("./components/audit/ExceptionReports"));
const PeriodAnalysis = lazy(() => import("./components/audit/PeriodAnalysis"));
const UserReports = lazy(() => import("./components/audit/UserReports"));
const LoanModule = lazy(() => import("./components/modules/loan/LoanModule"));
const IncomeTaxIndex = lazy(() => import("./components/incometax/IncomeTaxIndex"));
const ITRFiling = lazy(() => import("./components/incometax/ITRFiling"));
const TaxCalculator = lazy(() => import("./components/incometax/TaxCalculator"));
const AssesseeManagement = lazy(() => import("./components/incometax/AssesseeManagement"));
const BusinessIncomeManagement = lazy(() => import("./components/incometax/BusinessIncomeManagement"));
const InvestmentManagement = lazy(() => import("./components/incometax/InvestmentManagement"));
const CapitalGainsManagement = lazy(() => import("./components/incometax/CapitalGainsManagement"));
const TDSManagement = lazy(() => import("./components/incometax/TDSManagement"));
const IncomeTaxReports = lazy(() => import("./components/incometax/IncomeTaxReports"));
const SalaryIncomeManagement = lazy(() => import("./components/incometax/SalaryIncomeManagement"));
const HousePropertyIncomeManagement = lazy(() => import("./components/incometax/HousePropertyIncomeManagement"));
const OtherSourcesIncomeManagement = lazy(() => import("./components/incometax/OtherSourcesIncomeManagement"));
const HomePage = lazy(() => import("./home/pages/HomePage"));
const PricingPage = lazy(() => import("./home/pages/PricingPage"));
const AppPricing = lazy(() => import("./components/payments/Pricing"));
const PaymentSuccess = lazy(() => import("./components/payments/Success"));
const PaymentFailure = lazy(() => import("./components/payments/Failure"));
const PurchasePage = lazy(() => import("./home/pages/PurchasePage"));
const AboutUsPage = lazy(() => import("./home/pages/AboutUsPage"));
const CareersPage = lazy(() => import("./home/pages/CareersPage"));
const ContactPage = lazy(() => import("./home/pages/ContactPage"));
const PrivacyPolicyPage = lazy(() => import("./home/pages/PrivacyPolicyPage"));
const LoginPage = lazy(() => import("./home/auth/LoginPage"));
const Register = lazy(() => import("./home/auth/Register"));
const ForgotPassword = lazy(() => import("./home/auth/ForgotPassword"));
const ResetPassword = lazy(() => import("./home/auth/ResetPassword"));
const ConfigModule = lazy(() => import("./components/modules/ConfigModule"));
const GeneralSettings = lazy(() => import("./components/config/GeneralSettings"));
const DatabaseSettings = lazy(() => import("./components/config/DatabaseSettings"));
const BackupRestore = lazy(() => import("./components/config/BackupRestore"));
const DisplaySettings = lazy(() => import("./components/config/DisplaySettings"));
const UserAccounts = lazy(() => import("./components/config/UserAccounts"));
const Permissions = lazy(() => import("./components/config/Permissions"));
const RoleManagement = lazy(() => import("./components/config/RoleManagement"));
const AccessControl = lazy(() => import("./components/config/AccessControl"));
const SetProfit = lazy(() => import("./components/config/SetProfit"));
const SalesByFifo = lazy(() => import("./components/config/SalesByFifo"));
const Profile = lazy(() => import("./components/config/Profile"));
const UpdateProfile = lazy(() => import("./components/config/UpdateProfile"));
const PurchaseDetail = lazy(() => import("./components/reports/profit_loss/PurchaseDetail"));
const PurchaseAddDetails = lazy(() => import("./components/reports/profit_loss/PurchaseAddDetails"));
const PurchaseItemDetail = lazy(() => import("./components/reports/profit_loss/PurchaseItemDetail"));
const OpeningStockDetail = lazy(() => import("./components/reports/profit_loss/OpeningStockDetail"));
const SalesItemDetail = lazy(() => import("./components/reports/profit_loss/SalesItemDetail"));
const DirectExpenseDetail = lazy(() => import("./components/reports/profit_loss/DirectExpenseDetail"));
const IndirectExpenseDetail = lazy(() => import("./components/reports/profit_loss/IndirectExpenseDetail"));
const IndirectIncomeDetail = lazy(() => import("./components/reports/profit_loss/IndirectIncomeDetail"));
const ReceivablesDetails = lazy(() => import("./components/reports/outstanding/outStandingDetails/ReceivablesDetails"));
const Payablesdetails = lazy(() => import("./components/reports/outstanding/outStandingDetails/Payablesdetails"));
const SalesRepostDetails = lazy(() => import("./components/reports/SalesReportDetail/SalesRepostDetails"));
const PurchseReportDetil = lazy(() => import("./components/reports/ParchseReportDetail/PurchseReportDetil"));
const B2BHsn = lazy(() => import("./components/reports/B2BHsn"));
const B2CHsn = lazy(() => import("./components/reports/B2CHsn"));
const B2BPurchase = lazy(() => import("./components/reports/B2BPurchase"));
const B2CPurchase = lazy(() => import("./components/reports/B2CPurchase"));
const B2BHsnPurchase = lazy(() => import("./components/reports/B2BHsnPurchase"));
const B2CHsnPurchase = lazy(() => import("./components/reports/B2CHsnPurchase"));
const Gstr2B2b = lazy(() => import("./components/modules/gst/Gstr1/GstrB2b"));
const GstrB2cl = lazy(() => import("./components/modules/gst/Gstr1/GstrB2cl"));
const GstrB2cs = lazy(() => import("./components/modules/gst/Gstr1/GstrB2cs"));
const HSNSummary = lazy(() => import("./components/modules/gst/Gstr1/HSNSummary"));
const HSNSummaryB2C = lazy(() => import("./components/modules/gst/Gstr1/HSNSummaryB2C"));
const PurchaseOrderRegister = lazy(() => import("./components/voucherRegister/PurchaseOrderRegister"));
const DebitNoteRegiser = lazy(() => import("./components/voucherRegister/DebitNoteRegiser"));
const AllSaleHsn = lazy(() => import("./components/reports/AllSaleHsn"));
const AllHsnPurachase = lazy(() => import("./components/reports/AllHsnPurachase"));
const NoCompanyAssigned = lazy(() => import("./components/dashboard/NoCompanyAssigned"));
const AccountantDashboard = lazy(() => import("./components/accountant/AccountantDashboard"));
const AccountantCompanies = lazy(() => import("./components/accountant/AccountantCompanies"));
const AccountantUsers = lazy(() => import("./components/accountant/AccountantUsers"));
const AccountantCreateUser = lazy(() => import("./components/accountant/AccountantCreateUser"));
const AccountantCreateCompany = lazy(() => import("./components/accountant/AccountantCreateCompany"));
const AccountantPricing = lazy(() => import("./components/accountant/AccountantPricing"));
const AccountantTurnoverSheet = lazy(() => import("./components/accountant/AccountantTurnoverSheet"));

function App() {
  // Add keyboard shortcut listener for Alt+F1 for company selection
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Alt+F1 for company selection
      if (e.altKey && e.key === "F1") {
        e.preventDefault();
        const hasComp = localStorage.getItem("company") === "true" || !!localStorage.getItem("company_id");
        if (hasComp) {
          window.location.href = "/app";
        } else {
          window.location.href = "/app/company";
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  return (
    <AuthProvider>
      <CompanyProvider>
        <AppProvider>
          <Router>
            <Suspense
              fallback={
                <div className="min-h-screen flex items-center justify-center">
                  <div className="text-sm text-gray-500">Loading...</div>
                </div>
              }
            >
            <Routes>
              {/* Home/Marketing Routes */}
              <Route path="/" element={<HomePage />} />
              <Route path="/home" element={<HomePage />} />
              <Route path="/pricing" element={<PricingPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/forgot-password" element={<ForgotPassword />} />
              <Route path="/reset-password" element={<ResetPassword />} />
              <Route path="/signup" element={<Register />} />
              <Route path="/purchase" element={<PurchasePage />} />
              <Route path="/about" element={<AboutUsPage />} />
              <Route path="/careers" element={<CareersPage />} />
              <Route path="/contact" element={<ContactPage />} />
              <Route path="/privacy" element={<PrivacyPolicyPage />} />

                            {/* Accountant Panel Routes */}
              <Route
                path="/accountant"
                element={
                  <AccountantProtectedRoute>
                    <AccountantLayout />
                  </AccountantProtectedRoute>
                }
              >
                <Route index element={<AccountantDashboard />} />
                <Route path="dashboard" element={<AccountantDashboard />} />
                <Route path="companies" element={<AccountantCompanies />} />
                <Route path="companies/create" element={<AccountantCreateCompany />} />
                <Route path="create-company" element={<AccountantCreateCompany />} />
                <Route path="users" element={<AccountantUsers />} />
                <Route path="users/create" element={<AccountantCreateUser />} />
                <Route path="create-user" element={<AccountantCreateUser />} />
                <Route path="turnover-sheet" element={<AccountantTurnoverSheet />} />
                <Route path="pricing" element={<AccountantPricing />} />
              </Route>

              {/* App Routes */}
              <Route path="/app" element={<MainLayout />}>
                <Route index element={<Dashboard />} />
                <Route path="company" element={<CompanyForm />} />
                <Route path="no-company" element={<NoCompanyAssigned />} />
                <Route
                  path="pricing"
                  element={
                    <RequireCompany>
                      <AppPricing />
                    </RequireCompany>
                  }
                />
                <Route
                  path="payments/success"
                  element={<PaymentSuccess />}
                />
                <Route
                  path="payments/failure"
                  element={<PaymentFailure />}
                />
                {/* Masters Routes */}
                <Route
                  path="masters"
                  element={
                    <RequireCompany>
                      <RequireSubscription>
                        <MastersIndex />
                      </RequireSubscription>
                    </RequireCompany>
                  }
                />
                <Route
                  path="masters/ledger"
                  element={
                    <RequireCompany>
                      <RequireSubscription>
                        <LedgerList />
                      </RequireSubscription>
                    </RequireCompany>
                  }
                />
                <Route
                  path="masters/ledger/create"
                  element={
                    <RequireCompany>
                      <RequireSubscription>
                        <LedgerForm />
                      </RequireSubscription>
                    </RequireCompany>
                  }
                />
                <Route
                  path="masters/ledger/opening"
                  element={
                    <RequireCompany>
                      <RequireSubscription>
                        <OpeningBalance />
                      </RequireSubscription>
                    </RequireCompany>
                  }
                />
                <Route
                  path="masters/ledger/opn"
                  element={
                    <RequireCompany>
                      <RequireSubscription>
                        <OpeningBalance />
                      </RequireSubscription>
                    </RequireCompany>
                  }
                />
                <Route
                  path="masters/ledger/bulk-create"
                  element={
                    <RequireCompany>
                      <MultiLedgerForm />
                    </RequireCompany>
                  }
                />
                <Route
                  path="masters/ledger/edit/:id"
                  element={
                    <RequireCompany>
                      <RequireSubscription>
                        <LedgerForm />
                      </RequireSubscription>
                    </RequireCompany>
                  }
                />
                <Route
                  path="masters/group"
                  element={
                    <RequireCompany>
                      <GroupList />
                    </RequireCompany>
                  }
                />
                <Route
                  path="masters/group/create"
                  element={
                    <RequireCompany>
                      <GroupForm />
                    </RequireCompany>
                  }
                />
                <Route
                  path="masters/group/edit/:id"
                  element={
                    <RequireCompany>
                      <GroupForm />
                    </RequireCompany>
                  }
                />
                <Route
                  path="masters/budgets"
                  element={
                    <RequireCompany>
                      <BudgetList />
                    </RequireCompany>
                  }
                />
                <Route
                  path="masters/budget/create"
                  element={
                    <RequireCompany>
                      <BudgetForm />
                    </RequireCompany>
                  }
                />
                <Route
                  path="masters/budget/edit/:id"
                  element={
                    <RequireCompany>
                      <BudgetForm />
                    </RequireCompany>
                  }
                />
                <Route
                  path="masters/currency"
                  element={
                    <RequireCompany>
                      <CurrencyList />
                    </RequireCompany>
                  }
                />
                <Route
                  path="masters/currency/create"
                  element={
                    <RequireCompany>
                      <CurrencyForm />
                    </RequireCompany>
                  }
                />
                <Route
                  path="masters/currency/edit/:id"
                  element={
                    <RequireCompany>
                      <CurrencyForm />
                    </RequireCompany>
                  }
                />
                <Route
                  path="masters/cost-centers"
                  element={
                    <RequireCompany>
                      <CostCenterList />
                    </RequireCompany>
                  }
                />
                <Route
                  path="masters/cost-center/create"
                  element={
                    <RequireCompany>
                      <CostCenterForm />
                    </RequireCompany>
                  }
                />
                <Route
                  path="masters/cost-center/edit/:id"
                  element={
                    <RequireCompany>
                      <CostCenterForm />
                    </RequireCompany>
                  }
                />
                <Route
                  path="masters/stock-categories"
                  element={
                    <RequireCompany>
                      <StockCategoryList />
                    </RequireCompany>
                  }
                />
                <Route
                  path="masters/stock-category/create"
                  element={
                    <RequireCompany>
                      <StockCategoryForm />
                    </RequireCompany>
                  }
                />
                <Route
                  path="masters/stock-category/edit/:id"
                  element={
                    <RequireCompany>
                      <StockCategoryForm />
                    </RequireCompany>
                  }
                />
                <Route
                  path="masters/stock-item"
                  element={
                    <RequireCompany>
                      <StockItemList />
                    </RequireCompany>
                  }
                />
                <Route
                  path="masters/stock-item/create"
                  element={
                    <RequireCompany>
                      <StockItemForm />
                    </RequireCompany>
                  }
                />
                <Route
                  path="masters/stock-item/purchase/create"
                  element={
                    <RequireCompany>
                      <StockPerchaseItem />
                    </RequireCompany>
                  }
                />
                <Route
                  path="masters/stock-item/bulk-create"
                  element={
                    <RequireCompany>
                      <BulkStockItemCreate />
                    </RequireCompany>
                  }
                />
                <Route
                  path="masters/stock-item/edit/:id"
                  element={
                    <RequireCompany>
                      <StockItemForm />
                    </RequireCompany>
                  }
                />
                <Route
                  path="masters/stock-item/edit-stock/:id"
                  element={
                    <RequireCompany>
                      <StockItemEdit />
                    </RequireCompany>
                  }
                />
                <Route
                  path="masters/stock-item/batches"
                  element={
                    <RequireCompany>
                      <BatchList />
                    </RequireCompany>
                  }
                />

                <Route
                  path="masters/stock-item/barcode"
                  element={
                    <RequireCompany>
                      <BarcodeList />
                    </RequireCompany>
                  }
                />
                <Route
                  path="masters/stock-item/manage"
                  element={
                    <RequireCompany>
                      <ItemManagement />
                    </RequireCompany>
                  }
                />
                <Route
                  path="masters/stock-item/batch-selection/:id"
                  element={
                    <RequireCompany>
                      <BatchSelectionPage />
                    </RequireCompany>
                  }
                />
                <Route
                  path="masters/stock-group"
                  element={
                    <RequireCompany>
                      <StockGroupList />
                    </RequireCompany>
                  }
                />
                <Route
                  path="masters/stock-group/create"
                  element={
                    <RequireCompany>
                      <StockGroupForm />
                    </RequireCompany>
                  }
                />
                <Route
                  path="masters/stock-group/edit/:id"
                  element={
                    <RequireCompany>
                      <StockGroupForm />
                    </RequireCompany>
                  }
                />
                <Route
                  path="masters/units"
                  element={
                    <RequireCompany>
                      <UnitList />
                    </RequireCompany>
                  }
                />
                <Route
                  path="masters/unit/create"
                  element={
                    <RequireCompany>
                      <UnitForm />
                    </RequireCompany>
                  }
                />
                <Route
                  path="masters/unit/edit/:id"
                  element={
                    <RequireCompany>
                      <UnitForm />
                    </RequireCompany>
                  }
                />{" "}
                <Route
                  path="masters/godowns"
                  element={
                    <RequireCompany>
                      <GodownList />
                    </RequireCompany>
                  }
                />
                <Route
                  path="masters/godown/create"
                  element={
                    <RequireCompany>
                      <GodownForm />
                    </RequireCompany>
                  }
                />
                <Route
                  path="masters/godown/edit/:id"
                  element={
                    <RequireCompany>
                      <GodownForm />
                    </RequireCompany>
                  }
                />
                <Route
                  path="masters/scenarios"
                  element={
                    <RequireCompany>
                      <ScenarioList />
                    </RequireCompany>
                  }
                />
                <Route
                  path="masters/scenario/create"
                  element={
                    <RequireCompany>
                      <ScenarioForm />
                    </RequireCompany>
                  }
                />
                <Route
                  path="masters/scenario/edit/:id"
                  element={
                    <RequireCompany>
                      <ScenarioForm />
                    </RequireCompany>
                  }
                />
                <Route
                  path="masters/sales-types"
                  element={
                    <RequireCompany>
                      <SalesTypeList />
                    </RequireCompany>
                  }
                />
                <Route
                  path="masters/sales-types/create"
                  element={
                    <RequireCompany>
                      <SalesTypeForm />
                    </RequireCompany>
                  }
                />
                <Route
                  path="masters/sales-types/edit/:id"
                  element={
                    <RequireCompany>
                      <SalesTypeForm />
                    </RequireCompany>
                  }
                />
                {/* <Route path="scenarios" element={<ScenarioList />} />
            <Route path="scenarios/create" element={<ScenarioForm />} />
            <Route path="scenarios/edit/:id" element={<ScenarioForm />} /> */}
                {/* Vouchers Routes */}
                <Route
                  path="vouchers"
                  element={
                    <RequireCompany>
                      <RequireSubscription>
                        <VouchersIndex />
                      </RequireSubscription>
                    </RequireCompany>
                  }
                />
                <Route
                  path="vouchers/payment/create"
                  element={
                    <RequireCompany>
                      <RequireSubscription>
                        <RequireVoucherModule moduleId="payment">
                          <PaymentVoucher />
                        </RequireVoucherModule>
                      </RequireSubscription>
                    </RequireCompany>
                  }
                />
                <Route
                  path="vouchers/payment/edit/:id"
                  element={
                    <RequireCompany>
                      <RequireSubscription>
                        <RequireVoucherModule moduleId="payment">
                          <PaymentVoucher />
                        </RequireVoucherModule>
                      </RequireSubscription>
                    </RequireCompany>
                  }
                />
                <Route
                  path="vouchers/receipt/create"
                  element={
                    <RequireCompany>
                      <RequireSubscription>
                        <RequireVoucherModule moduleId="receipt">
                          <ReceiptVoucher />
                        </RequireVoucherModule>
                      </RequireSubscription>
                    </RequireCompany>
                  }
                />
                <Route
                  path="vouchers/receipt/edit/:id"
                  element={
                    <RequireCompany>
                      <RequireSubscription>
                        <RequireVoucherModule moduleId="receipt">
                          <ReceiptVoucher />
                        </RequireVoucherModule>
                      </RequireSubscription>
                    </RequireCompany>
                  }
                />
                <Route
                  path="vouchers/contra/create"
                  element={
                    <RequireCompany>
                      <RequireSubscription>
                        <RequireVoucherModule moduleId="contra">
                          <ContraVoucher />
                        </RequireVoucherModule>
                      </RequireSubscription>
                    </RequireCompany>
                  }
                />
                <Route
                  path="vouchers/contra/edit/:id"
                  element={
                    <RequireCompany>
                      <RequireSubscription>
                        <ContraVoucher />
                      </RequireSubscription>
                    </RequireCompany>
                  }
                />
                <Route
                  path="vouchers/credit-note/create"
                  element={
                    <RequireCompany>
                      <RequireVoucherModule moduleId="credit-note">
                      <CreditNoteVoucher />
                      </RequireVoucherModule>
                    </RequireCompany>
                  }
                />
                <Route
                  path="vouchers/credit-note/edit/:id"
                  element={
                    <RequireCompany>
                      <RequireVoucherModule moduleId="credit-note">
                      <CreditNoteVoucher />
                      </RequireVoucherModule>
                    </RequireCompany>
                  }
                />
                <Route
                  path="vouchers/debit-note/create"
                  element={
                    <RequireCompany>
                      <RequireVoucherModule moduleId="debit-note">
                      <DebitNoteVoucher />
                      </RequireVoucherModule>
                    </RequireCompany>
                  }
                />
                <Route
                  path="vouchers/debit-note/edit/:id"
                  element={
                    <RequireCompany>
                      <RequireVoucherModule moduleId="debit-note">
                      <DebitNoteVoucher />
                      </RequireVoucherModule>
                    </RequireCompany>
                  }
                />
                <Route
                  path="vouchers/credit-note-to-debtor/create"
                  element={
                    <RequireCompany>
                      <RequireVoucherModule moduleId="credit-note-debtor">
                      <CreditNoteToDebtorVoucher />
                      </RequireVoucherModule>
                    </RequireCompany>
                  }
                />
                <Route
                  path="vouchers/credit-note-to-debtor/edit/:id"
                  element={
                    <RequireCompany>
                      <RequireVoucherModule moduleId="credit-note-debtor">
                      <CreditNoteToDebtorVoucher />
                      </RequireVoucherModule>
                    </RequireCompany>
                  }
                />
                <Route
                  path="vouchers/debit-note-to-debtor/create"
                  element={
                    <RequireCompany>
                      <RequireVoucherModule moduleId="debit-note-debtor">
                      <DebitNoteToDebtorVoucher />
                      </RequireVoucherModule>
                    </RequireCompany>
                  }
                />
                <Route
                  path="vouchers/debit-note-to-debtor/edit/:id"
                  element={
                    <RequireCompany>
                      <RequireVoucherModule moduleId="debit-note-debtor">
                      <DebitNoteToDebtorVoucher />
                      </RequireVoucherModule>
                    </RequireCompany>
                  }
                />
                <Route
                  path="vouchers/delivery-note/create"
                  element={
                    <RequireCompany>
                      <RequireVoucherModule moduleId="delivery-note">
                      <DeliveryNoteVoucher />
                      </RequireVoucherModule>
                    </RequireCompany>
                  }
                />
                <Route
                  path="vouchers/delivery-note/edit/:id"
                  element={
                    <RequireCompany>
                      <RequireVoucherModule moduleId="delivery-note">
                      <DeliveryNoteVoucher />
                      </RequireVoucherModule>
                    </RequireCompany>
                  }
                />
                <Route
                  path="vouchers/journal/create"
                  element={
                    <RequireCompany>
                      <RequireSubscription>
                        <RequireVoucherModule moduleId="journal">
                        <JournalVoucher />
                        </RequireVoucherModule>
                      </RequireSubscription>
                    </RequireCompany>
                  }
                />
                <Route
                  path="vouchers/journal/create/:id"
                  element={
                    <RequireCompany>
                      <JournalVoucher />
                    </RequireCompany>
                  }
                />
                <Route
                  path="vouchers/journal/edit/:id"
                  element={
                    <RequireCompany>
                      <RequireSubscription>
                        <RequireVoucherModule moduleId="journal">
                        <JournalVoucher />
                        </RequireVoucherModule>
                      </RequireSubscription>
                    </RequireCompany>
                  }
                />
                <Route
                  path="vouchers/purchase/create"
                  element={
                    <RequireCompany>
                      <RequireSubscription>
                        <RequireVoucherModule moduleId="purchase">
                        <PurchaseVoucher1 />
                        </RequireVoucherModule>
                      </RequireSubscription>
                    </RequireCompany>
                  }
                />
                <Route
                  path="vouchers/purchase/edit/:id"
                  element={
                    <RequireCompany>
                      <RequireSubscription>
                        <RequireVoucherModule moduleId="purchase">
                        <PurchaseVoucher1 />
                        </RequireVoucherModule>
                      </RequireSubscription>
                    </RequireCompany>
                  }
                />
                <Route
                  path="vouchers/stock-journal/create"
                  element={
                    <RequireCompany>
                      <RequireVoucherModule moduleId="stock-journal">
                      <StockJournalVoucher1 />
                      </RequireVoucherModule>
                    </RequireCompany>
                  }
                />
                <Route
                  path="vouchers/stock-journal/edit/:id"
                  element={
                    <RequireCompany>
                      <RequireSubscription>
                        <RequireVoucherModule moduleId="stock-journal">
                        <StockJournalVoucher1 />
                        </RequireVoucherModule>
                      </RequireSubscription>
                    </RequireCompany>
                  }
                />
                <Route
                  path="vouchers/sales/create"
                  element={
                    <RequireCompany>
                      <RequireSubscription>
                        <RequireVoucherModule moduleId="sales">
                        <SalesVoucher1 />
                        </RequireVoucherModule>
                      </RequireSubscription>
                    </RequireCompany>
                  }
                />
                <Route
                  path="vouchers/sales/edit/:id"
                  element={
                    <RequireCompany>
                      <RequireSubscription>
                        <RequireVoucherModule moduleId="sales">
                        <SalesVoucher1 />
                        </RequireVoucherModule>
                      </RequireSubscription>
                    </RequireCompany>
                  }
                />
                <Route
                  path="vouchers/sales-order/create"
                  element={
                    <RequireCompany>
                      <RequireVoucherModule moduleId="sales-order">
                      <SalesOrder />
                      </RequireVoucherModule>
                    </RequireCompany>
                  }
                />
                <Route
                  path="vouchers/sales-order/edit/:id"
                  element={
                    <RequireCompany>
                      <RequireVoucherModule moduleId="sales-order">
                      <SalesOrder />
                      </RequireVoucherModule>
                    </RequireCompany>
                  }
                />
                <Route
                  path="vouchers/quotation/create"
                  element={
                    <RequireCompany>
                      <RequireVoucherModule moduleId="quotation">
                      <QuotationCreate />
                      </RequireVoucherModule>
                    </RequireCompany>
                  }
                />
                <Route
                  path="vouchers/quotation/list"
                  element={
                    <RequireCompany>
                      <RequireVoucherModule moduleId="quotation">
                      <QuotationList />
                      </RequireVoucherModule>
                    </RequireCompany>
                  }
                />
                <Route
                  path="vouchers/purchase-order/create"
                  element={
                    <RequireCompany>
                      <RequireVoucherModule moduleId="purchase-order">
                      <PurchaseOrderVoucher />
                      </RequireVoucherModule>
                    </RequireCompany>
                  }
                />
                <Route
                  path="vouchers/purchase-order/edit/:id"
                  element={
                    <RequireCompany>
                      <RequireVoucherModule moduleId="purchase-order">
                      <PurchaseOrderVoucher />
                      </RequireVoucherModule>
                    </RequireCompany>
                  }
                />
                <Route
                  path="vouchers/view/:voucherType/:voucherNo"
                  element={
                    <RequireCompany>
                      <VoucherView />
                    </RequireCompany>
                  }
                />
                <Route
                  path="vouchers/import"
                  element={
                    <RequireCompany>
                      <RequireVoucherModule
                        moduleIds={[
                          "import-vouchers",
                          "credit-debit-import",
                          "debit-note-import",
                          "credit-note-debtor-import",
                          "debit-note-debtor-import",
                        ]}
                      >
                        <VoucherImport />
                      </RequireVoucherModule>
                    </RequireCompany>
                  }
                />
                <Route
                  path="vouchers/bank-statement-import"
                  element={
                    <RequireCompany>
                      <RequireVoucherModule moduleId="bank-statement-import">
                        <BankStatementImport />
                      </RequireVoucherModule>
                    </RequireCompany>
                  }
                />
                <Route
                  path="vouchers/purchase-import"
                  element={
                    <RequireCompany>
                      <RequireVoucherModule moduleId="purchase-import">
                        <PurchaseImport />
                      </RequireVoucherModule>
                    </RequireCompany>
                  }
                />
                <Route
                  path="vouchers/sales-import"
                  element={
                    <RequireCompany>
                      <RequireVoucherModule moduleId="sales-import">
                        <SalesImport />
                      </RequireVoucherModule>
                    </RequireCompany>
                  }
                />
                {/* Dedicated Report Data Import Routes */}
                <Route
                  path="vouchers/import/ats-168"
                  element={
                    <RequireCompany>
                      <RequireVoucherModule moduleId="ats-168-import">
                        <Form26AsImportPage />
                      </RequireVoucherModule>
                    </RequireCompany>
                  }
                />
                <Route
                  path="vouchers/import/26as"
                  element={
                    <RequireCompany>
                      <RequireVoucherModule moduleId="ats-168-import">
                        <Form26AsImportPage />
                      </RequireVoucherModule>
                    </RequireCompany>
                  }
                />
                <Route
                  path="vouchers/import/gstr1-vs-gstr3b"
                  element={
                    <RequireCompany>
                      <RequireVoucherModule moduleId="gstr3b-import">
                        <Gstr1VsGstr3bImportPage />
                      </RequireVoucherModule>
                    </RequireCompany>
                  }
                />
                <Route
                  path="vouchers/import/gstr2a-vs-gstr2b"
                  element={
                    <RequireCompany>
                      <RequireVoucherModule moduleId="gstr2b-import">
                        <Gstr2aVsGstr2bImportPage />
                      </RequireVoucherModule>
                    </RequireCompany>
                  }
                />
                <Route
                  path="vouchers/import/books-vs-2a"
                  element={
                    <RequireCompany>
                      <RequireVoucherModule moduleId="gstr2a-import">
                        <BooksVs2aImportPage />
                      </RequireVoucherModule>
                    </RequireCompany>
                  }
                />
                <Route
                  path="vouchers/import/books-vs-gstr1"
                  element={
                    <RequireCompany>
                      <RequireVoucherModule moduleId="gstr1-import">
                        <BooksVsGstr1ImportPage />
                      </RequireVoucherModule>
                    </RequireCompany>
                  }
                />
                <Route
                  path="vouchers/import/books-vs-gstr3b"
                  element={
                    <RequireCompany>
                      <RequireVoucherModule moduleId="gstr3b-import">
                        <BooksVsGstr3bImportPage />
                      </RequireVoucherModule>
                    </RequireCompany>
                  }
                />
                <Route
                  path="vouchers/import/books-vs-2b"
                  element={
                    <RequireCompany>
                      <RequireVoucherModule moduleId="gstr2b-import">
                        <BooksVs2bImportPage />
                      </RequireVoucherModule>
                    </RequireCompany>
                  }
                />
                <Route
                  path="vouchers/import/books-vs-ais"
                  element={
                    <RequireCompany>
                      <RequireVoucherModule moduleId="ais-import">
                        <BooksVsAisImportPage />
                      </RequireVoucherModule>
                    </RequireCompany>
                  }
                />
                {/* Voucher Register Routes */}
                <Route
                  path="voucher-register"
                  element={
                    <RequireCompany>
                      <RequireSubscription>
                        <VoucherRegisterIndex />
                      </RequireSubscription>
                    </RequireCompany>
                  }
                />
                <Route
                  path="voucher-register/payment"
                  element={
                    <RequireCompany>
                      <RequireSubscription>
                        <PaymentRegister />
                      </RequireSubscription>
                    </RequireCompany>
                  }
                />
                <Route
                  path="voucher-register/receipt"
                  element={
                    <RequireCompany>
                      <RequireSubscription>
                        <ReceiptRegister />
                      </RequireSubscription>
                    </RequireCompany>
                  }
                />
                <Route
                  path="voucher-register/contra"
                  element={
                    <RequireCompany>
                      <RequireSubscription>
                        <ContraRegister />
                      </RequireSubscription>
                    </RequireCompany>
                  }
                />
                <Route
                  path="voucher-register/journal"
                  element={
                    <RequireCompany>
                      <RequireSubscription>
                        <JournalRegister />
                      </RequireSubscription>
                    </RequireCompany>
                  }
                />
                <Route
                  path="voucher-register/sales"
                  element={
                    <RequireCompany>
                      <RequireSubscription>
                        <SalesRegister />
                      </RequireSubscription>
                    </RequireCompany>
                  }
                />
                <Route
                  path="voucher-register/debit-note"
                  element={
                    <RequireCompany>
                      <RequireSubscription>
                        <DebitNoteRegiser />
                      </RequireSubscription>
                    </RequireCompany>
                  }
                />
                <Route
                  path="voucher-register/sales/detail/:month"
                  element={
                    <RequireCompany>
                      <SalesRepostDetails />
                    </RequireCompany>
                  }
                />
                <Route
                  path="voucher-register/purchase"
                  element={
                    <RequireCompany>
                      <RequireSubscription>
                        <PurchaseRegister />
                      </RequireSubscription>
                    </RequireCompany>
                  }
                />
                <Route
                  path="voucher-register/purchase/detail/:month"
                  element={
                    <RequireCompany>
                      <RequireSubscription>
                        <PurchseReportDetil />
                      </RequireSubscription>
                    </RequireCompany>
                  }
                />
                <Route
                  path="voucher-register/credit-note"
                  element={
                    <RequireCompany>
                      <CreditNoteRegister />
                    </RequireCompany>
                  }
                />
                <Route
                  path="voucher-register/debit-note-to-debtor"
                  element={
                    <RequireCompany>
                      <DebitNoteToDebtorRegister />
                    </RequireCompany>
                  }
                />
                <Route
                  path="voucher-register/credit-note-to-debtor"
                  element={
                    <RequireCompany>
                      <CreditNoteToDebtorRegister />
                    </RequireCompany>
                  }
                />
                <Route
                  path="voucher-register/sales-order"
                  element={
                    <RequireCompany>
                      <SalesOrderRegister />
                    </RequireCompany>
                  }
                />
                <Route
                  path="voucher-register/purchase-order"
                  element={
                    <RequireCompany>
                      <PurchaseOrderRegister />
                    </RequireCompany>
                  }
                />
                <Route
                  path="voucher-register/purchase-return"
                  element={
                    <RequireCompany>
                      <PurchaseReturnRegister />
                    </RequireCompany>
                  }
                />
                <Route
                  path="voucher-register/stock-journal"
                  element={
                    <RequireCompany>
                      <StockJournalRegister />
                    </RequireCompany>
                  }
                />
                <Route
                  path="voucher-register/delivery-note"
                  element={
                    <RequireCompany>
                      <DeliveryNoteRegister />
                    </RequireCompany>
                  }
                />
                <Route
                  path="voucher-register/quotation"
                  element={
                    <RequireCompany>
                      <QuotationRegister />
                    </RequireCompany>
                  }
                />
                <Route
                  path="voucher-register/sales-return"
                  element={
                    <RequireCompany>
                      <SalesReturnRegister />
                    </RequireCompany>
                  }
                />
                {/* Reports Routes */}
                <Route
                  path="reports"
                  element={
                    <RequireCompany>
                      <RequireSubscription>
                        <ReportsIndex />
                      </RequireSubscription>
                    </RequireCompany>
                  }
                />
                <Route
                  path="reports/voucher/payment"
                  element={
                    <RequireCompany>
                      <RequireSubscription>
                        <PaymentVoucherReport />
                      </RequireSubscription>
                    </RequireCompany>
                  }
                />
                <Route
                  path="reports/voucher/payment/detail/:month"
                  element={
                    <RequireCompany>
                      <RequireSubscription>
                        <PaymentVoucherReportDetail />
                      </RequireSubscription>
                    </RequireCompany>
                  }
                />
                <Route
                  path="reports/voucher/receipt"
                  element={
                    <RequireCompany>
                      <RequireSubscription>
                        <ReceiptVoucherReport />
                      </RequireSubscription>
                    </RequireCompany>
                  }
                />
                <Route
                  path="reports/voucher/receipt/detail/:month"
                  element={
                    <RequireCompany>
                      <RequireSubscription>
                        <ReceiptVoucherReportDetail />
                      </RequireSubscription>
                    </RequireCompany>
                  }
                />
                <Route
                  path="reports/voucher/contra"
                  element={
                    <RequireCompany>
                      <RequireSubscription>
                        <ContraVoucherReport />
                      </RequireSubscription>
                    </RequireCompany>
                  }
                />
                <Route
                  path="reports/voucher/contra/detail/:month"
                  element={
                    <RequireCompany>
                      <RequireSubscription>
                        <ContraVoucherReportDetail />
                      </RequireSubscription>
                    </RequireCompany>
                  }
                />
                <Route
                  path="reports/voucher/journal"
                  element={
                    <RequireCompany>
                      <RequireSubscription>
                        <JournalVoucherReport />
                      </RequireSubscription>
                    </RequireCompany>
                  }
                />
                <Route
                  path="reports/voucher/journal/detail/:month"
                  element={
                    <RequireCompany>
                      <RequireSubscription>
                        <JournalVoucherReportDetail />
                      </RequireSubscription>
                    </RequireCompany>
                  }
                />
                <Route
                  path="reports/voucher/sales"
                  element={
                    <RequireCompany>
                      <RequireSubscription>
                        <SalesVoucherReport />
                      </RequireSubscription>
                    </RequireCompany>
                  }
                />
                <Route
                  path="reports/voucher/sales/detail/:month"
                  element={
                    <RequireCompany>
                      <RequireSubscription>
                        <SalesVoucherReportDetail />
                      </RequireSubscription>
                    </RequireCompany>
                  }
                />
                <Route
                  path="reports/voucher/purchase"
                  element={
                    <RequireCompany>
                      <RequireSubscription>
                        <PurchaseVoucherReport />
                      </RequireSubscription>
                    </RequireCompany>
                  }
                />
                <Route
                  path="reports/voucher/purchase/detail/:month"
                  element={
                    <RequireCompany>
                      <RequireSubscription>
                        <PurchaseVoucherReportDetail />
                      </RequireSubscription>
                    </RequireCompany>
                  }
                />
                <Route
                  path="reports/day-book"
                  element={
                    <RequireCompany>
                      <DayBook />
                    </RequireCompany>
                  }
                />
                <Route
                  path="reports/ledger"
                  element={
                    <RequireCompany>
                      <LedgerReport />
                    </RequireCompany>
                  }
                />

                <Route
                  path="reports/ledger/:id"
                  element={
                    <RequireCompany>
                      <LedgerReport />
                    </RequireCompany>
                  }
                />

                <Route
                  path="reports/trial-balance"
                  element={
                    <RequireCompany>
                      <TrialBalance />
                    </RequireCompany>
                  }
                />
                <Route
                  path="reports/profit-loss"
                  element={
                    <RequireCompany>
                      <ProfitLoss />
                    </RequireCompany>
                  }
                />
                <Route
                  path="reports/profit-loss/purchase"
                  element={
                    <RequireCompany>
                      <PurchaseDetail />
                    </RequireCompany>
                  }
                />
                <Route
                  path="reports/profit-loss/purchase/alldetails"
                  element={
                    <RequireCompany>
                      <PurchaseAddDetails />
                    </RequireCompany>
                  }
                />
                <Route
                  path="reports/profit-loss/sales"
                  element={
                    <RequireCompany>
                      <SalesDetail />
                    </RequireCompany>
                  }
                />
                <Route
                  path="reports/profit-loss/sales/alldetails"
                  element={
                    <RequireCompany>
                      <SalesAddDetails />
                    </RequireCompany>
                  }
                />
                <Route
                  path="reports/profit-loss/opening-stock/alldetails"
                  element={
                    <RequireCompany>
                      <OpeningStockDetail />
                    </RequireCompany>
                  }
                />
                <Route
                  path="reports/profit-loss/purchase-item/alldetails"
                  element={
                    <RequireCompany>
                      <PurchaseItemDetail />
                    </RequireCompany>
                  }
                />
                <Route
                  path="reports/profit-loss/sales-item/alldetails"
                  element={
                    <RequireCompany>
                      <SalesItemDetail />
                    </RequireCompany>
                  }
                />
                <Route
                  path="reports/profit-loss/direct-expense/alldetails"
                  element={
                    <RequireCompany>
                      <DirectExpenseDetail />
                    </RequireCompany>
                  }
                />
                <Route
                  path="reports/profit-loss/indirect-expense/alldetails"
                  element={
                    <RequireCompany>
                      <IndirectExpenseDetail />
                    </RequireCompany>
                  }
                />
                <Route
                  path="reports/profit-loss/indirect-income/alldetails"
                  element={
                    <RequireCompany>
                      <IndirectIncomeDetail />
                    </RequireCompany>
                  }
                />
                <Route
                  path="reports/balance-sheet"
                  element={
                    <RequireCompany>
                      <BalanceSheet />
                    </RequireCompany>
                  }
                />
                <Route
                  path="reports/sub-group-summary/:groupId"
                  element={
                    <RequireCompany>
                      <SubGroupSummary />
                    </RequireCompany>
                  }
                />
                <Route
                  path="reports/group-summary"
                  element={
                    <RequireCompany>
                      <GroupSummaryIndex />
                    </RequireCompany>
                  }
                />
                <Route
                  path="reports/group-summary/:groupType"
                  element={
                    <RequireCompany>
                      <GroupSummary />
                    </RequireCompany>
                  }
                />
                <Route
                  path="reports/cash-flow"
                  element={
                    <RequireCompany>
                      <CashFlow />
                    </RequireCompany>
                  }
                />
                <Route
                  path="reports/fund-flow"
                  element={
                    <RequireCompany>
                      <FundFlow />
                    </RequireCompany>
                  }
                />
                <Route
                  path="reports/cash-flow-summary/:monthCode"
                  element={
                    <RequireCompany>
                      <CashFlowSummary />
                    </RequireCompany>
                  }
                />
                <Route
                  path="reports/group-cash-flow/:accountName"
                  element={
                    <RequireCompany>
                      <GroupCashFlow />
                    </RequireCompany>
                  }
                />
                <Route
                  path="reports/ledger-vouchers/:ledgerName"
                  element={
                    <RequireCompany>
                      <LedgerVouchers />
                    </RequireCompany>
                  }
                />
                <Route
                  path="reports/outstanding"
                  element={
                    <RequireCompany>
                      <OutstandingReports />
                    </RequireCompany>
                  }
                />
                {/* <Route
                  path="reports/outstanding/receivables"
                  element={
                    <RequireCompany>
                      <ReceivablesDetails />
                    </RequireCompany>
                  }
                /> */}
                {/* <Route
                  path="reports/outstanding/payables"
                  element={
                    <RequireCompany>
                      <Payablesdetails />
                    </RequireCompany>
                  }
                /> */}
                <Route
                  path="reports/stock-summary"
                  element={
                    <RequireCompany>
                      <StockSummary />
                    </RequireCompany>
                  }
                />
                <Route
                  path="reports/attribute-summary"
                  element={
                    <RequireCompany>
                      <AttributeSummary />
                    </RequireCompany>
                  }
                />
                <Route
                  path="reports/quantity-correction"
                  element={
                    <RequireCompany>
                      <QuantityCorrection />
                    </RequireCompany>
                  }
                />
                <Route
                  path="reports/books-matching"
                  element={
                    <RequireCompany>
                      <BooksMatchingReport />
                    </RequireCompany>
                  }
                />
                <Route
                  path="reports/item-monthly-summary"
                  element={
                    <RequireCompany>
                      <ItemMonthlySummary />
                    </RequireCompany>
                  }
                />
                <Route
                  path="reports/stock-vouchers"
                  element={
                    <RequireCompany>
                      <StockVouchers />
                    </RequireCompany>
                  }
                />
                <Route
                  path="reports/movement-analysis"
                  element={
                    <RequireCompany>
                      <MovementAnalysis />
                    </RequireCompany>
                  }
                />
                <Route
                  path="reports/ageing-analysis"
                  element={
                    <RequireCompany>
                      <AgeingAnalysis />
                    </RequireCompany>
                  }
                />
                <Route
                  path="reports/godown-summary"
                  element={
                    <RequireCompany>
                      <GodownSummary />
                    </RequireCompany>
                  }
                />
                <Route
                  path="reports/extract-sales"
                  element={
                    <RequireCompany>
                      <ExtractSales />
                    </RequireCompany>
                  }
                />
                <Route
                  path="reports/extract-purchase"
                  element={
                    <RequireCompany>
                      <ExtractPurchase />
                    </RequireCompany>
                  }
                />
                <Route
                  path="reports/sales-report"
                  element={
                    <RequireCompany>
                      <SalesReport />
                    </RequireCompany>
                  }
                />
                <Route
                  path="reports/sales-invoice-matching"
                  element={
                    <RequireCompany>
                      <SalesInvoiceMatching />
                    </RequireCompany>
                  }
                />
                <Route
                  path="reports/purchase-report"
                  element={
                    <RequireCompany>
                      <PurchaseReport1 />
                    </RequireCompany>
                  }
                />
                <Route
                  path="reports/purchase-invoice-matching"
                  element={
                    <RequireCompany>
                      <PurchaseInvoiceMatching1 />
                    </RequireCompany>
                  }
                />
                <Route
                  path="reports/b2b"
                  element={
                    <RequireCompany>
                      <B2B />
                    </RequireCompany>
                  }
                />
                <Route
                  path="reports/b2c"
                  element={
                    <RequireCompany>
                      <B2C />
                    </RequireCompany>
                  }
                />
                <Route
                  path="reports/b2bhsn"
                  element={
                    <RequireCompany>
                      <B2BHsn />
                    </RequireCompany>
                  }
                />
                <Route
                  path="reports/b2chsn"
                  element={
                    <RequireCompany>
                      <B2CHsn />
                    </RequireCompany>
                  }
                />
                <Route
                  path="reports/allhsn"
                  element={
                    <RequireCompany>
                      <AllSaleHsn />
                    </RequireCompany>
                  }
                />
                <Route
                  path="reports/b2bpurchase"
                  element={
                    <RequireCompany>
                      <B2BPurchase />
                    </RequireCompany>
                  }
                />
                <Route
                  path="reports/b2cpurchase"
                  element={
                    <RequireCompany>
                      <B2CPurchase />
                    </RequireCompany>
                  }
                />
                <Route
                  path="reports/b2bhsnpurchase"
                  element={
                    <RequireCompany>
                      <B2BHsnPurchase />
                    </RequireCompany>
                  }
                />
                <Route
                  path="reports/b2chsnpurchase"
                  element={
                    <RequireCompany>
                      <B2CHsnPurchase />
                    </RequireCompany>
                  }
                />
                <Route
                  path="reports/allhsnpurchase"
                  element={
                    <RequireCompany>
                      <AllHsnPurachase />
                    </RequireCompany>
                  }
                />
                <Route
                  path="reports/consolidation"
                  element={
                    <RequireCompany>
                      <Consolidation />
                    </RequireCompany>
                  }
                />
                <Route
                  path="reports/fixed-assets-schedule"
                  element={
                    <RequireCompany>
                      <FixedAssetsSchedule />
                    </RequireCompany>
                  }
                />
                <Route
                  path="reports/ledger-caraction"
                  element={
                    <RequireCompany>
                      <LedgerCaraction />
                    </RequireCompany>
                  }
                />
                <Route
                  path="reports/account-summary"
                  element={
                    <RequireCompany>
                      <AccountSummary />
                    </RequireCompany>
                  }
                />
                <Route
                  path="reports/ats-168"
                  element={
                    <RequireCompany>
                      <RequireSubscription>
                        <Form26ASReport />
                      </RequireSubscription>
                    </RequireCompany>
                  }
                />
                <Route
                  path="reports/books-vs-ats-168"
                  element={
                    <RequireCompany>
                      <RequireSubscription>
                        <Form26ASReport />
                      </RequireSubscription>
                    </RequireCompany>
                  }
                />
                <Route
                  path="reports/26as"
                  element={
                    <RequireCompany>
                      <RequireSubscription>
                        <Form26ASReport />
                      </RequireSubscription>
                    </RequireCompany>
                  }
                />
                <Route
                  path="reports/26as-report"
                  element={
                    <RequireCompany>
                      <RequireSubscription>
                        <Form26ASReport />
                      </RequireSubscription>
                    </RequireCompany>
                  }
                />
                <Route
                  path="reports/books-vs-26as"
                  element={
                    <RequireCompany>
                      <RequireSubscription>
                        <Form26ASReport />
                      </RequireSubscription>
                    </RequireCompany>
                  }
                />
                <Route
                  path="reports/books-vs-gstr3b"
                  element={
                    <RequireCompany>
                      <RequireSubscription>
                        <BooksVsGstr3bReport />
                      </RequireSubscription>
                    </RequireCompany>
                  }
                />
                <Route
                  path="reports/gstr1-vs-gstr3b"
                  element={
                    <RequireCompany>
                      <RequireSubscription>
                        <Gstr1VsGstr3bReport />
                      </RequireSubscription>
                    </RequireCompany>
                  }
                />
                <Route
                  path="reports/gstr2a-vs-gstr2b"
                  element={
                    <RequireCompany>
                      <RequireSubscription>
                        <Gstr2aVsGstr2bReport />
                      </RequireSubscription>
                    </RequireCompany>
                  }
                />
                <Route
                  path="reports/books-vs-2a"
                  element={
                    <RequireCompany>
                      <RequireSubscription>
                        <BooksVs2aReport />
                      </RequireSubscription>
                    </RequireCompany>
                  }
                />
                <Route
                  path="reports/books-comparison"
                  element={
                    <RequireCompany>
                      <RequireSubscription>
                        <BooksComparisonSummary />
                      </RequireSubscription>
                    </RequireCompany>
                  }
                />
                <Route
                  path="reports/books-vs-gstr1"
                  element={
                    <RequireCompany>
                      <RequireSubscription>
                        <BooksVsGstr1Report />
                      </RequireSubscription>
                    </RequireCompany>
                  }
                />
                <Route
                  path="reports/books-vs-2b"
                  element={
                    <RequireCompany>
                      <RequireSubscription>
                        <BooksVs2bReport />
                      </RequireSubscription>
                    </RequireCompany>
                  }
                />
                <Route
                  path="reports/books-vs-ais"
                  element={
                    <RequireCompany>
                      <RequireSubscription>
                        <BooksVsAisReport />
                      </RequireSubscription>
                    </RequireCompany>
                  }
                />
                <Route
                  path="reports/ledger-confirmation"
                  element={
                    <RequireCompany>
                      <RequireSubscription>
                        <LedgerConfirmationReport />
                      </RequireSubscription>
                    </RequireCompany>
                  }
                />
                <Route
                  path="reports/ledger-confirmation/:id"
                  element={
                    <RequireCompany>
                      <RequireSubscription>
                        <LedgerConfirmationReport />
                      </RequireSubscription>
                    </RequireCompany>
                  }
                />
                <Route
                  path="reports/creditors-statement"
                  element={
                    <RequireCompany>
                      <RequireSubscription>
                        <CreditorsStatement />
                      </RequireSubscription>
                    </RequireCompany>
                  }
                />
                <Route
                  path="reports/creditors-statement/:id"
                  element={
                    <RequireCompany>
                      <RequireSubscription>
                        <CreditorsStatement />
                      </RequireSubscription>
                    </RequireCompany>
                  }
                />
                <Route
                  path="reports/income-expenditure"
                  element={
                    <RequireCompany>
                      <RequireSubscription>
                        <IncomeExpenditure />
                      </RequireSubscription>
                    </RequireCompany>
                  }
                />
                <Route
                  path="reports/capital-account"
                  element={
                    <RequireCompany>
                      <RequireSubscription>
                        <CapitalAccount />
                      </RequireSubscription>
                    </RequireCompany>
                  }
                />
                <Route
                  path="reports/rcm-report"
                  element={
                    <RequireCompany>
                      <RequireSubscription>
                        <RCMReport />
                      </RequireSubscription>
                    </RequireCompany>
                  }
                />
                <Route
                  path="reports/receipt-payment-account"
                  element={
                    <RequireCompany>
                      <RequireSubscription>
                        <ReceiptPaymentAccount />
                      </RequireSubscription>
                    </RequireCompany>
                  }
                />
                <Route
                  path="reports/tax-status"
                  element={
                    <RequireCompany>
                      <RequireSubscription>
                        <TaxStatusReport />
                      </RequireSubscription>
                    </RequireCompany>
                  }
                />
                <Route
                  path="reports/books-status"
                  element={
                    <RequireCompany>
                      <RequireSubscription>
                        <BooksComparisonSummary />
                      </RequireSubscription>
                    </RequireCompany>
                  }
                />
                <Route
                  path="reports/financial-analysis"
                  element={
                    <RequireCompany>
                      <RequireSubscription>
                        <ReportComingSoon title="Financial Analysis" category="Accounting Reports" />
                      </RequireSubscription>
                    </RequireCompany>
                  }
                />
                <Route
                  path="reports/ratio-analysis"
                  element={
                    <RequireCompany>
                      <RequireSubscription>
                        <RatioAnalysis />
                      </RequireSubscription>
                    </RequireCompany>
                  }
                />
                <Route
                  path="reports/financial-changes"
                  element={
                    <RequireCompany>
                      <RequireSubscription>
                        <FinancialChanges />
                      </RequireSubscription>
                    </RequireCompany>
                  }
                />
                <Route
                  path="reports/ded-stock"
                  element={
                    <RequireCompany>
                      <RequireSubscription>
                        <DeadStockReport />
                      </RequireSubscription>
                    </RequireCompany>
                  }
                />
                <Route
                  path="reports/dead-stock"
                  element={
                    <RequireCompany>
                      <RequireSubscription>
                        <DeadStockReport />
                      </RequireSubscription>
                    </RequireCompany>
                  }
                />
                <Route
                  path="reports/gst-analysis"
                  element={
                    <RequireCompany>
                      <GSTAnalysis />
                    </RequireCompany>
                  }
                />
                <Route
                  path="reports/gst-assessment"
                  element={
                    <RequireCompany>
                      <GSTAnalysis />
                    </RequireCompany>
                  }
                />
                <Route
                  path="reports/ledger-caraction/:id"
                  element={
                    <RequireCompany>
                      <LedgerCaraction />
                    </RequireCompany>
                  }
                />
                {/* GST Module Routes */}
                <Route
                  path="gst/gstr-1"
                  element={
                    <RequireCompany>
                      <GSTR1 />
                    </RequireCompany>
                  }
                />
                <Route
                  path="gst/gstr-1/b2b"
                  element={
                    <RequireCompany>
                      <Gstr2B2b />
                    </RequireCompany>
                  }
                />
                <Route
                  path="gst/gstr-1/b2cl"
                  element={
                    <RequireCompany>
                      <GstrB2cl />
                    </RequireCompany>
                  }
                />
                <Route
                  path="gst/gstr-1/b2c-small"
                  element={
                    <RequireCompany>
                      <GstrB2cs />
                    </RequireCompany>
                  }
                />
                <Route
                  path="gst/gstr-1/hsn-summary"
                  element={
                    <RequireCompany>
                      <HSNSummary />
                    </RequireCompany>
                  }
                />
                <Route
                  path="gst/gstr-1/hsn-summary-b2c"
                  element={
                    <RequireCompany>
                      <HSNSummaryB2C />
                    </RequireCompany>
                  }
                />
                <Route
                  path="gst/gstr-3b"
                  element={
                    <RequireCompany>
                      <GSTR3B />
                    </RequireCompany>
                  }
                />
                <Route
                  path="gst/gstr-9"
                  element={
                    <RequireCompany>
                      <GSTR9 />
                    </RequireCompany>
                  }
                />
                <Route
                  path="gst/gstr-9c"
                  element={
                    <RequireCompany>
                      <GSTR9C />
                    </RequireCompany>
                  }
                />
                <Route
                  path="gst/gstr-2a"
                  element={
                    <RequireCompany>
                      <ComingSoon title="GSTR-2A" />
                    </RequireCompany>
                  }
                />
                <Route
                  path="gst/gst-analysis"
                  element={
                    <RequireCompany>
                      <GSTAnalysis />
                    </RequireCompany>
                  }
                />
                <Route
                  path="gst"
                  element={
                    <RequireCompany>
                      <GSTModule />
                    </RequireCompany>
                  }
                />
                <Route
                  path="gst/calculator"
                  element={
                    <RequireCompany>
                      <GSTCalculator />
                    </RequireCompany>
                  }
                />
                <Route
                  path="gst/hsn-codes"
                  element={
                    <RequireCompany>
                      <HSNCodes />
                    </RequireCompany>
                  }
                />
                <Route
                  path="gst/compliance"
                  element={
                    <RequireCompany>
                      <ComplianceCheck />
                    </RequireCompany>
                  }
                />
                <Route
                  path="gst/rates"
                  element={
                    <RequireCompany>
                      <GSTRates />
                    </RequireCompany>
                  }
                />
                <Route
                  path="gst/registration"
                  element={
                    <RequireCompany>
                      <GSTRegistration />
                    </RequireCompany>
                  }
                />
                <Route
                  path="gst/import"
                  element={
                    <RequireCompany>
                      <ImportData />
                    </RequireCompany>
                  }
                />
                <Route
                  path="gst/reconciliation"
                  element={
                    <RequireCompany>
                      <Reconciliation />
                    </RequireCompany>
                  }
                />
                <Route
                  path="gst/export"
                  element={
                    <RequireCompany>
                      <ExportReturns />
                    </RequireCompany>
                  }
                />
                <Route
                  path="gst/e-way-bill"
                  element={
                    <RequireCompany>
                      <EWayBill />
                    </RequireCompany>
                  }
                />
                <Route
                  path="gst/summary"
                  element={
                    <RequireCompany>
                      <GSTSummary />
                    </RequireCompany>
                  }
                />
                {/* TDS Module Routes */}
                <Route
                  path="tds"
                  element={
                    <RequireCompany>
                      <TDSModule />
                    </RequireCompany>
                  }
                />
                <Route
                  path="tds/form-24q"
                  element={
                    <RequireCompany>
                      <Form24Q />
                    </RequireCompany>
                  }
                />
                <Route
                  path="tds/form-26q"
                  element={
                    <RequireCompany>
                      <Form26Q />
                    </RequireCompany>
                  }
                />
                <Route
                  path="tds/form-27q"
                  element={
                    <RequireCompany>
                      <Form27QPage />
                    </RequireCompany>
                  }
                />
                <Route
                  path="tds/form-27eq"
                  element={
                    <RequireCompany>
                      <Form27EQ />
                    </RequireCompany>
                  }
                />
                <Route
                  path="tds/summary"
                  element={
                    <RequireCompany>
                      <TDSSummary />
                    </RequireCompany>
                  }
                />
                <Route
                  path="tds/rates"
                  element={
                    <RequireCompany>
                      <TDSRates />
                    </RequireCompany>
                  }
                />
                <Route
                  path="tds/form-16"
                  element={
                    <RequireCompany>
                      <Form16 />
                    </RequireCompany>
                  }
                />
                <Route
                  path="tds/compliance"
                  element={
                    <RequireCompany>
                      <ComplianceCheck2 />
                    </RequireCompany>
                  }
                />
                <Route
                  path="tds/deductees"
                  element={
                    <RequireCompany>
                      <DeducteeMaster />
                    </RequireCompany>
                  }
                />
                <Route
                  path="tds/tan"
                  element={
                    <RequireCompany>
                      <TANRegistration />
                    </RequireCompany>
                  }
                />
                <Route
                  path="tds/form-26qb"
                  element={
                    <RequireCompany>
                      <Form26QB />
                    </RequireCompany>
                  }
                />
                <Route
                  path="tds/form-26qc"
                  element={
                    <RequireCompany>
                      <Form26QC />
                    </RequireCompany>
                  }
                />
                {/* TDS Report Module Routes */}
                <Route
                  path="tds-report"
                  element={
                    <RequireCompany>
                      <TDSReportModule />
                    </RequireCompany>
                  }
                />
                <Route
                  path="tds-report/form-24q"
                  element={
                    <RequireCompany>
                      <Form24Q />
                    </RequireCompany>
                  }
                />
                <Route
                  path="tds-report/form-26q"
                  element={
                    <RequireCompany>
                      <Form26QReport />
                    </RequireCompany>
                  }
                />
                <Route
                  path="tds-report/form-27q"
                  element={
                    <RequireCompany>
                      <Form27QPage />
                    </RequireCompany>
                  }
                />
                <Route
                  path="tds-report/form-27eq"
                  element={
                    <RequireCompany>
                      <Form27EQ />
                    </RequireCompany>
                  }
                />
                <Route
                  path="tds-report/summary"
                  element={
                    <RequireCompany>
                      <TDSSummary />
                    </RequireCompany>
                  }
                />
                <Route
                  path="tds-report/rates"
                  element={
                    <RequireCompany>
                      <TDSRates />
                    </RequireCompany>
                  }
                />
                <Route
                  path="tds-report/form-16"
                  element={
                    <RequireCompany>
                      <Form16 />
                    </RequireCompany>
                  }
                />
                <Route
                  path="tds-report/compliance"
                  element={
                    <RequireCompany>
                      <ComplianceCheck2 />
                    </RequireCompany>
                  }
                />
                <Route
                  path="tds-report/deductees"
                  element={
                    <RequireCompany>
                      <DeducteeMaster />
                    </RequireCompany>
                  }
                />
                <Route
                  path="tds-report/tan"
                  element={
                    <RequireCompany>
                      <TANRegistration />
                    </RequireCompany>
                  }
                />
                <Route
                  path="tds-report/form-26qb"
                  element={
                    <RequireCompany>
                      <Form26QB />
                    </RequireCompany>
                  }
                />
                <Route
                  path="tds-report/form-26qc"
                  element={
                    <RequireCompany>
                      <Form26QC />
                    </RequireCompany>
                  }
                />
                {/* Audit Module Routes */}
                <Route
                  path="audit"
                  element={
                    <RequireCompany>
                      <AuditModule />
                    </RequireCompany>
                  }
                />
                <Route
                  path="loan"
                  element={
                    <RequireCompany>
                      <LoanModule />
                    </RequireCompany>
                  }
                />
                <Route
                  path="loan/cma"
                  element={
                    <RequireCompany>
                      <CMAModule />
                    </RequireCompany>
                  }
                />
                <Route
                  path="loan/cma-report"
                  element={
                    <RequireCompany>
                      <CMAReport />
                    </RequireCompany>
                  }
                />
                <Route
                  path="audit/summary"
                  element={
                    <RequireCompany>
                      <AuditSummary />
                    </RequireCompany>
                  }
                />
                <Route
                  path="audit/transaction-log"
                  element={
                    <RequireCompany>
                      <TransactionLog />
                    </RequireCompany>
                  }
                />
                <Route
                  path="audit/user-activity"
                  element={
                    <RequireCompany>
                      <UserActivity />
                    </RequireCompany>
                  }
                />
                <Route
                  path="audit/login-history"
                  element={
                    <RequireCompany>
                      <LoginHistory />
                    </RequireCompany>
                  }
                />
                <Route
                  path="audit/data-changes"
                  element={
                    <RequireCompany>
                      <DataChanges />
                    </RequireCompany>
                  }
                />
                <Route
                  path="audit/security"
                  element={
                    <RequireCompany>
                      <SecuritySettings />
                    </RequireCompany>
                  }
                />
                <Route
                  path="audit/compliance"
                  element={
                    <RequireCompany>
                      <AuditCompliance />
                    </RequireCompany>
                  }
                />
                <Route
                  path="audit/risk"
                  element={
                    <RequireCompany>
                      <RiskAssessment />
                    </RequireCompany>
                  }
                />
                <Route
                  path="audit/fraud"
                  element={
                    <RequireCompany>
                      <FraudDetection />
                    </RequireCompany>
                  }
                />
                <Route
                  path="audit/exceptions"
                  element={
                    <RequireCompany>
                      <ExceptionReports />
                    </RequireCompany>
                  }
                />
                <Route
                  path="audit/period-analysis"
                  element={
                    <RequireCompany>
                      <PeriodAnalysis />
                    </RequireCompany>
                  }
                />
                <Route
                  path="audit/user-reports"
                  element={
                    <RequireCompany>
                      <UserReports />
                    </RequireCompany>
                  }
                />
                <Route
                  path="loan/dpr"
                  element={
                    <RequireCompany>
                      <DPRReport />
                    </RequireCompany>
                  }
                />
                <Route
                  path="loan/networth-certificate"
                  element={
                    <RequireCompany>
                      <RequireSubscription>
                        <ReportComingSoon title="Networth Certificate" category="Loan Module" />
                      </RequireSubscription>
                    </RequireCompany>
                  }
                />
                <Route
                  path="audit/3-Cb"
                  element={
                    <RequireCompany>
                      <Form3CB />
                    </RequireCompany>
                  }
                />
                <Route
                  path="audit/3-ca"
                  element={
                    <RequireCompany>
                      <Form3CA />
                    </RequireCompany>
                  }
                />
                <Route
                  path="audit/3-cd"
                  element={
                    <RequireCompany>
                      <Form3CD />
                    </RequireCompany>
                  }
                />
                {/* Income Tax Module Routes */}
                <Route
                  path="income-tax"
                  element={
                    <RequireCompany>
                      <IncomeTaxIndex />
                    </RequireCompany>
                  }
                />
                <Route
                  path="income-tax/itr-filing"
                  element={
                    <RequireCompany>
                      <ITRFiling />
                    </RequireCompany>
                  }
                />
                <Route
                  path="income-tax/calculator"
                  element={
                    <RequireCompany>
                      <TaxCalculator />
                    </RequireCompany>
                  }
                />
                <Route
                  path="income-tax/assessee"
                  element={
                    <RequireCompany>
                      <AssesseeManagement />
                    </RequireCompany>
                  }
                />
                <Route
                  path="income-tax/business-income"
                  element={
                    <RequireCompany>
                      <BusinessIncomeManagement />
                    </RequireCompany>
                  }
                />
                <Route
                  path="income-tax/investment"
                  element={
                    <RequireCompany>
                      <InvestmentManagement />
                    </RequireCompany>
                  }
                />
                <Route
                  path="income-tax/capital-gains"
                  element={
                    <RequireCompany>
                      <CapitalGainsManagement />
                    </RequireCompany>
                  }
                />
                <Route
                  path="income-tax/tds"
                  element={
                    <RequireCompany>
                      <TDSManagement />
                    </RequireCompany>
                  }
                />
                <Route
                  path="income-tax/reports"
                  element={
                    <RequireCompany>
                      <IncomeTaxReports />
                    </RequireCompany>
                  }
                />
                <Route
                  path="income-tax/salary"
                  element={
                    <RequireCompany>
                      <SalaryIncomeManagement />
                    </RequireCompany>
                  }
                />
                <Route
                  path="income-tax/house-property"
                  element={
                    <RequireCompany>
                      <HousePropertyIncomeManagement />
                    </RequireCompany>
                  }
                />
                <Route
                  path="income-tax/other-sources"
                  element={
                    <RequireCompany>
                      <OtherSourcesIncomeManagement />
                    </RequireCompany>
                  }
                />
                {/* Legacy route aliases for backward compatibility */}
                <Route
                  path="income-tax/business"
                  element={
                    <RequireCompany>
                      <BusinessIncomeManagement />
                    </RequireCompany>
                  }
                />
                <Route
                  path="income-tax/deductions"
                  element={
                    <RequireCompany>
                      <InvestmentManagement />
                    </RequireCompany>
                  }
                />
                {/* Config Module Routes */}
                <Route
                  path="config"
                  element={
                    <RequireCompany>
                      <ConfigModule />
                    </RequireCompany>
                  }
                />
                <Route
                  path="config/general"
                  element={
                    <RequireCompany>
                      <GeneralSettings />
                    </RequireCompany>
                  }
                />
                <Route
                  path="config/database"
                  element={
                    <RequireCompany>
                      <DatabaseSettings />
                    </RequireCompany>
                  }
                />
                <Route
                  path="config/backup"
                  element={
                    <RequireCompany>
                      <BackupRestore />
                    </RequireCompany>
                  }
                />
                <Route
                  path="config/display"
                  element={
                    <RequireCompany>
                      <DisplaySettings />
                    </RequireCompany>
                  }
                />
                <Route
                  path="config/users"
                  element={
                    <RequireCompany>
                      <UserAccounts />
                    </RequireCompany>
                  }
                />
                <Route
                  path="config/permissions"
                  element={
                    <RequireCompany>
                      <Permissions />
                    </RequireCompany>
                  }
                />
                <Route
                  path="config/roles"
                  element={
                    <RequireCompany>
                      <RoleManagement />
                    </RequireCompany>
                  }
                />
                <Route
                  path="config/access"
                  element={
                    <RequireCompany>
                      <AccessControl />
                    </RequireCompany>
                  }
                />
                <Route
                  path="config/set-profit"
                  element={
                    <RequireCompany>
                      <SetProfit />
                    </RequireCompany>
                  }
                />
                <Route
                  path="config/sales-fifo"
                  element={
                    <RequireCompany>
                      <SalesByFifo />
                    </RequireCompany>
                  }
                />
                <Route
                  path="config/profile"
                  element={
                    <RequireCompany>
                      <Profile />
                    </RequireCompany>
                  }
                />
                <Route
                  path="config/update-profile"
                  element={
                    <RequireCompany>
                      <UpdateProfile />
                    </RequireCompany>
                  }
                />
              </Route>
            </Routes>
            </Suspense>
          </Router>
        </AppProvider>
      </CompanyProvider>
    </AuthProvider>
  );
}

export default App;
