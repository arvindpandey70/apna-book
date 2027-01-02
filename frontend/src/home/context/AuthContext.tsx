import React, { createContext, useContext, useState, useEffect } from "react";
import { clearAuthSession, isAuthTokenExpired } from "../../utils/authToken";

interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  companyName: string;
  phoneNumber: string;
  pan: string;
  userLimit: number;
  hasSubscription: boolean;
  // Subscription / trial info
  subscriptionStatus?: "active" | "expired" | "cancelled";
  isTrial?: boolean;
  trialEndsAt?: string | null;
  trialDaysRemaining?: number;
  isExpired?: boolean;
  hasCompany?: boolean;
  companyId?: string | null;
  subscriptionPlan?: "basic" | "professional" | "enterprise";
  createdAt?: string;
  lastLoginAt?: string;
  userType?: string;
  address?: string;
}

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<boolean>;
  logout: () => void;
  register: (userData: RegisterData) => Promise<boolean>;
  updateSubscription: (plan: "basic" | "professional" | "enterprise") => void;
  hasCompany: boolean;
  companyId: string | null;
  updateCompany: (companyId: string, companyInfo?: any) => void;
  isAuthenticated: boolean;
  permissions: Record<string, boolean>;
  modulePermissions: Record<string, boolean>;
  modulePermissionsLoaded: boolean;
  refreshModulePermissions: () => Promise<void>;
  checkPermission: (moduleId: string) => boolean;
}

interface RegisterData {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  companyName: string;
  phoneNumber: string;
  pan: string;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [companyId, setCompanyId] = useState<string | null>(null);
  const [hasCompany, setHasCompany] = useState<boolean>(false);
  const [permissions, setPermissions] = useState<Record<string, boolean>>({});
  const [modulePermissions, setModulePermissions] = useState<Record<string, boolean>>({});
  const [modulePermissionsLoaded, setModulePermissionsLoaded] = useState(false);

  const refreshModulePermissions = async () => {
    const token = localStorage.getItem("token");
    if (!token || isAuthTokenExpired(token)) {
      setModulePermissions({});
      setModulePermissionsLoaded(true);
      return;
    }

    const activeCompanyId =
      localStorage.getItem("company_id") ||
      localStorage.getItem("active_company_id") ||
      null;

    try {
      const baseUrl = import.meta.env.VITE_API_URL || "https://apna-book.onrender.com";
      const qs = activeCompanyId
        ? `?company_id=${encodeURIComponent(activeCompanyId)}`
        : "";
      const res = await fetch(`${baseUrl}/api/voucher-import-permissions/me${qs}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setModulePermissions(data.modules && typeof data.modules === "object" ? data.modules : {});
      } else {
        // Fail open for non-catalog modules if API rejects — empty map skips module-role gating
        setModulePermissions({});
      }
    } catch (err) {
      console.error("Error loading voucher/import module permissions:", err);
      setModulePermissions({});
    } finally {
      setModulePermissionsLoaded(true);
    }
  };

  useEffect(() => {
    // Check if user is logged in on app start
    try {
      const savedUser = localStorage.getItem("user");
      const savedUserType = localStorage.getItem("userType");
      const savedToken = localStorage.getItem("token");

      console.log(savedUser);
      if (!savedToken || isAuthTokenExpired(savedToken)) {
        clearAuthSession();
        setUser(null);
      } else if (savedUser) {
        const parsedUser = JSON.parse(savedUser);
        if (!parsedUser.userType && savedUserType) {
          parsedUser.userType = savedUserType;
        }
        setUser(parsedUser);
      }

      const caEmployeeId = localStorage.getItem("user_id");
      // If CA employee, fetch permissions
      if (savedUserType === "ca_employee" && caEmployeeId) {
        fetch(`${import.meta.env.VITE_API_URL}/api/ca-employee-permissions?ca_employee_id=${caEmployeeId}`)
          .then(res => res.json())
          .then(data => {
            let perms = data.permissions || {};
            if (typeof perms === 'string') {
              try { perms = JSON.parse(perms); } catch (e) { perms = {}; }
            }
            setPermissions(perms);
          })
          .catch(err => console.error("Error loading permissions:", err));
      }

      // Admin-configured voucher & import module permissions for current role
      void refreshModulePermissions();

      // Check URL search params for company_id (e.g. from Admin direct login)
      let activeParamCompanyId: string | null = null;
      try {
        const urlParams = new URLSearchParams(window.location.search);
        activeParamCompanyId = urlParams.get("company_id") || urlParams.get("companyId");
        if (activeParamCompanyId) {
          localStorage.setItem("company_id", activeParamCompanyId);
          localStorage.setItem("active_company_id", activeParamCompanyId);
          localStorage.setItem("company", "true");
        }
      } catch (e) {}

      // read company info from localStorage
      const savedCompany = localStorage.getItem("company");
      const savedCompanyId = activeParamCompanyId || localStorage.getItem("company_id");
      if (savedCompany === "true" || savedCompany === "1" || activeParamCompanyId) {
        setHasCompany(true);
      }
      if (savedCompanyId) {
        setCompanyId(savedCompanyId);
        // If company_id exists but company flag wasn't set, ensure hasCompany is true
        setHasCompany(true);
      }
    } catch (error) {
      console.error("Error loading user from localStorage:", error);
      // Clear corrupted data
      localStorage.removeItem("user");
      void refreshModulePermissions();
    }
    setIsLoading(false);
  }, []);

  // Reload company-scoped module permissions whenever active company changes
  useEffect(() => {
    if (!user) return;
    setModulePermissionsLoaded(false);
    void refreshModulePermissions();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [companyId, user?.id, user?.userType]);

  // Keep subscription / trial info in sync with backend for current company
  useEffect(() => {
    const fetchSubscriptionStatus = async () => {
      if (!user) return;
      if (user.userType !== 'accountant' && user.userType !== 'ca' && !companyId) return;

      const userType = user.userType || localStorage.getItem("userType") || "";
      const userId = user.id || localStorage.getItem("user_id") || "";

      // Accountant / CA partner bypass: 365 days free access
      if (userType === 'accountant' || userType === 'ca') {
        const token = localStorage.getItem('token');
        try {
          const res = await fetch(`${import.meta.env.VITE_API_URL}/api/accountant/subscription-status`, {
            headers: token ? { Authorization: `Bearer ${token}` } : {}
          });
          if (res.ok) {
            const data = await res.json();
            const sub = data.subscription;
            if (sub) {
              const updatedUser: User = {
                ...user,
                subscriptionStatus: sub.status,
                isTrial: !!sub.isTrial,
                trialEndsAt: sub.endDate ?? null,
                trialDaysRemaining: sub.daysRemaining,
                isExpired: !!sub.isExpired,
                hasSubscription: !!sub.hasAccess,
              };
              setUser(updatedUser);
              try {
                localStorage.setItem("user", JSON.stringify(updatedUser));
              } catch {}
              return;
            }
          }
        } catch (e) {
          console.error("Error fetching accountant subscription status:", e);
        }
        return;
      }
      if (userType === 'new_ca') {
        const updatedUser: User = {
          ...user,
          subscriptionStatus: 'active',
          isTrial: false,
          trialDaysRemaining: 365,
          isExpired: false,
          hasSubscription: true,
        };
        setUser(updatedUser);
        try {
          localStorage.setItem("user", JSON.stringify(updatedUser));
        } catch {}
        return;
      }

      try {
        const queryParams = new URLSearchParams();
        if (userType) queryParams.append("user_type", userType);
        if (userId) queryParams.append("user_id", String(userId));
        const qs = queryParams.toString() ? `?${queryParams.toString()}` : "";

        const res = await fetch(
          `${import.meta.env.VITE_API_URL}/api/company-subscription/status/${companyId}${qs}`,
          { credentials: "include" }
        );
        if (!res.ok) return;

        const json = await res.json();
        const status = json?.data;
        if (!status) return;

        const updatedUser: User = {
          ...user,
          subscriptionStatus: status.status,
          isTrial: !!status.isTrial,
          trialEndsAt: status.endDate ?? null,
          trialDaysRemaining: status.daysRemaining,
          isExpired: !!status.isExpired,
          hasSubscription: !!status.hasSubscription,
        };
        setUser(updatedUser);
        try {
          localStorage.setItem("user", JSON.stringify(updatedUser));
        } catch {
          // ignore localStorage write failures
        }
      } catch (err) {
        console.error("Error refreshing subscription status:", err);
      }
    };

    fetchSubscriptionStatus();
  }, [companyId, user?.userType, user?.id]);

  const login = async (email: string, password: string): Promise<boolean> => {
    setIsLoading(true);
    try {
      const baseUrl = import.meta.env.VITE_API_URL || 'https://apna-book.onrender.com';
      const response = await fetch(
        `${baseUrl}/api/login`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        console.error("Login failed:", data);
        setIsLoading(false);
        return false;
      }

      // Prefer server-provided user object, fall back to data itself
      const userFromResponse = data.user ?? data;

      // Normalize a minimal user object if backend returns different shape
      const subscription = (data as any).subscription || null;

      const newUser: User = {
        id:
          userFromResponse.id?.toString() ??
          userFromResponse.user_id?.toString() ??
          "0",
        email: userFromResponse.email ?? email,
        firstName:
          userFromResponse.firstName ?? userFromResponse.first_name ?? "",
        lastName: userFromResponse.lastName ?? userFromResponse.last_name ?? "",
        companyName:
          userFromResponse.companyName ?? userFromResponse.company_name ?? "",
        phoneNumber:
          userFromResponse.phoneNumber ?? userFromResponse.phone_number ?? "",
        pan:
          userFromResponse.pan ?? "",
        userLimit:
          userFromResponse.userLimit ?? 1,
        hasSubscription:
          subscription?.hasSubscription !== undefined
            ? !!subscription.hasSubscription
            : (!!userFromResponse.hasSubscription),
        subscriptionStatus: subscription?.status,
        isTrial: subscription?.isTrial ?? false,
        trialEndsAt: subscription?.endDate ?? null,
        trialDaysRemaining: subscription?.daysRemaining !== undefined ? subscription.daysRemaining : (subscription?.isExpired ? 0 : undefined),
        isExpired: subscription?.isExpired ?? false,
        hasCompany: data.hasCompany ?? false,
        companyId: data.companyId?.toString() ?? null,
        subscriptionPlan: userFromResponse.subscriptionPlan,
        createdAt: userFromResponse.createdAt ?? userFromResponse.created_at,
        lastLoginAt:
          userFromResponse.lastLoginAt ?? userFromResponse.last_login_at,
        userType: data.role || userFromResponse.userType || "user",
        address: userFromResponse.address ?? "",
      };

      setUser(newUser);

      try {
        // Clear previous user-specific keys to guarantee complete user isolation
        const keysToClear = [
          "token", "user", "userType", "company", "company_id", "active_company_id",
          "companyInfo", "employee_id", "user_id", "supplier", "companies"
        ];
        keysToClear.forEach(k => localStorage.removeItem(k));

        if (data.token) localStorage.setItem("token", data.token);
        localStorage.setItem("user", JSON.stringify(newUser));
        if (data.role) localStorage.setItem("userType", data.role);
        localStorage.setItem("company", String(Boolean(data.hasCompany)));
        if (data.companyId) {
          localStorage.setItem("company_id", String(data.companyId));
          localStorage.setItem("active_company_id", String(data.companyId));
        }
        if (data.companyInfo) {
          localStorage.setItem("companyInfo", JSON.stringify(data.companyInfo));
        }
        if (data.employee_id !== undefined && data.employee_id !== null) {
          localStorage.setItem("employee_id", String(data.employee_id));
        }
        if (data.user_id !== undefined && data.user_id !== null) {
          localStorage.setItem("user_id", String(data.user_id));
        }
        if (data.supplier !== undefined)
          localStorage.setItem("supplier", String(data.supplier));
        if (data.companies !== undefined)
          localStorage.setItem("companies", JSON.stringify(data.companies));
      } catch (e) {
        console.warn("Could not write all items to localStorage:", e);
      }

      // Ensure React state reflects backend-provided company info immediately
      setHasCompany(Boolean(data.hasCompany));
      setCompanyId(data.companyId ? String(data.companyId) : null);

      if (data.role === "ca_employee" && data.user_id) {
        fetch(`${import.meta.env.VITE_API_URL}/api/ca-employee-permissions?ca_employee_id=${data.user_id}`)
          .then(res => res.json())
          .then(pData => {
            let perms = pData.permissions || {};
            if (typeof perms === 'string') {
              try { perms = JSON.parse(perms); } catch (e) { perms = {}; }
            }
            setPermissions(perms);
          })
          .catch(err => console.error("Error loading permissions immediately:", err));
      }

      setModulePermissionsLoaded(false);
      await refreshModulePermissions();

      setIsLoading(false);
      return true;
    } catch (error) {
      console.error("Login error:", error);
      setIsLoading(false);
      return false;
    }
  };

  const register = async (userData: RegisterData): Promise<boolean> => {
    setIsLoading(true);
    try {
      const response = await fetch(
        `${import.meta.env.VITE_API_URL}/api/SignUp/register`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(userData),
        }
      );

      if (!response.ok) {
        throw new Error("Registration failed");
      }

      // Clear any old auth state so registration does not retain previous user data
      localStorage.clear();
      setUser(null);
      setHasCompany(false);
      setCompanyId(null);
      return true;
    } catch (error) {
      console.error("Registration error:", error);
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = () => {
    try {
      setUser(null);
      setHasCompany(false);
      setCompanyId(null);
      setPermissions({});
      setModulePermissions({});
      setModulePermissionsLoaded(false);
      localStorage.clear();
      sessionStorage.clear();
      window.location.href = "/";
    } catch (error) {
      console.error("Error during logout:", error);
      setUser(null);
      setHasCompany(false);
      setCompanyId(null);
      setPermissions({});
      setModulePermissions({});
      setModulePermissionsLoaded(false);
      window.location.href = "/";
    }
  };


  const updateSubscription = (
    plan: "basic" | "professional" | "enterprise"
  ) => {
    if (user) {
      try {
        const updatedUser = {
          ...user,
          hasSubscription: true,
          subscriptionPlan: plan,
        };
        setUser(updatedUser);
        localStorage.setItem("user", JSON.stringify(updatedUser));
      } catch (error) {
        console.error("Error updating subscription:", error);
        // Update state even if localStorage fails
        const updatedUser = {
          ...user,
          hasSubscription: true,
          subscriptionPlan: plan,
        };
        setUser(updatedUser);
      }
    }
  };

  const updateCompany = (newCompanyId: string, companyInfo?: any) => {
    try {
      console.log("updateCompany called with:", { newCompanyId, companyInfo });
      setCompanyId(newCompanyId ? String(newCompanyId) : null);
      setHasCompany(true);
      if (newCompanyId) {
        localStorage.setItem("company_id", String(newCompanyId));
        localStorage.setItem("active_company_id", String(newCompanyId));
      } else {
        localStorage.removeItem("company_id");
        localStorage.removeItem("active_company_id");
      }
      localStorage.setItem("company", "true");
      if (companyInfo)
        localStorage.setItem("companyInfo", JSON.stringify(companyInfo));

      // also update user object if present
      if (user) {
        const updatedUser = { ...user } as any;
        // try to set hasCompany / companyId fields on user if backend expects
        (updatedUser as any).hasCompany = true;
        (updatedUser as any).companyId = newCompanyId;
        setUser(updatedUser as User);
        localStorage.setItem("user", JSON.stringify(updatedUser));
      }
      console.log(
        "updateCompany complete. localStorage company_id:",
        localStorage.getItem("company_id")
      );

      // Reload company-scoped voucher/import permissions for the newly selected company
      setModulePermissionsLoaded(false);
      void refreshModulePermissions();
    } catch (error) {
      console.warn("Could not update company info in auth context", error);
    }
  };

  const checkPermission = (moduleId: string) => {
    const userType = localStorage.getItem("userType") || user?.userType || "";

    if (userType === "company_user") {
      const restrictedModules = ["gst", "tds", "audit", "income-tax"];
      if (restrictedModules.includes(moduleId)) {
        return false;
      }
    }

    // Admin-controlled voucher entry & report import modules (from backend)
    if (
      modulePermissionsLoaded &&
      Object.prototype.hasOwnProperty.call(modulePermissions, moduleId) &&
      modulePermissions[moduleId] === false
    ) {
      return false;
    }

    // CA employee: still limited to assigned module toggles
    if (userType === "ca_employee") {
      return !!permissions[moduleId];
    }

    return true;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        login,
        logout,
        register,
        updateSubscription,
        hasCompany,
        companyId,
        updateCompany,
        isAuthenticated: !!user,
        permissions,
        modulePermissions,
        modulePermissionsLoaded,
        refreshModulePermissions,
        checkPermission,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

// Fast Refresh warning is expected for Context files that export both provider and hook
// This is the standard React Context pattern and doesn't affect functionality
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
