/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { useOutletContext } from 'react-router-dom';
import { AdminContextType } from '../../screens/admin/AdminLayout';
import { AdminRole, PermissionKey } from '../../types/adminTypes';
import { AdminAccessDenied } from '../../screens/admin/AdminAccessDenied';

interface AdminRouteGuardProps {
  requiredPermission?: PermissionKey;
  disallowedRoles?: AdminRole[];
  children: React.ReactNode;
  moduleName?: string;
  requiredScope?: string;
}

export const AdminRouteGuard: React.FC<AdminRouteGuardProps> = ({
  requiredPermission,
  disallowedRoles,
  children,
  moduleName,
  requiredScope
}) => {
  const { activeRole, hasPermission } = useOutletContext<AdminContextType>();

  const isDisallowedRole = Boolean(disallowedRoles && disallowedRoles.includes(activeRole));
  const lacksRequiredPermission = Boolean(requiredPermission && !hasPermission(requiredPermission));

  if (isDisallowedRole || lacksRequiredPermission) {
    return (
      <AdminAccessDenied 
        activeRole={activeRole} 
        moduleName={moduleName} 
        requiredScope={requiredScope} 
      />
    );
  }

  return <>{children}</>;
};
