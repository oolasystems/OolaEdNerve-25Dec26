import { KeyRound } from "lucide-react";
import { useQuery } from "@tanstack/react-query";

import { OolaDataTable, OolaBadge, OolaAlert } from "../../../components";
import { institutionService } from "../../../shared/services/institution-service";
const InstitutionRolesPage = () => {
  const rolesQuery = useQuery({
    queryKey: ["institution", "roles"],
    queryFn: () => institutionService.getRoles(),
  });

  const roles = rolesQuery.data?.roles ?? [];

  const columns = [
    {
      key: "code",
      header: "Code",
      render: (role: (typeof roles)[number]) => (
        <span className="institution-mono">{role.code}</span>
      ),
    },
    {
      key: "role",
      header: "Role",
      render: (role: (typeof roles)[number]) => (
        <div className="institution-role-name">
          <KeyRound size={15} className="institution-role-icon" />
          <strong>{role.name}</strong>
        </div>
      ),
    },
    {
      key: "description",
      header: "Description",
      render: (role: (typeof roles)[number]) => role.description ?? "—",
      className: "institution-roles-description",
    },
    {
      key: "status",
      header: "Status",
      render: (role: (typeof roles)[number]) => (
        <OolaBadge variant={role.status === "active" ? "success" : "neutral"}>
          {role.status}
        </OolaBadge>
      ),
    },
  ];

  if (rolesQuery.isLoading) {
    return (
      <div className="dashboard-state">
        <p>Loading the role catalogue...</p>
      </div>
    );
  }

  if (rolesQuery.isError) {
    return (
      <div className="dashboard-state">
        <OolaAlert variant="error">
          Unable to load the role catalogue. Please try again.
        </OolaAlert>
        <button
          type="button"
          className="workspace-action-button"
          onClick={() => void rolesQuery.refetch()}
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <>
      <div className="institution-admin-panel institution-roles-note-panel">
        <p className="institution-roles-note">
          Role <strong>definitions</strong> are managed by the Platform
          Administration team. Institution administrators assign roles to
          their own users from{" "}
          <a href="/institution/access/assignments">Role Assignments</a>.
        </p>
      </div>

      <div className="institution-admin-panel">
        <OolaDataTable
          columns={columns}
          data={roles}
          getRowKey={(role) => role.id}
          caption="Institution role catalogue"
          emptyMessage="No roles are available."
        />
      </div>
    </>
  );
};

export default InstitutionRolesPage;
