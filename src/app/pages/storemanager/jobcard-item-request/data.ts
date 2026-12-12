export interface JobCardRequestItem {
  id: string;
  date: string;
    partsIssueId: string;
  requesterName: string;
  jobCardNo: string;
  issueNo: string;
  status: string;
}

export const mapApiJobCardRequest = (item: any): JobCardRequestItem => ({
  id: String(item.itemRequestId ?? item.id ?? ""),
  date: item.date ?? item.created ?? "",
  partsIssueId: String(item.partsIssueId ?? ""),
  requesterName: item.requestedBy ?? item.requesterName ?? "",
  jobCardNo: item.jobCardNo ?? "",
  issueNo: item.requestNo ?? item.issueNo ?? "",
  status: item.status ?? "Pending",
});