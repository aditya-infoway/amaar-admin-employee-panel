import { ColumnDef } from "@tanstack/react-table";

import {
  SelectCell,
  SelectHeader,
} from "@/components/shared/table/SelectCheckbox";
import { createRowActions } from "../shared/createRowActions";
import { TextCell } from "../shared/tableCells";
import { EmployeeInterview } from "./data";
import { getStatusLabel } from "./options";

const RowActions = createRowActions<EmployeeInterview>("interview");

export function createColumns(): ColumnDef<EmployeeInterview>[] {
  return [
    { id: "select", header: SelectHeader, cell: SelectCell, enableSorting: false },
    {
      id: "employeeName",
      accessorKey: "employeeName",
      header: "Employee Name",
      cell: TextCell,
    },
    {
      id: "mobileNumber",
      accessorKey: "mobileNumber",
      header: "Mobile No",
      cell: TextCell,
    },
    { id: "email", accessorKey: "email", header: "Email", cell: TextCell },
    { id: "country", accessorKey: "country", header: "Country", cell: TextCell },
    { id: "state", accessorKey: "state", header: "State", cell: TextCell },
    { id: "city", accessorKey: "city", header: "City", cell: TextCell },
    { id: "address", accessorKey: "address", header: "Address", cell: TextCell },
    {
      id: "status",
      accessorFn: (row) => getStatusLabel(row.status),
      header: "Status",
      cell: TextCell,
    },
    { id: "actions", header: "Action", cell: RowActions, enableSorting: false },
  ];
}

export const exportColumns = [
  { key: "employeeName" as const, header: "Employee Name" },
  { key: "mobileNumber" as const, header: "Mobile No" },
  { key: "email" as const, header: "Email" },
  { key: "country" as const, header: "Country" },
  { key: "state" as const, header: "State" },
  { key: "city" as const, header: "City" },
  { key: "address" as const, header: "Address" },
  { key: "statusLabel" as const, header: "Status" },
];