import { useEffect, useState, useMemo } from "react";
import { ChevronLeftIcon, CheckIcon } from "@heroicons/react/20/solid";
import { TrashIcon } from "@heroicons/react/24/outline";
import { Link, useParams, useNavigate } from "react-router";
import { Page } from "@/components/shared/Page";
import { Button, Input, Radio } from "@/components/ui";
import { Listbox } from "@/components/shared/form/StyledListbox";
import { Get, Post, toasterrormsg, toastsuccessmsg } from "@/ApiHelper";
import { DatePicker } from "@/components/shared/form/Datepicker";
import { Combobox } from "@/components/shared/form/StyledCombobox";

const LIST_PATH = "/jobcard-item-request";

interface ItemRow {
  id: number; // request detail id
  itemId: number;
  itemCode: string;
  itemName: string;
  hsnCode: string;
  unit: string;
  itemLocation: string;
  itemCategory: string;
  orderQty: number;
  issuedQty: number;
  availableQty: number;
}

interface StagedItem extends ItemRow {
  issueQty: number;
}

interface OpenRequest {
  partsIssueId: number;
  issueNo: string;
  requestType: "Issue" | "Return";
  jobCardId: number;
  jobCardNo: string;
}

interface RequestDetail {
  partsIssueId: number;
  jobCardId: number;
  jobCardNo: string;
  items: ItemRow[];
}

const getToday = () => {
  const d = new Date();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${mm}-${dd}`;
};
const formatDateForApi = (date: Date) => {
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${mm}-${dd}`;
};

const rowKey = (r: OpenRequest) => `${r.partsIssueId}_${r.jobCardId}`;

export default function JobCardItemRequestDetailPage() {
  const { itemId } = useParams<{ itemId: string }>();
  const navigate = useNavigate();

  const [openRequests, setOpenRequests] = useState<OpenRequest[]>([]);
  const [detail, setDetail] = useState<RequestDetail | null>(null);
  const [saving, setSaving] = useState(false);

  const [actionType, setActionType] = useState<"issue" | "return">("issue");
  const [selectedIssueNo, setSelectedIssueNo] = useState<string>("");
  const [selectedJobCardKey, setSelectedJobCardKey] = useState<string>("");
  const [selectedItemId, setSelectedItemId] = useState<number | null>(null);
  const [issueQtyInput, setIssueQtyInput] = useState<number | "">("");
  const [issueQtyError, setIssueQtyError] = useState("");
  const [stagedItems, setStagedItems] = useState<StagedItem[]>([]);

  // Store Manager ka auto Issue ID / Date
  const [issueNo, setIssueNo] = useState("");
  const [issueDate, setIssueDate] = useState<string>(getToday());

  const fetchNextIssueNo = async (
    type: "issue" | "return" = actionType,
  ): Promise<string> => {
    const financialYearId = localStorage.getItem("financialYearId");
    const res = await Get(
      "storemanager/partsissue/next-issue-no",
      { financialYearId, requestType: type === "return" ? "Return" : "Issue" },
      false,
    );
    if (res?.data?.success) return res.data.data?.issueNo || "";
    throw new Error(res?.data?.message || "Failed to generate ID.");
  };

  useEffect(() => {
    fetchNextIssueNo(actionType)
      .then(setIssueNo)
      .catch((e) => toasterrormsg(e?.response?.data?.message || e.message));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [actionType]);    
    
  
  /* ---------- open requests load ---------- */
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const res = await Get(
          "storemanager/partsissue/list",
          { pendingOnly: 1 },
          false,
        );
        if (!mounted) return;
        if (res.data?.success) {
          const list: OpenRequest[] = res.data.data || [];
          setOpenRequests(list);

          if (itemId) {
            const found = list.find((r) => String(r.partsIssueId) === itemId);

            if (found) {
              setActionType(
                found.requestType === "Return" ? "return" : "issue",
              );
              setSelectedIssueNo(found.issueNo);
              setSelectedJobCardKey(rowKey(found));
            }
          }
        } else {
          toasterrormsg(res.data?.message || "Failed to load requests.");
        }
      } catch (err: any) {
        if (mounted)
          toasterrormsg(
            err?.response?.data?.message || "Something went wrong.",
          );
      }
    })();
    return () => {
      mounted = false;
    };
  }, [itemId]);

  const typeRequests = useMemo(
    () =>
      openRequests.filter((r) =>
        actionType === "return"
          ? r.requestType === "Return"
          : r.requestType !== "Return",
      ),
    [openRequests, actionType],
  );

  // Dropdown 1: Issue No (unique)
  const issueNoOptions = useMemo(() => {
    const seen = new Set<string>();

    return typeRequests
      .filter((r) => {
        if (seen.has(r.issueNo)) return false;
        seen.add(r.issueNo);
        return true;
      })
      .map((r) => ({
        id: r.issueNo,
        label: r.issueNo,
      }));
  }, [typeRequests]);

  // Dropdown 2: us Issue No ke Job Cards
  const jobCardOptions = useMemo(
    () =>
      typeRequests
        .filter((r) => r.issueNo === selectedIssueNo)
        .map((r) => ({
          id: rowKey(r),
          label: r.jobCardNo,
        })),
    [typeRequests, selectedIssueNo],
  );
  const selectedRequest = useMemo(
    () => typeRequests.find((r) => rowKey(r) === selectedJobCardKey) || null,
    [typeRequests, selectedJobCardKey],
  );
  /* ---------- selected job card ke items ---------- */
  useEffect(() => {
    let mounted = true;

    if (!selectedRequest) return;

    const fetchDetail = async () => {
      try {
        const res = await Get(
          `storemanager/partsissue/${selectedRequest.partsIssueId}`,
          {},
          false,
        );

        if (!mounted) return;

        if (res.data?.success) {
          setDetail(res.data.data);
        } else {
          toasterrormsg(res.data?.message || "Failed to load items.");
        }
      } catch (err: any) {
        if (mounted) {
          toasterrormsg(
            err?.response?.data?.message || "Something went wrong.",
          );
        }
      }
    };

    fetchDetail();

    return () => {
      mounted = false;
    };
  }, [selectedRequest]);

  const itemOptions = useMemo(
    () =>
      detail?.items?.map((i) => ({
        id: i.itemId,
        label: `${i.itemCode} - ${i.itemName}`,
      })) || [],
    [detail],
  );

  const selectedItemDetails = useMemo(() => {
    if (!selectedItemId || !detail?.items) return null;
    return detail.items.find((i) => i.itemId === selectedItemId) || null;
  }, [selectedItemId, detail]);

  /* ---------- handlers ---------- */
  const resetSelection = () => {
    setSelectedIssueNo("");
    setSelectedJobCardKey("");
    setSelectedItemId(null);
    setIssueQtyInput("");
    setStagedItems([]);
  };

  const handleActionChange = (type: "issue" | "return") => {
    if (type === actionType) return;
    setActionType(type);
    resetSelection();
  };

  const handleIssueNoChange = (id: string) => {
    setSelectedIssueNo(id);
    setSelectedJobCardKey("");
    setDetail(null);
    setSelectedItemId(null);
    setIssueQtyInput("");
    setIssueQtyError("");
    setStagedItems([]);
  };

  const handleJobCardChange = (id: string) => {
    setSelectedJobCardKey(id);
    setDetail(null);
    setSelectedItemId(null);
    setIssueQtyInput("");
    setIssueQtyError("");
    setStagedItems([]);
  };

  const validateQty = (value: number | "", item: ItemRow | null) => {
    if (value === "" || !item) return "";
    const qty = Number(value);
    const remaining = item.orderQty - item.issuedQty;
    const label = actionType === "return" ? "Return Qty" : "Issue Qty";

    if (qty <= 0) return `${label} must be greater than 0`;
    if (!Number.isInteger(qty)) return `${label} must be a whole number`;
    if (qty > remaining)
      return `${label} cannot exceed remaining order qty (${remaining})`;
    if (actionType === "issue" && qty > item.availableQty)
      return `${label} cannot exceed available stock (${item.availableQty})`;
    return "";
  };

  const handleStageItem = () => {
    if (!selectedItemDetails) return;
    const err = validateQty(issueQtyInput, selectedItemDetails);
    if (!issueQtyInput || Number(issueQtyInput) <= 0) {
      toasterrormsg("Please enter a valid Qty");
      return;
    }
    if (err) {
      toasterrormsg(err);
      return;
    }
    if (stagedItems.some((i) => i.itemId === selectedItemDetails.itemId)) {
      toasterrormsg("Item is already staged");
      return;
    }

    setStagedItems((prev) => [
      ...prev,
      { ...selectedItemDetails, issueQty: Number(issueQtyInput) },
    ]);
    setSelectedItemId(null);
    setIssueQtyInput("");
    setIssueQtyError("");
  };

  const handleRemoveStaged = (id: number) =>
    setStagedItems((prev) => prev.filter((i) => i.itemId !== id));

  const handleSaveAll = async () => {
    if (stagedItems.length === 0) {
      toasterrormsg("No items staged.");
      return;
    }

    setSaving(true);
    try {
      // save ke waqt fresh ID, sab rows ko same jayega
      const freshIssueNo = await fetchNextIssueNo();
      const financialYearId = localStorage.getItem("financialYearId");

      let successCount = 0;
      const failedItems: string[] = [];

      for (const row of stagedItems) {
        try {
          const res = await Post(
            "storemanager/partsissue/issue",
            {
              partsIssueItemId: row.id,
              qty: row.issueQty,
              issueNo: freshIssueNo,
              issueDate,
              financialYearId: financialYearId ? Number(financialYearId) : null,
            },
            false,
          );
          if (res.data?.success) successCount += 1;
          else failedItems.push(row.itemName);
        } catch {
          failedItems.push(row.itemName);
        }
      }

      if (successCount > 0)
        toastsuccessmsg(`${successCount} item(s) saved successfully`);
      if (failedItems.length)
        toasterrormsg(`Failed: ${failedItems.join(", ")}`);

      setStagedItems([]);
      if (successCount > 0) navigate(LIST_PATH);
    } catch (e: any) {
      toasterrormsg(
        e?.response?.data?.message || e?.message || "Something went wrong.",
      );
    } finally {
      setSaving(false);
    }
  };

  // Change your pick function to this:
  const pick = (opts: { id: any; label: string }[], id: any) =>
    opts.find((o) => o.id === id) || null;

  const labelCls =
    "dark:text-dark-300 mb-1 block text-sm font-medium text-gray-700";

  return (
    <Page title="Job Card Item Request">
      <div className="transition-content w-full pb-5">
        <div className="flex items-center justify-between px-5 py-5 lg:px-6 lg:py-6">
          <h2 className="text-primary dark:text-dark-50 text-xl font-bold tracking-wide">
            Job Card Issue / Return Entry
          </h2>
          <Link to={LIST_PATH}>
            <Button color="primary" variant="outlined" className="gap-1">
              <ChevronLeftIcon className="size-5" /> Back
            </Button>
          </Link>
        </div>

        <div className="dark:border-dark-600 dark:bg-dark-800 mx-5 mb-6 rounded-xl border border-gray-200 bg-white p-5 lg:mx-6">
          <div className="mb-4 flex gap-4">
            <label className="flex cursor-pointer items-center gap-2">
              <Radio
                name="actionType"
                checked={actionType === "issue"}
                onChange={() => handleActionChange("issue")}
              />
              <span className="text-sm font-medium">Issue</span>
            </label>
            <label className="flex cursor-pointer items-center gap-2">
              <Radio
                name="actionType"
                checked={actionType === "return"}
                onChange={() => handleActionChange("return")}
              />
              <span className="text-sm font-medium">Return</span>
            </label>
          </div>

          {/* ROW 1: Issue No + Job Card + Issue ID + Issue Date */}
          <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
            <Combobox
              data={issueNoOptions}
              value={pick(issueNoOptions, selectedIssueNo)}
              onChange={(item: any) => handleIssueNoChange(item?.id || "")}
              label="Select Issue No"
              displayField="label"
              placeholder="Select Issue No"
              searchFields={["label"]}
            />

            <Combobox
              data={jobCardOptions}
              value={pick(jobCardOptions, selectedJobCardKey)}
              onChange={(item: any) => handleJobCardChange(item?.id || "")}
              label="Select Job Card"
              displayField="label"
              placeholder="Select Job Card"
              searchFields={["label"]}
              disabled={!selectedIssueNo}
            />
            <div>
              <label className={labelCls}>
                {actionType === "return" ? "Return ID" : "Issue ID"}
              </label>
              <Input
                value={issueNo}
                placeholder="Auto"
                disabled
                className="dark:bg-dark-700 bg-gray-50"
              />
            </div>

            <div>
              <DatePicker
                label={actionType === "return" ? "Return Date" : "Issue Date"}
                value={issueDate}
                onChange={(selectedDates: Date[]) => {
                  const picked = selectedDates?.[0];
                  setIssueDate(picked ? formatDateForApi(picked) : "");
                }}
                placeholder="Select Date"
              />
            </div>
          </div>

          {/* ROW 2 */}
          <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-4">
            <div className="md:col-span-1">
              <Combobox
                data={itemOptions}
                value={pick(itemOptions, selectedItemId)}
                onChange={(item:any) => {
                  setSelectedItemId(item ? Number(item.id) : null);
                  setIssueQtyInput("");
                  setIssueQtyError("");
                }}
                label="Select Item"
                displayField="label"
                placeholder="Select Item"
                searchFields={["label"]}
                disabled={!selectedJobCardKey}
              />
            </div>
            <div className="md:col-span-1">
              <label className="text-xs text-gray-500">Item Code</label>
              <Input value={selectedItemDetails?.itemCode || ""} disabled />
            </div>
            <div className="md:col-span-2">
              <label className="text-xs text-gray-500">Item Name</label>
              <Input value={selectedItemDetails?.itemName || ""} disabled />
            </div>
          </div>

          <hr className="dark:border-dark-600 my-6 border-gray-200" />

          {/* ROW 3 */}
          <div className="flex flex-wrap items-start gap-4 pb-6">
            <div className="min-w-[100px] flex-1">
              <label className="text-xs text-gray-500">HSN Code</label>
              <Input value={selectedItemDetails?.hsnCode || ""} disabled />
            </div>
            <div className="min-w-[80px] flex-1">
              <label className="text-xs text-gray-500">Unit</label>
              <Input value={selectedItemDetails?.unit || ""} disabled />
            </div>
            <div className="min-w-[120px] flex-1">
              <label className="text-xs text-gray-500">Item Location</label>
              <Input value={selectedItemDetails?.itemLocation || ""} disabled />
            </div>
            <div className="min-w-[120px] flex-1">
              <label className="text-xs text-gray-500">Item Category</label>
              <Input value={selectedItemDetails?.itemCategory || ""} disabled />
            </div>
            <div className="min-w-[90px] flex-1">
              <label className="text-xs text-gray-500">Order Qty</label>
              <Input value={selectedItemDetails?.orderQty ?? ""} disabled />
            </div>

            <div className="relative min-w-[90px] flex-1">
              <label className="text-primary-600 text-xs font-semibold">
                {actionType === "return" ? "Return Qty" : "Issue Qty"}
              </label>
              <Input
                type="number"
                min={1}
                value={issueQtyInput}
                onChange={(e) => {
                  const value = e.target.value;
                  if (value === "") {
                    setIssueQtyInput("");
                    setIssueQtyError("");
                    return;
                  }
                  const num = Number(value);
                  if (!Number.isFinite(num) || num < 0) return;
                  setIssueQtyInput(num);
                  setIssueQtyError(validateQty(num, selectedItemDetails));
                }}
                disabled={!selectedItemDetails}
                className={
                  issueQtyError ? "border-error-500" : "border-primary-500"
                }
              />
              {issueQtyError && (
                <p className="absolute top-full left-0 mt-1 w-full text-xs leading-tight text-red-600">
                  {issueQtyError}
                </p>
              )}
            </div>

            <div className="pt-4">
              <Button
                color="primary"
                onClick={handleStageItem}
                disabled={
                  !selectedItemDetails || !issueQtyInput || !!issueQtyError
                }
                className="flex h-10 w-10 items-center justify-center rounded-md p-2.5"
                title="Confirm Item"
              >
                <CheckIcon className="size-5" />
              </Button>
            </div>
          </div>

          {/* STAGED ITEMS */}
          <div className="dark:border-dark-600 mt-8 border-t border-gray-200 pt-6">
            <h3 className="mb-3 text-lg font-semibold text-gray-800 dark:text-gray-200">
              Staged Items
            </h3>

            <div className="overflow-x-auto">
              <table className="dark:divide-dark-600 min-w-full divide-y divide-gray-200">
                <thead className="dark:bg-dark-700 bg-gray-50">
                  <tr>
                    {[
                      "Item Code",
                      "Item Name",
                      "HSN Code",
                      "Unit",
                      "Location",
                      "Qty",
                    ].map((h) => (
                      <th
                        key={h}
                        className="px-4 py-3 text-left text-xs font-semibold uppercase"
                      >
                        {h}
                      </th>
                    ))}
                    <th className="px-4 py-3 text-center text-xs font-semibold uppercase">
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody className="dark:divide-dark-600 dark:bg-dark-800 divide-y divide-gray-200 bg-white">
                  {stagedItems.length === 0 ? (
                    <tr>
                      <td
                        colSpan={7}
                        className="px-4 py-8 text-center text-gray-500"
                      >
                        No items staged yet. Select an item above and confirm.
                      </td>
                    </tr>
                  ) : (
                    stagedItems.map((row) => (
                      <tr key={row.itemId}>
                        <td className="px-4 py-3 text-sm">{row.itemCode}</td>
                        <td className="px-4 py-3 text-sm">{row.itemName}</td>
                        <td className="px-4 py-3 text-sm">
                          {row.hsnCode || "—"}
                        </td>
                        <td className="px-4 py-3 text-sm">{row.unit}</td>
                        <td className="px-4 py-3 text-sm">
                          {row.itemLocation || "—"}
                        </td>
                        <td className="text-primary-600 px-4 py-3 text-sm font-bold">
                          {row.issueQty}
                        </td>
                        <td className="px-4 py-3 text-center">
                          <button
                            type="button"
                            onClick={() => handleRemoveStaged(row.itemId)}
                            className="text-primary-600 hover:text-primary-700 cursor-pointer"
                            title="Remove"
                          >
                            <TrashIcon className="size-5" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {stagedItems.length > 0 && (
              <div className="mt-6 flex justify-end">
                <Button
                  color="primary"
                  onClick={handleSaveAll}
                  disabled={saving}
                  className="px-8"
                >
                  {saving
                    ? "Saving..."
                    : actionType === "return"
                      ? "Save All Returned Items"
                      : "Save All Issued Items"}
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>
    </Page>
  );
}
