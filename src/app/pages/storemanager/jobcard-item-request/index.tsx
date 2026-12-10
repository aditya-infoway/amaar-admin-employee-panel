import {
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  RowSelectionState,
  SortingState,
  useReactTable,
} from "@tanstack/react-table";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router";

import { Page } from "@/components/shared/Page";
import { fuzzyFilter } from "@/utils/react-table/fuzzyFilter";
import { Get, toasterrormsg } from "@/ApiHelper";
import { exportToExcel, exportToPdf } from "./shared/export";
import { MasterTable } from "./shared/MasterTable";
import { MasterToolbar } from "./shared/MasterToolbar";
import { columns, exportColumns } from "./columns";
import { mapApiJobCardRequest, JobCardRequestItem } from "./data";

const BASE_PATH = "/jobcard-item-request";

export default function JobCardItemRequestPage() {
  const navigate = useNavigate();
  const [data, setData] = useState<JobCardRequestItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [globalFilter, setGlobalFilter] = useState("");
  const [sorting, setSorting] = useState<SortingState>([]);
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});
  const [showFilters, setShowFilters] = useState(false);

  const fetchAll = async () => {
    setLoading(true);
    try {
      const response = await Get(
        "storemanager/jobcarditemrequest/list",
        {},
        false,
      );

      if (response.data?.success) {
        setData((response.data.data || []).map(mapApiJobCardRequest));
      } else {
        toasterrormsg(
          response.data?.message ||
            "Failed to fetch job card item requests.",
        );
      }
    } catch (error) {
      console.error("fetchAll error:", error);
      toasterrormsg(
        "Something went wrong while fetching job card item requests.",
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const removeLocally = (ids: Set<string>) => {
    setData((prev) => prev.filter((item) => !ids.has(item.id)));
  };

  const table = useReactTable({
    data,
    columns,
    state: { globalFilter, sorting, rowSelection },
    enableRowSelection: true,
    getRowId: (row) => row.id,
    meta: {
      openEditDrawer: (row: JobCardRequestItem) =>
        navigate(`${BASE_PATH}/edit/${row.id}`),
      viewRow: (row: JobCardRequestItem) => navigate(`${BASE_PATH}/${row.id}`),
      deleteRow: (row: any) => removeLocally(new Set([row.original.id])),
      deleteRows: (rows: any) => {
        const ids = new Set<string>(rows.map((r: any) => r.original.id));
        removeLocally(ids);
        setRowSelection({});
      },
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
    <Page title="Job Card Item Request Register">
      <div className="transition-content w-full pb-5">
        <MasterToolbar
          title="Job Card Item Request Register"
          createLabel="Create Job Card Item Request"
          searchPlaceholder="Search date, job card, issue no..."
          table={table}
          showFilters={false}
          onToggleFilters={() => setShowFilters((v) => !v)}
          onCreate={() => navigate(`${BASE_PATH}/create`)}
          onExportExcel={() =>
            exportToExcel(data, exportColumns, "jobcard-item-request")
          }
          onExportPdf={() =>
            exportToPdf(
              data,
              exportColumns,
              "Job Card Item Request Register",
              "jobcard-item-request",
            )
          }
          filterPanel={null}
        />

        <MasterTable
          table={table}
          columnCount={columns.length}
          emptyMessage={
            loading
              ? "Loading job card item requests..."
              : "No job card item requests found. Click Create Job Card Item Request to add one."
          }
        />
      </div>
    </Page>
  );
}