export interface JobCardRequestItem {
  id: string;
  date: string;
  requesterName: string;
  jobCardNo: string;
  issueNo: string;
  status: string;
}

export const mapApiJobCardRequest = (item: any): JobCardRequestItem => ({
  id: String(item.itemRequestId ?? item.id ?? ""),
  date: item.date ?? item.created ?? "",
  requesterName: item.requesterName ?? "",
  jobCardNo: item.jobCardNo ?? "",
  issueNo: item.requestNo ?? item.issueNo ?? "",
  status: item.status ?? "Pending",
});