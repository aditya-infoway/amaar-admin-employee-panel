import {
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  RowSelectionState,
  SortingState,
  useReactTable,
} from "@tanstack/react-table";
import { useEffect, useMemo, useState } from "react";

import { Page } from "@/components/shared/Page";
import { Input } from "@/components/ui";
import { Listbox } from "@/components/shared/form/StyledListbox";
import { fuzzyFilter } from "@/utils/react-table/fuzzyFilter";
import {
  Get,
  Post,
  Put,
  Delete,
  toastsuccessmsg,
  toasterrormsg,
} from "@/ApiHelper";
import { exportToExcel, exportToPdf } from "../shared/export";
import { MasterTable } from "../shared/MasterTable";
import { MasterToolbar } from "../shared/MasterToolbar";
import { InterviewDrawer } from "./interviewDrawer";
import { createColumns, exportColumns } from "./columns";
import {
  emptyEmployeeInterview,
  EmployeeInterview,
  mapApiInterviewToEmployeeInterview,
} from "./data";
import { statusOptions, getStatusLabel } from "./options";

const BASE = "hr/employee-interview";

export default function EmployeeInterviewPage() {
  const [data, setData] = useState<EmployeeInterview[]>([]);
  const [loading, setLoading] = useState(true);

  const [globalFilter, setGlobalFilter] = useState("");
  const [sorting, setSorting] = useState<SortingState>([]);
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState<EmployeeInterview | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [filterName, setFilterName] = useState("");
  const [filterStatus, setFilterStatus] = useState("");

  // ---- Fetch list ----
  const fetchList = async () => {
    setLoading(true);
    try {
      const response = await Get(`${BASE}/list`, {}, false);
      if (response.data?.success) {
        setData(
          (response.data.data || []).map(mapApiInterviewToEmployeeInterview),
        );
      } else {
        toasterrormsg(response.data?.message || "Failed to fetch interviews.");
      }
    } catch (error) {
      toasterrormsg("Something went wrong while fetching interviews.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchList();
  }, []);

  const columns = useMemo(() => createColumns(), []);

  const filteredData = useMemo(() => {
    return data.filter((item) => {
      if (
        filterName &&
        !item.employeeName.toLowerCase().includes(filterName.toLowerCase())
      )
        return false;
      if (filterStatus && item.status !== filterStatus) return false;
      return true;
    });
  }, [data, filterName, filterStatus]);

  const exportRows = filteredData.map((row) => ({
    ...row,
    statusLabel: getStatusLabel(row.status),
  }));


  // ---- FormData builder (resume file ke liye multipart) ----
  const buildFormData = (item: EmployeeInterview, isEditing: boolean) => {
    const fd = new FormData();

    fd.append("employeeName", item.employeeName);
    fd.append("mobileNumber", item.mobileNumber);
    fd.append("email", item.email);
    fd.append("address", item.address);
    fd.append("country", item.country);
    fd.append("state", item.state);
    fd.append("city", item.city);
    fd.append("status", item.status);

    if (isEditing) {
      fd.append("employeeInterviewId", String(Number(item.id)));
    } else {
      // createdBy / createdType login type ke hisaab se
      const employeeId = localStorage.getItem("employeeId");
      const roleName = localStorage.getItem("roleName");
      const companyId = localStorage.getItem("companyId");

      if (employeeId) {
        fd.append("createdBy", String(Number(employeeId)));
        fd.append("createdType", roleName || "Employee");
      } else {
        fd.append("createdBy", String(Number(companyId)));
        fd.append("createdType", "Super Admin");
      }
    }

    // nayi file -> bhejo, edit me Remove dabaya -> flag, string (purani file) -> skip
    if (item.resume instanceof File) {
      fd.append("resume", item.resume);
    } else if (item.resume === null && isEditing) {
      fd.append("removeResume", "1");
    }

    return fd;
  };

  // ---- Save (create or update) ----
  const handleSave = async (item: EmployeeInterview) => {
    const isEditing = Boolean(item.id);
    const formData = buildFormData(item, isEditing);

    try {
      const response = isEditing
        ? await Put(`${BASE}/update`, formData, true)
        : await Post(`${BASE}/create`, formData, true);

      if (response.data?.success) {
        toastsuccessmsg(
          response.data?.message ||
            (isEditing
              ? "Interview updated successfully."
              : "Interview created successfully."),
        );
        fetchList();
      } else {
        toasterrormsg(
          response.data?.message ||
            (isEditing
              ? "Failed to update interview."
              : "Failed to create interview."),
        );
      }
    } catch (error) {
      toasterrormsg("Something went wrong while saving the interview.");
    }
  };





  const handleDeleteOne = async (row: EmployeeInterview) => {
    try {
      const response = await Delete(
        `${BASE}/delete`,
        { employeeInterviewId: Number(row.id) },
        false,
      );
      if (response.data?.success) {
        toastsuccessmsg(
          response.data?.message || "Interview deleted successfully.",
        );
        setData((prev) => prev.filter((item) => item.id !== row.id));
      } else {
        toasterrormsg(response.data?.message || "Failed to delete interview.");
      }
    } catch (error) {
      toasterrormsg("Something went wrong while deleting the interview.");
    }
  };

  const handleDeleteMany = async (rows: { original: EmployeeInterview }[]) => {
    try {
      await Promise.all(
        rows.map((r) =>
          Delete(
            `${BASE}/delete`,
            { employeeInterviewId: Number(r.original.id) },
            false,
          ),
        ),
      );
      const ids = new Set(rows.map((r) => r.original.id));
      setData((prev) => prev.filter((item) => !ids.has(item.id)));
      setRowSelection({});
      toastsuccessmsg("Selected interviews deleted successfully.");
    } catch (error) {
      toasterrormsg("Something went wrong while deleting interviews.");
    }
  };

  const table = useReactTable({
    data: filteredData,
    columns,
    state: { globalFilter, sorting, rowSelection },
    enableRowSelection: true,
    getRowId: (row) => row.id,
    meta: {
      openEditDrawer: (row: EmployeeInterview) => {
        setEditing(row);
        setDrawerOpen(true);
      },
      deleteRow: (row) => handleDeleteOne(row.original),
      deleteRows: (rows) => handleDeleteMany(rows),
    },
    filterFns: { fuzzy: fuzzyFilter },
    globalFilterFn: fuzzyFilter,
    onGlobalFilterChange: setGlobalFilter,
    onSortingChange: setSorting,
    onRowSelectionChange: setRowSelection,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  });

  return (
    <Page title="Employee Interview">
      <div className="transition-content w-full pb-5">
        <MasterToolbar
          title="Employee Interview"
          createLabel="Add Interview"
          searchPlaceholder="Search interviews..."
          table={table}
          showFilters={showFilters}
          onToggleFilters={() => setShowFilters((v) => !v)}
          onCreate={() => {
            setEditing(emptyEmployeeInterview());
            setDrawerOpen(true);
          }}
          onExportExcel={() =>
            exportToExcel(exportRows, exportColumns, "employee-interviews")
          }
          onExportPdf={() =>
            exportToPdf(
              exportRows,
              exportColumns,
              "Employee Interview List",
              "employee-interviews",
            )
          }
          filterPanel={
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Employee Name"
                value={filterName}
                onChange={(e) => setFilterName(e.target.value)}
                placeholder="Filter by employee name"
              />
              <Listbox
                data={[{ id: "", label: "All" }, ...statusOptions]}
                value={
                  [{ id: "", label: "All" }, ...statusOptions].find(
                    (item) => item.id === filterStatus,
                  ) || { id: "", label: "All" }
                }
                onChange={(item) => setFilterStatus(item.id)}
                label="Status"
                placeholder="All statuses"
                displayField="label"
              />
            </div>
          }
        />

        <MasterTable
          table={table}
          columnCount={columns.length}
          emptyMessage={
            loading
              ? "Loading interviews..."
              : "No interviews found. Click Add Interview to add one."
          }
        />
      </div>

      <InterviewDrawer
        isOpen={drawerOpen}
        close={() => setDrawerOpen(false)}
        interview={editing}
        onSave={handleSave}
      />
    </Page>
  );
}