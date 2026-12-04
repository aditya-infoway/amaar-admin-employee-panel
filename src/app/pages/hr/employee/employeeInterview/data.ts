export interface EmployeeInterview {
  id: string;
  employeeName: string;
  mobileNumber: string;
  email: string;
  address: string;
  status: string;
  createdAt: string;
  country: string;
  state: string;
  city: string;
  resume?: File | string | null;
}

export const emptyEmployeeInterview = (): EmployeeInterview => ({
  id: "",
  employeeName: "",
  mobileNumber: "",
  email: "",
  address: "",
  status: "pending",
  createdAt: new Date().toISOString(),
  country: "",
  state: "",
  city: "",
  resume: null,
});

// ---- Backend response (employeeInterviewId) -> frontend shape ----
export function mapApiInterviewToEmployeeInterview(
  apiInterview: any,
): EmployeeInterview {
  return {
    id: String(apiInterview.employeeInterviewId),
    employeeName: apiInterview.employeeName ?? "",
    mobileNumber: apiInterview.mobileNumber ?? "",
    email: apiInterview.email ?? "",
    address: apiInterview.address ?? "",
    status: apiInterview.status ?? "pending",
    createdAt: apiInterview.created ?? "",
    country: apiInterview.country ?? "",
    state: apiInterview.state ?? "",
    city: apiInterview.city ?? "",
    resume: apiInterview.resume ?? null, // backend se file ka path/URL string aayega
  };
}