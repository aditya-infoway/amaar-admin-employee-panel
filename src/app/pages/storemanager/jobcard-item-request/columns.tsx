import { ColumnDef } from "@tanstack/react-table";

import {
  SelectCell,
  SelectHeader,
} from "@/components/shared/table/SelectCheckbox";
// import { createRowActions } from "./shared/createRowActions";
import { TextCell } from "./shared/tableCells";
import { JobCardRequestItem } from "./data";
import { ExportColumn } from "./shared/export";

// const RowActions = createRowActions<JobCardRequestItem>("jobcard item request");

function formatDateDDMMYYYY(value: string): string {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "—";
  const dd = String(parsed.getDate()).padStart(2, "0");
  const mm = String(parsed.getMonth() + 1).padStart(2, "0");
  return `${dd}-${mm}-${parsed.getFullYear()}`;
}

function formatDateCell(info: any) {
  const value = info.getValue() as string;
  return value ? formatDateDDMMYYYY(value) : "—";
}

export const columns: ColumnDef<JobCardRequestItem>[] = [
  { id: "select", header: SelectHeader, cell: SelectCell, enableSorting: false },
  { id: "date", accessorKey: "date", header: "Date", cell: formatDateCell },
  { id: "requesterName", accessorKey: "requesterName", header: "Requested By", cell: TextCell },
  { id: "jobCardNo", accessorKey: "jobCardNo", header: "Job Card No", cell: TextCell },
  { id: "issueNo", accessorKey: "issueNo", header: "Issue No", cell: TextCell },
  // { id: "actions", header: "Actions", cell: RowActions, enableSorting: false },
];

export const exportColumns: ExportColumn<JobCardRequestItem>[] = [
  {
    key: "date",
    header: "Date",
    format: (v: unknown) => (v ? formatDateDDMMYYYY(v as string) : ""),
  },
  { key: "requesterName", header: "Requested By" },
  { key: "jobCardNo", header: "Job Card No" },
  { key: "issueNo", header: "Issue No" },
];