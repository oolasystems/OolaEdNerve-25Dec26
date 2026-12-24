import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  RefreshCw,
  Building2,
  Users,
  Network,
  MapPin,
} from "lucide-react";

import { useQuery, keepPreviousData } from "@tanstack/react-query";

import { platformInstitutionsService } from "../../../shared/services/platform-institutions-service";
import type {
  PaginatedResponse,
  Institution,
  InstitutionListParams,
  InstitutionStatus,
} from "../../../shared/types/platform-institutions";

import {
  OolaAlert,
  OolaBadge,
  OolaDataTable,
  OolaDropdown,
  OolaFilter,
  OolaPagination,
  OolaSearch,
} from "../../../components";
import type { OolaDataTableColumn } from "../../../components";

import { useDebouncedValue } from "../../../shared/lib/hooks/useDebouncedValue";
import { formatInstitutionType, joinLocation } from "../../../shared/lib/format";

const PAGE_SIZE = 10;

const InstitutionsPage = () => {
  const navigate = useNavigate();

  const [searchInput, setSearchInput] = useState("");
  const search = useDebouncedValue(searchInput.trim(), 400);

  const [status, setStatus] = useState<InstitutionStatus | "all">("all");
  const [institutionType, setInstitutionType] = useState<string>("all");
  const [currentPage, setCurrentPage] = useState(1);

  const listParams: InstitutionListParams = {
    page: currentPage,
    per_page: PAGE_SIZE,
    sort: "name",
    ...(search ? { search } : {}),
    ...(status !== "all" ? { status } : {}),
    ...(institutionType !== "all" ? { institution_type: institutionType } : {}),
  };

  const { data, isFetching, isLoading, isError, refetch } =
    useQuery<PaginatedResponse<Institution>>({
      queryKey: ["platform", "institutions", listParams],
      queryFn: () => platformInstitutionsService.getInstitutions(listParams),
      placeholderData: keepPreviousData,
    });

  const institutions = data?.data ?? [];

  const total = data?.total ?? 0;

  const loading = isLoading;
  const refreshing = isFetching && !isLoading;

  const handleSearchChange = (value: string) => {
    setSearchInput(value);
    setCurrentPage(1);
  };

  const handleStatusChange = (value: string) => {
    setStatus(value as InstitutionStatus | "all");
    setCurrentPage(1);
  };

  const handleTypeChange = (value: string) => {
    setInstitutionType(value);
    setCurrentPage(1);
  };

  const columns: OolaDataTableColumn<Institution>[] = [
    {
      key: "institution",
      header: "Institution",
      render: (institution) => (
        <div className="institution-name-cell">
          <div className="institution-avatar">
            <Building2 size={20} />
          </div>

          <div>
            <button
              type="button"
              className="institution-name-link"
              onClick={() => navigate(`/platform/institutions/${institution.id}`)}
            >
              {institution.name}
            </button>
            <span>{institution.code}</span>
          </div>
        </div>
      ),
    },
    {
      key: "type",
      header: "Type",
      render: (institution) => (
        <span className="institution-type-label">
          {formatInstitutionType(institution.institution_type)}
        </span>
      ),
    },
    {
      key: "location",
      header: "Location",
      render: (institution) => (
        <div className="institution-location-cell">
          <MapPin size={15} />
          <span>
            {joinLocation([institution.city, institution.state, institution.country]) ||
              "Not specified"}
          </span>
        </div>
      ),
    },
    {
      key: "users",
      header: "Users",
      render: (institution) => (
        <div className="institution-count-cell">
          <Users size={16} />
          <div>
            <strong>{institution.users_count}</strong>
            <span>{institution.active_users_count} active</span>
          </div>
        </div>
      ),
    },
    {
      key: "units",
      header: "Academic Units",
      render: (institution) => (
        <div className="institution-count-cell">
          <Network size={16} />
          <strong>{institution.academic_units_count}</strong>
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (institution) => <OolaBadge variant={institution.status === "active" ? "success" : "neutral"}>
          {institution.status}
        </OolaBadge>,
    },
  ];

  return (
    <div className="institution-directory">
      <div className="institution-directory-toolbar">
        <OolaSearch
          placeholder="Search by institution name or code..."
          value={searchInput}
          onChange={(event) => handleSearchChange(event.target.value)}
          aria-label="Search institutions"
        />

        <OolaFilter label="Institution filters">
          <OolaDropdown
            aria-label="Filter by institution type"
            value={institutionType}
            onChange={(event) => handleTypeChange(event.target.value)}
            options={[
              { value: "all", label: "All Institution Types" },
              { value: "university", label: "University" },
              { value: "college", label: "College" },
              { value: "college_group", label: "College Group" },
              { value: "autonomous_college", label: "Autonomous College" },
              { value: "other", label: "Other" },
            ]}
          />

          <OolaDropdown
            aria-label="Filter by institution status"
            value={status}
            onChange={(event) => handleStatusChange(event.target.value)}
            options={[
              { value: "all", label: "All Statuses" },
              { value: "active", label: "Active" },
              { value: "inactive", label: "Inactive" },
            ]}
          />
        </OolaFilter>

        <button
          type="button"
          className="institution-directory-refresh"
          onClick={() => void refetch()}
          disabled={isFetching}
          title="Refresh institution list"
        >
          <RefreshCw size={17} className={refreshing ? "spinner" : ""} />
          Refresh
        </button>
      </div>

      <div className="institution-directory-summary">
        <div>
          <strong>{total}</strong>
          <span>Institutions registered</span>
        </div>

        <div>
          <strong>
            {institutions.reduce((sum, institution) => sum + institution.users_count, 0)}
          </strong>
          <span>Users on current page</span>
        </div>

        <div>
          <strong>
            {institutions.reduce(
              (sum, institution) => sum + institution.academic_units_count,
              0
            )}
          </strong>
          <span>Organization units on current page</span>
        </div>
      </div>

      {isError && (
        <OolaAlert variant="error" className="institution-directory-error">
          Unable to load institutions. Please check your connection and try
          again.{" "}
          <button type="button" onClick={() => void refetch()}>
            Retry
          </button>
        </OolaAlert>
      )}

      <OolaDataTable
        columns={columns}
        data={institutions}
        getRowKey={(institution) => institution.id}
        loading={loading}
        emptyMessage="No institutions found matching your criteria."
        caption="Institution directory"
      />

      <OolaPagination
        page={currentPage}
        pageSize={PAGE_SIZE}
        total={total}
        onPageChange={setCurrentPage}
      />
    </div>
  );
};

export default InstitutionsPage;
