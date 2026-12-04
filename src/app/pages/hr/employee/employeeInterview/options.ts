export const statusOptions = [
  { id: "pending", label: "Pending" },
  { id: "selected", label: "Selected" },
  { id: "rejected", label: "Rejected" },
  { id: "on_hold", label: "On Hold" },
];

export const getStatusLabel = (id: string): string =>
  statusOptions.find((item) => item.id === id)?.label || "—";