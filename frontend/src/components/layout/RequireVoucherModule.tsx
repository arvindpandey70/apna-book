import React from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../../home/context/AuthContext";

interface RequireVoucherModuleProps {
  moduleId?: string;
  /** Allow access if the user has any of these module permissions */
  moduleIds?: string[];
  children: React.ReactNode;
}

/**
 * Blocks direct URL access to voucher/import pages when the
 * logged-in role is not allowed by Admin permissions.
 */
const RequireVoucherModule: React.FC<RequireVoucherModuleProps> = ({
  moduleId,
  moduleIds,
  children,
}) => {
  const { isLoading, isAuthenticated, checkPermission, modulePermissionsLoaded } =
    useAuth();

  if (isLoading || (isAuthenticated && !modulePermissionsLoaded)) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center pt-[56px] text-sm text-gray-500">
        Checking module access…
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  const keys = [
    ...(moduleId ? [moduleId] : []),
    ...(Array.isArray(moduleIds) ? moduleIds : []),
  ];
  const allowed = keys.length === 0 || keys.some((key) => checkPermission(key));

  if (!allowed) {
    return <Navigate to="/app/vouchers" replace />;
  }

  return <>{children}</>;
};

export default RequireVoucherModule;
