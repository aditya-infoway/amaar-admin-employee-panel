import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { useAuthContext } from "@/app/contexts/auth/context";
import { Get, toasterrormsg } from "@/ApiHelper";
import { setSession } from "@/utils/jwt";
import { DIRECT_DASHBOARD_ROLE_IDS } from "@/constants/directDashboardRoles";

interface FinancialYearRow {
  financialYearId: number;
  companyDetailsId: number;
  companyId: number;
  companyName: string;
}

export default function AuthBridge() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { completeAuth } = useAuthContext();
  const [status, setStatus] = useState("Signing you in...");

  // StrictMode me effect 2 baar chalta hai, isliye guard
  const hasRun = useRef(false);

  useEffect(() => {
    if (hasRun.current) return;
    hasRun.current = true;

    const run = async () => {
      const token = searchParams.get("token");
      const employeeId = searchParams.get("employeeId") || "";
      const employeeName = searchParams.get("employeeName") || "";
      const roleId = searchParams.get("roleId") || "";
      const roleName = searchParams.get("roleName") || "";
      const email = searchParams.get("email") || "";
      const department = searchParams.get("department") || "";

      // process / sub-process (Production employee ke liye)
      const loginType = searchParams.get("loginType") || "ROLE";
      const processId = searchParams.get("processId") || "";
      const processName = searchParams.get("processName") || "";
      const subProcessId = searchParams.get("subProcessId") || "";
      const subProcessName = searchParams.get("subProcessName") || "";
      const latitude = searchParams.get("latitude") || "";
      const longitude = searchParams.get("longitude") || "";

      if (!token || !employeeId) {
        setStatus("Missing token. Redirecting to login...");
        navigate("/login", { replace: true });
        return;
      }

      // ---- Normal employee login() jaise saari keys set karo ----
      // (AuthProvider init refresh pe authToken + companyId + employeeId maangta hai,
      //  employeeId set na ho to refresh pe logout ho jata hai)
      localStorage.setItem("authToken", token);
      localStorage.setItem("pendingToken", token);
      localStorage.setItem("pendingEmail", email);
      setSession(token);

      localStorage.setItem("employeeId", employeeId);
      localStorage.setItem("department", department);
      localStorage.setItem("roleId", roleId);
      localStorage.setItem("roleName", roleName);
      localStorage.setItem("employeeName", employeeName);

      localStorage.setItem("loginType", loginType);
      localStorage.setItem("processId", processId);
      localStorage.setItem("processName", processName);
      localStorage.setItem("subProcessId", subProcessId);
      localStorage.setItem("subProcessName", subProcessName);

      localStorage.setItem("latitude", latitude);
      localStorage.setItem("longitude", longitude);

      // ---- Role check: sirf direct-dashboard roles seedha dashboard jayenge ----
      const isDirectRole = DIRECT_DASHBOARD_ROLE_IDS.includes(Number(roleId));

      if (!isDirectRole) {
        setStatus("Redirecting to company selection...");
        navigate("/select-company", { replace: true });
        return;
      }

      // ---- Direct role: company + FY server se lekar dashboard ----
      try {
        const response = await Get("employee/financial-years", {}, false);
        const rows: FinancialYearRow[] = response.data?.success
          ? response.data.data || []
          : [];

        if (rows.length === 0) {
          toasterrormsg("No company found for this employee.");
          navigate("/login", { replace: true });
          return;
        }

        const row = rows[0];

        localStorage.setItem("financialYearId", String(row.financialYearId));
        localStorage.setItem("companyDetailsId", String(row.companyDetailsId));

        // user alag se dena hai (pehle ye options me galat pass ho raha tha, isliye user null save hota tha)
        completeAuth(String(row.companyId), {
          user: {
            companyId: row.companyId,
            companyName: row.companyName,
            email,
          } as any,
          financialYearId: String(row.financialYearId),
        });

        setStatus("Success! Redirecting...");
        // RoleRoutes path "*" handle karta hai, /dashboards/home mat use karo
        navigate("/", { replace: true });
      } catch {
        toasterrormsg("Session invalid. Please login again.");
        localStorage.removeItem("authToken");
        localStorage.removeItem("pendingToken");
        localStorage.removeItem("employeeId");
        navigate("/login", { replace: true });
      }
    };

    run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="flex min-h-screen items-center justify-center">
      <p className="text-lg text-gray-600">{status}</p>
    </div>
  );
}