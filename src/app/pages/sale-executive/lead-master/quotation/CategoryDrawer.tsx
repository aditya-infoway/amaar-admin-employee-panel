import { Fragment, useEffect, useMemo, useState } from "react";
import {
  Dialog,
  DialogPanel,
  Transition,
  TransitionChild,
} from "@headlessui/react";
import { XMarkIcon } from "@heroicons/react/24/solid";

import { Button, Input, Radio, Textarea } from "@/components/ui";
import { Listbox } from "@/components/shared/form/StyledListbox";
import { TextEditor } from "@/components/shared/form/TextEditor";
import Delta from "quill-delta";
import type { Quotation } from "../shared/types";
import { Combobox } from "@/components/shared/form/StyledCombobox";
import {
  Get,
  Post,
  Put,
  Delete,
  toasterrormsg,
  toastsuccessmsg,
} from "@/ApiHelper";

interface DropdownOption {
  id: string;
  label: string;
  code?: string;
  price?: number;
}

// Helpers for the Combobox-style array state used by all 17 spec dropdowns
function idOf(selected: DropdownOption[]): number | null {
  const value = selected?.[0];

  if (!value) return null;

  const rawId = value.id;

  if (rawId === undefined || rawId === null || rawId === "") {
    return null;
  }

  const id = Number(rawId);

  if (!Number.isInteger(id) || id <= 0) {
    return null;
  }

  return id;
}

interface QuotationDrawerProps {
  isOpen: boolean;
  close: () => void;
  quotation: Quotation | null;
  onSave: (quotation: Quotation) => void;
}

interface LeadOption {
  id: number;
  leadId: number;
  leadCode: string;
  name: string;
  number: string;
  email?: string;
  address?: string;
  city?: string;
  model?: string;
  remark?: string;
  label: string;
}

interface CreateMasterOption {
  createMasterId: string | number;
  type: string;
  description: string;
  code?: string;
  actualItem?: any[];
  exShowroom?: number;
  effectiveDate?: string;
  status?: string;
}

export function QuotationDrawer({
  isOpen,
  close,
  quotation,
  onSave,
}: QuotationDrawerProps) {
  const isEditing = Boolean(quotation?.id);

  const [qNo, setQNo] = useState("");

  // Kept as array structure to safely support your Combobox architecture
  const [selectedLead, setSelectedLead] = useState<LeadOption[]>([]);

  const [customerName, setCustomerName] = useState("");
  const [mobile, setMobile] = useState("");
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");
  const [model, setModel] = useState("");
  const [remark, setRemark] = useState("");

  // Vehicle type controls whether Main Chassis dropdown is shown
  const [vehicleType, setVehicleType] = useState<
    "tipper" | "trailer" | "sidewall"
  >("trailer");

  const showTrailerFields = vehicleType !== "tipper";
  const showHydraulic = vehicleType !== "sidewall";
  const vehicleLabel =
    vehicleType === "tipper"
      ? "Tipper"
      : vehicleType === "sidewall"
        ? "Side Wall"
        : "Trailer";

  // 17 technical spec dropdowns, in the order shown on the sketch
  const [trailer, setTrailer] = useState<DropdownOption[]>([]);
  const [chassis, setChassis] = useState<DropdownOption[]>([]);
  const [body, setBody] = useState<DropdownOption[]>([]);
  const [hydraulic, setHydraulic] = useState<DropdownOption[]>([]);
  const [axle, setAxle] = useState<DropdownOption[]>([]);
  const [suspension, setSuspension] = useState<DropdownOption[]>([]);
  const [tyre, setTyre] = useState<DropdownOption[]>([]);
  const [rim, setRim] = useState<DropdownOption[]>([]);
  const [kingPin, setKingPin] = useState<DropdownOption[]>([]);
  const [landingLeg, setLandingLeg] = useState<DropdownOption[]>([]);
  const [brakeSystem, setBrakeSystem] = useState<DropdownOption[]>([]);
  const [mudguard, setMudguard] = useState<DropdownOption[]>([]);
  const [color, setColor] = useState<DropdownOption[]>([]);
  const [electricalTapes, setElectricalTapes] = useState<DropdownOption[]>([]);
  const [supdRupd, setSupdRupd] = useState<DropdownOption[]>([]);
  const [box, setBox] = useState<DropdownOption[]>([]);
  const [spareWheelCarrier, setSpareWheelCarrier] = useState<DropdownOption[]>(
    [],
  );

  const [warranty, setWarranty] = useState<Delta | undefined>(undefined);

  const [discountType, setDiscountType] = useState<"amount" | "percentage">(
    "amount",
  );
  const [discountValue, setDiscountValue] = useState("0");
  const [position, setPosition] = useState("");
  const [leadOptions, setLeadOptions] = useState<LeadOption[]>([]);

  const [errors, setErrors] = useState<Record<string, string>>({});

  const [vehicleModelData, setVehicleModelData] = useState<{
    vehicleType: "tipper" | "trailer" | "sidewall";
    options: DropdownOption[];
  }>({ vehicleType: "trailer", options: [] });

  const [createMasterData, setCreateMasterData] = useState<
    CreateMasterOption[]
  >([]);

  const [createPricingData, setCreatePricingData] = useState<
    { code: string; exShowroomPrice: number }[]
  >([]);
  // Refreshed every time the drawer opens so newly added leads show up
  // ===== Employee session se role/id, backend already filters "Sale Executive" ka apna data =====
  useEffect(() => {
    const fetchLeads = async () => {
      if (!isOpen) return;

      try {
        const role = localStorage.getItem("roleName") || "Sale Executive";

        const response = await Get(
          "employee/sales-executive/lead/list",
          { role },
          false,
        );
        0;
        if (response?.data?.success || response?.data?.status === 200) {
          const leads = response.data.data || [];

          setLeadOptions(
            leads.map((lead: any) => ({
              id: Number(lead.leadId),
              leadId: Number(lead.leadId),
              leadCode: lead.leadCode,
              name: lead.name,
              number: lead.number,
              email: lead.email || "",
              address: lead.address || "",
              city: lead.city || "",
              model: lead.model || "",
              remark: lead.remark || "",
              label: `${lead.leadCode} - ${lead.name} - ${lead.number}`,
            })),
          );
        }
      } catch (error) {
        console.error("Enquiry list error:", error);
        toasterrormsg("Unable to load enquiries.");
      }
    };

    fetchLeads();
  }, [isOpen]);

  const [modelOptions, setModelOptions] = useState<DropdownOption[]>([]);
  useEffect(() => {
    if (!isOpen) return;

    const fetchModels = async () => {
      try {
        const response = await Get(
          "employee/sales-executive/finished-goods/list", // 👈 same source as employee EnquiryDrawer
          {},
          false,
        );

        if (response?.data?.success || response?.data?.status === 200) {
          const models = response.data.data || [];

          setModelOptions(
            models.map((item: any) => ({
              id: String(item.itemId), // 👈 match EnquiryDrawer's saved id
              label: item.itemName,
            })),
          );
        }
      } catch (error) {
        console.error("Model list error:", error);
      }
    };

    fetchModels();
  }, [isOpen]);

  // Fetch Vehicle Models dynamically based on selected vehicleType
  useEffect(() => {
    if (!isOpen) return;

    let cancelled = false;

    const fetchVehicleModels = async () => {
      try {
        // Using the employee route you just added
        const response = await Get(
          "employee/sales-executive/quotation/vehicle-models",
          { vehicleType },
          false,
        );
        if (cancelled) return;

        const list = response?.data?.data || [];

        const options: DropdownOption[] = list.map((m: any) => ({
          id: String(m.modelPriceId),
          label: m.label,
          price: Number(m.totalValue) || 0,
        }));

        setVehicleModelData({ vehicleType, options });

        // Pre-select logic for editing
        setTrailer((prev) => {
          const keep = prev[0]
            ? options.find((o) => o.id === prev[0].id)
            : undefined;
          if (keep) return [keep];

          if (isEditing && (quotation as any)?.vehicleType === vehicleType) {
            const saved = options.find(
              (o) => String(o.id) === String((quotation as any).trailer),
            );
            return saved ? [saved] : [];
          }

          return [];
        });
      } catch (error) {
        if (cancelled) return;
        console.error("Vehicle models error:", error);
        toasterrormsg("Failed to load vehicle models.");
      }
    };

    fetchVehicleModels();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, vehicleType, isEditing, quotation?.id]);

  // Pre-fill on edit, or reset on add
  useEffect(() => {
    if (!isOpen) return;

    if (quotation && quotation.id) {
      setQNo(quotation.qNo);
      const lead = leadOptions.find(
        (item) => String(item.leadId) === String(quotation.leadId),
      );

      setSelectedLead(
        lead
          ? [
              {
                id: Number(lead.leadId),
                leadId: Number(lead.leadId),
                leadCode: lead.leadCode,
                name: lead.name,
                number: lead.number,
                label: `${lead.leadCode} - ${lead.name} - ${lead.number}`,
              },
            ]
          : [],
      );
      setCustomerName(quotation.customerName);
      setMobile(quotation.mobile);
      setEmail(quotation.email);
      setAddress(quotation.address);
      setCity(quotation.city);
      setModel(String(quotation.model ?? ""));
      setRemark((quotation as any).remark || "");

      setVehicleType((quotation as any).vehicleType || "trailer");
      setTrailer(
        toSelection(
          getMasterOptions("Trailer Detail"),
          (quotation as any).trailer,
        ),
      );

      setChassis(
        toSelection(
          getMasterOptions("Main Chassis"),
          (quotation as any).chassis,
        ),
      );

      setBody(
        toSelection(getMasterOptions("Body Details"), (quotation as any).body),
      );

      setHydraulic(
        toSelection(getMasterOptions("Hyd Kit"), (quotation as any).hydraulic),
      );

      setAxle(toSelection(getMasterOptions("Axle"), (quotation as any).axle));

      setSuspension(
        toSelection(
          getMasterOptions("Suspension"),
          (quotation as any).suspension,
        ),
      );

      setTyre(toSelection(getMasterOptions("Tyre"), (quotation as any).tyre));

      setRim(toSelection(getMasterOptions("Rim"), (quotation as any).rim));

      setKingPin(
        toSelection(getMasterOptions("King Pin"), (quotation as any).kingPin),
      );

      setLandingLeg(
        toSelection(
          getMasterOptions("Landing Leg"),
          (quotation as any).landingLeg,
        ),
      );

      setBrakeSystem(
        toSelection(
          getMasterOptions("Brake system"),
          (quotation as any).brakeSystem,
        ),
      );

      setMudguard(
        toSelection(getMasterOptions("Mudgaurd"), (quotation as any).mudguard),
      );

      setColor(
        toSelection(getMasterOptions("Paint"), (quotation as any).color),
      );

      setElectricalTapes(
        toSelection(
          getMasterOptions("Electrical & Reflective tapes"),
          (quotation as any).electricalTapes,
        ),
      );

      setSupdRupd(
        toSelection(
          getMasterOptions("SUPD & RUPD"),
          (quotation as any).supdRupd,
        ),
      );

      setBox(toSelection(getMasterOptions("Tool Box"), (quotation as any).box));

      setSpareWheelCarrier(
        toSelection(
          getMasterOptions("Spare Wheel Carrier"),
          (quotation as any).spareWheelCarrier,
        ),
      );
      {
        const savedWarranty = (quotation as any).warranty;
        setWarranty(
          savedWarranty ? new Delta(JSON.parse(savedWarranty).ops) : undefined,
        );
      }

      setDiscountType(quotation.discountType);
      setDiscountValue(quotation.discountValue);
      setPosition(quotation.position);
    } else {
      setQNo("");
      setSelectedLead([]);
      setCustomerName("");
      setMobile("");
      setEmail("");
      setAddress("");
      setCity("");
      setModel("");
      setRemark("");

      setVehicleType("trailer");
      setTrailer([]);
      setChassis([]);
      setBody([]);
      setHydraulic([]);
      setAxle([]);
      setSuspension([]);
      setTyre([]);
      setRim([]);
      setKingPin([]);
      setLandingLeg([]);
      setBrakeSystem([]);
      setMudguard([]);
      setColor([]);
      setElectricalTapes([]);
      setSupdRupd([]);
      setBox([]);
      setSpareWheelCarrier([]);

      setWarranty(undefined);

      setDiscountType("amount");
      setDiscountValue("0");
      setPosition("");
    }
    setErrors({});
  }, [quotation, isOpen]);

  const handleVehicleModelChange = (value: any) => {
    const selected = Array.isArray(value) ? value[0] : value;

    if (!selected) {
      setTrailer([]);
      setErrors((prev) => {
        const next = { ...prev };
        delete next.trailer;
        return next;
      });
      return;
    }

    const selectedId = typeof selected === "object" ? selected.id : selected;
    const matched = vehicleModelData.options.find(
      (o) => String(o.id) === String(selectedId),
    );

    setTrailer(matched ? [matched] : []);

    if (matched) {
      const price = Number(matched.price);
      setErrors((prev) => {
        const next = { ...prev };
        if (!Number.isFinite(price) || price <= 0) {
          next.trailer =
            "Price not set. Please set the price in Model Price first.";
        } else {
          delete next.trailer;
        }
        return next;
      });
    }
  };

  // Handle auto-fill reliably by parsing both arrays or direct single objects
  useEffect(() => {
    if (leadOptions.length === 0) return; // don't clear fields while leads are still loading

    const lead = Array.isArray(selectedLead)
      ? selectedLead[0]
      : (selectedLead as LeadOption | null);
    if (!lead) {
      setCustomerName("");
      setMobile("");
      setEmail("");
      setAddress("");
      setCity("");
      setModel("");
      setRemark("");
      return;
    }

    const fullLead = leadOptions.find(
      (item) => Number(item.leadId) === Number(lead.leadId),
    );

    if (!fullLead) return;

    setCustomerName(fullLead.name || "");
    setMobile(fullLead.number || "");
    setEmail(fullLead.email || "");
    setAddress(fullLead.address || "");
    setCity(fullLead.city || "");
    setModel(String(fullLead.model ?? ""));
    setRemark(fullLead.remark || "");
  }, [selectedLead, leadOptions]);

  // When switching to Tipper, clear the fields hidden for Tipper
  useEffect(() => {
    if (vehicleType === "tipper") {
      setAxle([]);
      setSuspension([]);
      setTyre([]);
      setRim([]);
      setLandingLeg([]);
      setBrakeSystem([]);
      setElectricalTapes([]);
      setSpareWheelCarrier([]);
    }
    if (vehicleType === "sidewall") {
      setHydraulic([]);
      setErrors((prev) => {
        const next = { ...prev };
        delete next.hydraulic;
        return next;
      });
    }
  }, [vehicleType]);

  const basePrice = useMemo(() => {
    const getPrice = (selected: DropdownOption[]) => {
      return Number(selected[0]?.price || 0);
    };

    return (
      getPrice(trailer) +
      getPrice(chassis) +
      getPrice(body) +
      getPrice(hydraulic) +
      getPrice(axle) +
      getPrice(suspension) +
      getPrice(tyre) +
      getPrice(rim) +
      getPrice(kingPin) +
      getPrice(landingLeg) +
      getPrice(brakeSystem) +
      getPrice(mudguard) +
      getPrice(color) +
      getPrice(electricalTapes) +
      getPrice(supdRupd) +
      getPrice(box) +
      getPrice(spareWheelCarrier)
    );
  }, [
    vehicleType,
    trailer,
    chassis,
    body,
    hydraulic,
    axle,
    suspension,
    tyre,
    rim,
    kingPin,
    landingLeg,
    brakeSystem,
    mudguard,
    color,
    electricalTapes,
    supdRupd,
    box,
    spareWheelCarrier,
  ]);

  const discountAmount = useMemo(() => {
    const value = Number(discountValue) || 0;

    if (discountType === "percentage") {
      return Math.min((basePrice * value) / 100, basePrice);
    }

    return Math.min(value, basePrice);
  }, [basePrice, discountType, discountValue]);

  const afterDiscount = Math.max(0, basePrice - discountAmount);

  const gstAmount = afterDiscount * 0.18;

  const finalPrice = afterDiscount + gstAmount;

  const handleClose = () => {
    close();
  };

  useEffect(() => {
    const fetchNextQuotationNo = async () => {
      if (!isOpen || isEditing) return;

      try {
        const financialYearId = localStorage.getItem("financialYearId");

        if (!financialYearId) {
          console.error("Financial Year ID not found");
          return;
        }

        const response = await Get(
          "employee/sales-executive/quotation/next-number",
          { financialYearId },
          false,
        );

        console.log("NEXT QUOTATION API RESPONSE:", response?.data);

        const generatedQNo = response?.data?.data?.qNo;

        if (generatedQNo) {
          setQNo(String(generatedQNo));
        } else {
          console.error("Quotation number missing:", response?.data);
          toasterrormsg("Quotation number was not generated.");
        }
      } catch (error) {
        console.error("Quotation number generation error:", error);
        toasterrormsg("Unable to generate quotation number.");
      }
    };

    fetchNextQuotationNo();
  }, [isOpen, isEditing]);

  // Find the validate function and update the conditions:

  const validate = () => {
    const nextErrors: Record<string, string> = {};
    const lead = selectedLead?.[0];

    if (!lead || !lead.id) nextErrors.lead = "Select a Lead";
    if (!qNo) nextErrors.qNo = "Quotation No is required";
    if (trailer.length === 0) nextErrors.trailer = `Select ${vehicleLabel}`;
    if (chassis.length === 0) nextErrors.chassis = "Select Main Chassis";
    if (body.length === 0) nextErrors.body = "Select Body";

    // Updated Hydraulic check
    if (showHydraulic && hydraulic.length === 0)
      nextErrors.hydraulic = "Select Hydraulic";

    // Updated Trailer-only checks
    if (showTrailerFields && axle.length === 0) nextErrors.axle = "Select Axle";
    if (showTrailerFields && suspension.length === 0)
      nextErrors.suspension = "Select Suspension";
    if (showTrailerFields && tyre.length === 0) nextErrors.tyre = "Select Tyre";
    if (showTrailerFields && rim.length === 0) nextErrors.rim = "Select Rim";

    if (kingPin.length === 0) nextErrors.kingPin = "Select King Pin";

    if (showTrailerFields && landingLeg.length === 0)
      nextErrors.landingLeg = "Select Landing Leg";
    if (showTrailerFields && brakeSystem.length === 0)
      nextErrors.brakeSystem = "Select Brake System";
    if (mudguard.length === 0) nextErrors.mudguard = "Select Mudguard";

    if (showTrailerFields && electricalTapes.length === 0)
      nextErrors.electricalTapes = "Select Electrical & Reflective Tapes";

    if (supdRupd.length === 0) nextErrors.supdRupd = "Select SUPD & RUPD";
    if (box.length === 0) nextErrors.box = "Select Tool Box";

    if (showTrailerFields && spareWheelCarrier.length === 0)
      nextErrors.spareWheelCarrier = "Select Spare Wheel Carrier";

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };
  const toSelection = (
    options: DropdownOption[],
    value: string | number | null | undefined,
  ): DropdownOption[] => {
    if (value === null || value === undefined || value === "") {
      return [];
    }

    const found = options.find((option) => String(option.id) === String(value));

    return found ? [found] : [];
  };

  const PRICE_ERROR =
    "Price not set. Please set the price in Create Pricing first.";

  const validatePrices = () => {
    const nextErrors: Record<string, string> = {};

    const fields: {
      field: string;
      selected: DropdownOption[];
      optionalForTipper?: boolean;
    }[] = [
      { field: "trailer", selected: trailer },
      { field: "chassis", selected: chassis },
      { field: "body", selected: body },
      { field: "hydraulic", selected: hydraulic },

      {
        field: "axle",
        selected: axle,
        optionalForTipper: true,
      },
      {
        field: "suspension",
        selected: suspension,
        optionalForTipper: true,
      },
      {
        field: "tyre",
        selected: tyre,
        optionalForTipper: true,
      },
      {
        field: "rim",
        selected: rim,
        optionalForTipper: true,
      },

      { field: "kingPin", selected: kingPin },

      {
        field: "landingLeg",
        selected: landingLeg,
        optionalForTipper: true,
      },

      {
        field: "brakeSystem",
        selected: brakeSystem,
        optionalForTipper: true,
      },

      { field: "mudguard", selected: mudguard },
      { field: "color", selected: color },

      {
        field: "electricalTapes",
        selected: electricalTapes,
        optionalForTipper: true,
      },

      { field: "supdRupd", selected: supdRupd },
      { field: "box", selected: box },

      {
        field: "spareWheelCarrier",
        selected: spareWheelCarrier,
        optionalForTipper: true,
      },
    ];

    // Find validatePrices and update this specific block:
    fields.forEach(({ field, selected, optionalForTipper }) => {
      // Use showTrailerFields instead of vehicleType === "tipper"
      if (!showTrailerFields && optionalForTipper) {
        return;
      }
      // Use showHydraulic for the hydraulic check
      if (!showHydraulic && field === "hydraulic") {
        return;
      }

      const option = selected?.[0];
      if (!option) return;

      const price = Number(option.price);
      if (!Number.isFinite(price) || price <= 0) {
        nextErrors[field] = PRICE_ERROR;
      }
    });

    setErrors((previous) => ({
      ...previous,
      ...nextErrors,
    }));

    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;

    if (!validatePrices()) {
      return;
    }

    const lead = selectedLead?.[0];

    if (!lead || !lead.id) {
      toasterrormsg("Please select a Lead.");
      return;
    }

    const financialYearId = localStorage.getItem("financialYearId");

    if (!financialYearId) {
      toasterrormsg("Financial Year not found. Please select a company year.");
      return;
    }

    // ===== employeeId/role localStorage se — employee panel ka apna context =====
    const employeeId = localStorage.getItem("employeeId") || "";
    const roleName = localStorage.getItem("roleName") || "Sale Executive";

    const payload = {
      financialYearId: Number(financialYearId),

      leadId: Number(lead.id),
      customerName,
      mobile,
      email: email || "",
      address: address || "",
      city: city || "",
      model,
      remark: remark || "",

      vehicleType,

      trailer: idOf(trailer),

      chassis: idOf(chassis),

      body: idOf(body),
      hydraulic: idOf(hydraulic),
      axle: idOf(axle),
      suspension: idOf(suspension),
      tyre: idOf(tyre),
      rim: idOf(rim),
      kingPin: idOf(kingPin),
      landingLeg: idOf(landingLeg),
      brakeSystem: idOf(brakeSystem),
      mudguard: idOf(mudguard),
      color: idOf(color),
      electricalTapes: idOf(electricalTapes),
      supdRupd: idOf(supdRupd),
      box: idOf(box),
      spareWheelCarrier: idOf(spareWheelCarrier),

      warranty: warranty ? JSON.stringify(warranty) : "",

      discountType,
      discountValue: Number(discountValue) || 0,

      position: position || null,

      createdBy: quotation?.createdBy || employeeId || "Sale Executive",
      createdType: roleName,
    };

    try {
      let response;

      if (isEditing && quotation?.id) {
        response = await Put(
          `employee/sales-executive/quotation/${quotation.id}`,
          payload,
          false,
        );
      } else {
        response = await Post(
          "employee/sales-executive/quotation/create",
          payload,
          false,
        );
      }

      const responseData = response?.data;

      if (responseData?.success || responseData?.status === 200) {
        toastsuccessmsg(
          responseData?.message ||
            (isEditing
              ? "Quotation updated successfully"
              : "Quotation saved successfully"),
        );

        const backendQuotation = responseData?.data;

        onSave({
          ...(quotation || {}),
          id: String(
            backendQuotation?.quotationId ||
              quotation?.id ||
              crypto.randomUUID(),
          ),
          qNo: backendQuotation?.qNo || "",
          leadId: String(lead.leadId),
          customerName,
          mobile,
          email,
          address,
          city,
          model,
          remark,
          vehicleType,

          trailer: idOf(trailer),
          chassis: idOf(chassis),
          body: idOf(body),
          hydraulic: idOf(hydraulic),
          axle: idOf(axle),
          suspension: idOf(suspension),
          tyre: idOf(tyre),
          rim: idOf(rim),
          kingPin: idOf(kingPin),
          landingLeg: idOf(landingLeg),
          brakeSystem: idOf(brakeSystem),
          mudguard: idOf(mudguard),
          color: idOf(color),
          electricalTapes: idOf(electricalTapes),
          supdRupd: idOf(supdRupd),
          box: idOf(box),
          spareWheelCarrier: idOf(spareWheelCarrier),

          warranty: warranty ? JSON.stringify(warranty) : "",

          discountType,
          discountValue: String(discountValue || 0),

          basicCost: String(backendQuotation?.basicCost ?? basePrice),
          gstAmount: String(backendQuotation?.gstAmount ?? gstAmount),
          finalPrice: String(backendQuotation?.finalPrice ?? finalPrice),

          position,
        } as Quotation);

        handleClose();
      } else {
        toasterrormsg(responseData?.message || "Failed to save quotation.");
      }
    } catch (error: any) {
      console.error("Quotation save error:", error);

      toasterrormsg(
        error?.response?.data?.message ||
          error?.message ||
          "Something went wrong while saving quotation.",
      );
    }
  };

  // Safe normalized value for standard Combobox bindings
  const normalizedComboboxValue = useMemo(() => {
    return selectedLead[0] ?? null;
  }, [selectedLead]);

  useEffect(() => {
    const fetchCreateMaster = async () => {
      try {
        const response = await Get(
          "employee/sales-executive/createmaster/list",
          {},
          false,
        );

        if (response?.data?.status === 200 || response?.data?.success) {
          setCreateMasterData(response?.data?.data || []);
        }
      } catch (error) {
        console.error("Create Master list error:", error);
      }
    };

    fetchCreateMaster();
  }, []);

  useEffect(() => {
    const fetchCreatePricing = async () => {
      try {
        const response = await Get(
          "employee/sales-executive/createpricing/list",
          {},
          false,
        );

        if (response?.data?.status === 200 || response?.data?.success) {
          setCreatePricingData(response?.data?.data || []);
        }
      } catch (error) {
        console.error("Create Pricing list error:", error);
      }
    };

    fetchCreatePricing();
  }, []);

  const getMasterOptions = (type: string): DropdownOption[] => {
    const priceByCode = new Map<string, number>();

    createPricingData.forEach((p: any) => {
      if (p.code) {
        const price = Number(p.exShowroomPrice);

        priceByCode.set(
          String(p.code).trim().toLowerCase(),
          Number.isFinite(price) ? price : 0,
        );
      }
    });

    return createMasterData
      .filter(
        (item) => item.type?.trim().toLowerCase() === type.trim().toLowerCase(),
      )
      .map((item: CreateMasterOption) => {
        const code = String(item.code || "").trim();
        const codeKey = code.toLowerCase();

        return {
          id: String(item.createMasterId),
          label: item.description,
          code,
          price: codeKey ? (priceByCode.get(codeKey) ?? 0) : 0,
        };
      });
  };

  const handleMasterChange = (
    value: any,
    type: string,
    setter: React.Dispatch<React.SetStateAction<DropdownOption[]>>,
    fieldName: string,
  ) => {
    const options = getMasterOptions(type);

    const selected = Array.isArray(value) ? value[0] : value;

    if (!selected) {
      setter([]);

      // Clear error when dropdown is cleared
      setErrors((prev) => {
        const next = { ...prev };
        delete next[fieldName];
        return next;
      });

      return;
    }

    const selectedId = typeof selected === "object" ? selected.id : selected;

    const matchedOption = options.find(
      (option) => String(option.id) === String(selectedId),
    );

    setter(matchedOption ? [matchedOption] : []);

    // Check price immediately after selection
    if (matchedOption) {
      const price = Number(matchedOption.price);

      if (!Number.isFinite(price) || price <= 0) {
        setErrors((prev) => ({
          ...prev,
          [fieldName]: PRICE_ERROR,
        }));
      } else {
        // Remove old price error if valid price is selected
        setErrors((prev) => {
          const next = { ...prev };
          delete next[fieldName];
          return next;
        });
      }
    }
  };

  const handleVehicleTypeChange = (type: "tipper" | "trailer" | "sidewall") => {
    if (type === vehicleType) return;
    setVehicleType(type);
    setTrailer([]); // Clear the selected vehicle model
    setErrors((prev) => {
      const next = { ...prev };
      delete next.trailer;
      return next;
    });
  };

  return (
    <Transition appear show={isOpen} as={Fragment}>
      <Dialog as="div" className="relative z-100" onClose={handleClose}>
        <TransitionChild
          as="div"
          enter="ease-out duration-300"
          enterFrom="opacity-0"
          enterTo="opacity-100"
          leave="ease-in duration-200"
          leaveFrom="opacity-100"
          leaveTo="opacity-0"
          className="fixed inset-0 bg-gray-900/50 backdrop-blur-sm transition-opacity dark:bg-black/40"
        />

        <TransitionChild
          as={DialogPanel}
          enter="ease-out transform-gpu transition-transform duration-200"
          enterFrom="translate-x-full"
          enterTo="translate-x-0"
          leave="ease-in transform-gpu transition-transform duration-200"
          leaveFrom="translate-x-0"
          leaveTo="translate-x-full"
          className="dark:bg-dark-700 fixed top-0 right-0 flex h-full w-full max-w-4xl transform-gpu flex-col bg-white transition-transform duration-200"
        >
          {/* Header */}
          <div className="dark:border-dark-500 bg-primary-600 flex items-center justify-between border-b border-gray-200 px-4 py-4 sm:px-5">
            <h3 className="text-lg font-semibold text-white">
              {isEditing ? "Edit Quotation" : "Add Quotation"}
            </h3>
            <Button
              onClick={handleClose}
              variant="flat"
              isIcon
              className="size-6 rounded-full text-white"
            >
              <XMarkIcon className="size-4.5" />
            </Button>
          </div>

          <div className="flex grow flex-col overflow-hidden">
            <div className="hide-scrollbar grow space-y-5 overflow-y-auto px-4 py-4 sm:px-6">
              {/* Row 1: Lead Selector */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <Combobox
                    data={leadOptions}
                    displayField="label"
                    value={normalizedComboboxValue}
                    onChange={(val: any) => {
                      if (val && !Array.isArray(val)) {
                        setSelectedLead([val]);
                      } else {
                        setSelectedLead(val || []);
                      }
                    }}
                    placeholder="Select Lead No"
                    label="Select Lead No"
                    searchFields={["leadId", "name", "number"]}
                  />
                  {errors.lead && (
                    <p className="text-error mt-1 text-xs">{errors.lead}</p>
                  )}
                </div>
              </div>

              <div className="dark:border-dark-500 rounded-lg border border-gray-200 dark:border-gray-600">
                <div className="grid grid-cols-1 sm:grid-cols-2">
                  <div className="flex items-center gap-3 border-b border-gray-100 px-4 py-2.5 dark:border-gray-700">
                    <span className="min-w-28 text-xs font-medium tracking-wide text-gray-400 uppercase dark:text-gray-500">
                      Quotation No
                    </span>
                    <span className="text-sm font-medium text-gray-800 dark:text-gray-200">
                      {qNo || "-"}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 border-b border-gray-100 px-4 py-2.5 sm:border-l dark:border-gray-700">
                    <span className="min-w-28 text-xs font-medium tracking-wide text-gray-400 uppercase dark:text-gray-500">
                      City
                    </span>
                    <span className="text-sm font-medium text-gray-800 dark:text-gray-200">
                      {city || "-"}
                    </span>
                  </div>

                  <div className="flex items-center gap-3 border-b border-gray-100 px-4 py-2.5 dark:border-gray-700">
                    <span className="min-w-28 text-xs font-medium tracking-wide text-gray-400 uppercase dark:text-gray-500">
                      Customer
                    </span>
                    <span className="text-sm font-medium text-gray-800 dark:text-gray-200">
                      {customerName || "-"}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 border-b border-gray-100 px-4 py-2.5 sm:border-l dark:border-gray-700">
                    <span className="min-w-28 text-xs font-medium tracking-wide text-gray-400 uppercase dark:text-gray-500">
                      Address
                    </span>
                    <span className="text-sm font-medium text-gray-800 dark:text-gray-200">
                      {address || "-"}
                    </span>
                  </div>

                  <div className="flex items-center gap-3 border-b border-gray-100 px-4 py-2.5 dark:border-gray-700">
                    <span className="min-w-28 text-xs font-medium tracking-wide text-gray-400 uppercase dark:text-gray-500">
                      Mobile
                    </span>
                    <span className="text-sm font-medium text-gray-800 dark:text-gray-200">
                      {mobile || "-"}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 border-b border-gray-100 px-4 py-2.5 sm:border-l dark:border-gray-700">
                    <span className="min-w-28 text-xs font-medium tracking-wide text-gray-400 uppercase dark:text-gray-500">
                      Model
                    </span>
                    <span className="text-sm font-medium text-gray-800 dark:text-gray-200">
                      {modelOptions?.find((item) => item.id === model)?.label ||
                        model ||
                        "-"}
                    </span>
                  </div>

                  <div className="flex items-center gap-3 px-4 py-2.5">
                    <span className="min-w-28 text-xs font-medium tracking-wide text-gray-400 uppercase dark:text-gray-500">
                      Email
                    </span>
                    <span className="text-sm font-medium text-gray-800 dark:text-gray-200">
                      {email || "-"}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 px-4 py-2.5 sm:border-l dark:border-gray-700">
                    <span className="min-w-28 text-xs font-medium tracking-wide text-gray-400 uppercase dark:text-gray-500">
                      Remark
                    </span>
                    <span className="text-sm font-medium text-gray-800 dark:text-gray-200">
                      {remark || "-"}
                    </span>
                  </div>
                </div>
              </div>

              {/* Separator */}
              <div className="dark:border-dark-500 border-t border-dashed border-gray-300" />

              {/* Vehicle Type */}
              <div>
                <p className="dark:text-dark-100 mb-1.5 text-sm font-medium text-gray-800">
                  Vehicle Type
                </p>
                <div className="flex items-center gap-4">
                  <Radio
                    label="Tipper"
                    checked={vehicleType === "tipper"}
                    onChange={() => handleVehicleTypeChange("tipper")}
                  />
                  <Radio
                    label="Trailer"
                    checked={vehicleType === "trailer"}
                    onChange={() => handleVehicleTypeChange("trailer")}
                  />
                  <Radio
                    label="Side Wall"
                    checked={vehicleType === "sidewall"}
                    onChange={() => handleVehicleTypeChange("sidewall")}
                  />
                </div>
              </div>

              {/* Row 5: All 17 technical spec dropdowns */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <div>
                  <Combobox
                    data={vehicleModelData.options} // <-- Use fetched options
                    displayField="label"
                    value={trailer[0] || null}
                    onChange={handleVehicleModelChange} // <-- Use the correct handler
                    placeholder={`Select ${vehicleLabel}`}
                    label={`Select ${vehicleLabel}`}
                    searchFields={["label"]}
                  />
                  {errors.trailer && (
                    <p className="text-error mt-1 text-xs">{errors.trailer}</p>
                  )}
                </div>

                <div>
                  <Combobox
                    data={getMasterOptions("Main Chassis")}
                    displayField="label"
                    value={chassis[0] || null}
                    onChange={(value: any) =>
                      handleMasterChange(
                        value,
                        "Main Chassis",
                        setChassis,
                        "chassis",
                      )
                    }
                    placeholder="Select Main Chassis"
                    label="Select Main Chassis"
                    searchFields={["label"]}
                  />
                  {errors.chassis && (
                    <p className="text-error mt-1 text-xs">{errors.chassis}</p>
                  )}
                </div>

                <div>
                  <Combobox
                    data={getMasterOptions("Body Details")}
                    displayField="label"
                    value={body[0] || null}
                    onChange={(value: any) =>
                      handleMasterChange(value, "Body Details", setBody, "body")
                    }
                    placeholder="Select Body"
                    label="Select Body"
                    searchFields={["label"]}
                  />
                  {errors.body && (
                    <p className="text-error mt-1 text-xs">{errors.body}</p>
                  )}
                </div>

                {showHydraulic && (
                  <div>
                    <Combobox
                      data={getMasterOptions("Hyd Kit")}
                      displayField="label"
                      value={hydraulic[0] || null}
                      onChange={(value: any) =>
                        handleMasterChange(
                          value,
                          "Hyd Kit",
                          setHydraulic,
                          "hydraulic",
                        )
                      }
                      placeholder="Select Hydraulic"
                      label="Select Hyd"
                      searchFields={["label"]}
                    />
                    {errors.hydraulic && (
                      <p className="text-error mt-1 text-xs">
                        {errors.hydraulic}
                      </p>
                    )}
                  </div>
                )}

                {vehicleType === "trailer" && (
                  <div>
                    <Combobox
                      data={getMasterOptions("Axle")}
                      displayField="label"
                      value={axle[0] || null}
                      onChange={(value: any) =>
                        handleMasterChange(value, "Axle", setAxle, "axle")
                      }
                      placeholder="Select Axle"
                      label="Select Axle"
                      searchFields={["label"]}
                    />
                    {errors.axle && (
                      <p className="text-error mt-1 text-xs">{errors.axle}</p>
                    )}
                  </div>
                )}

                {vehicleType === "trailer" && (
                  <div>
                    <Combobox
                      data={getMasterOptions("Suspension")}
                      displayField="label"
                      value={suspension[0] || null}
                      onChange={(value: any) =>
                        handleMasterChange(
                          value,
                          "Suspension",
                          setSuspension,
                          "suspension",
                        )
                      }
                      placeholder="Select Suspension"
                      label="Select Suspension"
                      searchFields={["label"]}
                    />
                    {errors.suspension && (
                      <p className="text-error mt-1 text-xs">
                        {errors.suspension}
                      </p>
                    )}
                  </div>
                )}

                {vehicleType === "trailer" && (
                  <div>
                    <Combobox
                      data={getMasterOptions("Tyre")}
                      displayField="label"
                      value={tyre[0] || null}
                      onChange={(value: any) =>
                        handleMasterChange(value, "Tyre", setTyre, "tyre")
                      }
                      placeholder="Select Tyre"
                      label="Select Tyre"
                      searchFields={["label"]}
                    />
                    {errors.tyre && (
                      <p className="text-error mt-1 text-xs">{errors.tyre}</p>
                    )}
                  </div>
                )}

                {vehicleType === "trailer" && (
                  <div>
                    <Combobox
                      data={getMasterOptions("Rim")}
                      displayField="label"
                      value={rim[0] || null}
                      onChange={(value: any) =>
                        handleMasterChange(value, "Rim", setRim, "rim")
                      }
                      placeholder="Select Rim"
                      label="Select Rim"
                      searchFields={["label"]}
                    />
                    {errors.rim && (
                      <p className="text-error mt-1 text-xs">{errors.rim}</p>
                    )}
                  </div>
                )}

                <div>
                  <Combobox
                    data={getMasterOptions("King Pin")}
                    displayField="label"
                    value={kingPin[0] || null}
                    onChange={(value: any) =>
                      handleMasterChange(
                        value,
                        "King Pin",
                        setKingPin,
                        "kingPin",
                      )
                    }
                    placeholder="Select King Pin"
                    label="Select King Pin"
                    searchFields={["label"]}
                  />
                  {errors.kingPin && (
                    <p className="text-error mt-1 text-xs">{errors.kingPin}</p>
                  )}
                </div>

                {vehicleType === "trailer" && (
                  <div>
                    <Combobox
                      data={getMasterOptions("Landing Leg")}
                      displayField="label"
                      value={landingLeg[0] || null}
                      onChange={(value: any) =>
                        handleMasterChange(
                          value,
                          "Landing Leg",
                          setLandingLeg,
                          "landingLeg",
                        )
                      }
                      placeholder="Select Landing Leg"
                      label="Select Landing Leg"
                      searchFields={["label"]}
                    />
                    {errors.landingLeg && (
                      <p className="text-error mt-1 text-xs">
                        {errors.landingLeg}
                      </p>
                    )}
                  </div>
                )}

                {vehicleType === "trailer" && (
                  <div>
                    <Combobox
                      data={getMasterOptions("Brake system")}
                      displayField="label"
                      value={brakeSystem[0] || null}
                      onChange={(value: any) =>
                        handleMasterChange(
                          value,
                          "Brake system",
                          setBrakeSystem,
                          "brakeSystem",
                        )
                      }
                      placeholder="Select Brake System"
                      label="Select Brake System"
                      searchFields={["label"]}
                    />
                    {errors.brakeSystem && (
                      <p className="text-error mt-1 text-xs">
                        {errors.brakeSystem}
                      </p>
                    )}
                  </div>
                )}

                <div>
                  <Combobox
                    data={getMasterOptions("Mudgaurd")}
                    displayField="label"
                    value={mudguard[0] || null}
                    onChange={(value: any) =>
                      handleMasterChange(
                        value,
                        "Mudgaurd",
                        setMudguard,
                        "mudguard",
                      )
                    }
                    placeholder="Select Mudguard"
                    label="Select Mudguard"
                    searchFields={["label"]}
                  />
                  {errors.mudguard && (
                    <p className="text-error mt-1 text-xs">{errors.mudguard}</p>
                  )}
                </div>

                <div>
                  <Combobox
                    data={getMasterOptions("Paint")}
                    displayField="label"
                    value={color[0] || null}
                    onChange={(value: any) =>
                      handleMasterChange(value, "Paint", setColor, "color")
                    }
                    placeholder="Select Paint"
                    label="Select Paint"
                    searchFields={["label"]}
                  />

                  {errors.color && (
                    <p className="text-error mt-1 text-xs">{errors.color}</p>
                  )}
                </div>

                {vehicleType === "trailer" && (
                  <div>
                    <Combobox
                      data={getMasterOptions("Electrical & Reflective tapes")}
                      displayField="label"
                      value={electricalTapes[0] || null}
                      onChange={(value: any) =>
                        handleMasterChange(
                          value,
                          "Electrical & Reflective tapes",
                          setElectricalTapes,
                          "electricalTapes",
                        )
                      }
                      placeholder="Electrical & Reflective Tapes"
                      label="Electrical & Reflective Tapes"
                      searchFields={["label"]}
                    />
                    {errors.electricalTapes && (
                      <p className="text-error mt-1 text-xs">
                        {errors.electricalTapes}
                      </p>
                    )}
                  </div>
                )}

                <div>
                  <Combobox
                    data={getMasterOptions("SUPD & RUPD")}
                    displayField="label"
                    value={supdRupd[0] || null}
                    onChange={(value: any) =>
                      handleMasterChange(
                        value,
                        "SUPD & RUPD",
                        setSupdRupd,
                        "supdRupd",
                      )
                    }
                    placeholder="SUPD & RUPD"
                    label="SUPD & RUPD"
                    searchFields={["label"]}
                  />
                  {errors.supdRupd && (
                    <p className="text-error mt-1 text-xs">{errors.supdRupd}</p>
                  )}
                </div>

                <div>
                  <Combobox
                    data={getMasterOptions("Tool Box")}
                    displayField="label"
                    value={box[0] || null}
                    onChange={(value: any) =>
                      handleMasterChange(value, "Tool Box", setBox, "box")
                    }
                    placeholder="Tool Box"
                    label="Tool Box"
                    searchFields={["label"]}
                  />
                  {errors.box && (
                    <p className="text-error mt-1 text-xs">{errors.box}</p>
                  )}
                </div>

                {vehicleType === "trailer" && (
                  <div>
                    <Combobox
                      data={getMasterOptions("Spare Wheel Carrier")}
                      displayField="label"
                      value={spareWheelCarrier[0] || null}
                      onChange={(value: any) =>
                        handleMasterChange(
                          value,
                          "Spare Wheel Carrier",
                          setSpareWheelCarrier,
                          "spareWheelCarrier",
                        )
                      }
                      placeholder="Spare Wheel Carrier"
                      label="Spare Wheel Carrier"
                      searchFields={["label"]}
                    />
                    {errors.spareWheelCarrier && (
                      <p className="text-error mt-1 text-xs">
                        {errors.spareWheelCarrier}
                      </p>
                    )}
                  </div>
                )}
              </div>

              {/* Warranty */}
              <div>
                <p className="dark:text-dark-100 mb-1.5 text-sm font-medium text-gray-800">
                  Warranty
                </p>
                <TextEditor
                  value={warranty}
                  onChange={setWarranty}
                  placeholder="Enter warranty details..."
                />
              </div>

              {/* Discount + totals */}
              <div>
                <p className="dark:text-dark-100 mb-1.5 text-sm font-medium text-gray-800">
                  Discount
                </p>
                <div className="mb-2 flex items-center gap-4">
                  <Radio
                    label="Amount"
                    checked={discountType === "amount"}
                    onChange={() => setDiscountType("amount")}
                  />
                  <Radio
                    label="Percentage"
                    checked={discountType === "percentage"}
                    onChange={() => setDiscountType("percentage")}
                  />
                </div>
                <Input
                  type="number"
                  placeholder={
                    discountType === "percentage"
                      ? "Discount %"
                      : "Discount Amount"
                  }
                  value={discountValue}
                  onChange={(e) => setDiscountValue(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <Input
                  label="Basic Cost"
                  value={`₹ ${afterDiscount.toLocaleString("en-IN", {
                    maximumFractionDigits: 2,
                  })}`}
                  disabled
                  onChange={() => {}}
                />

                <Input
                  label="GST 18%"
                  value={`₹ ${gstAmount.toLocaleString("en-IN", {
                    maximumFractionDigits: 2,
                  })}`}
                  disabled
                  onChange={() => {}}
                />

                <Input
                  label="Final Amount"
                  value={`₹ ${finalPrice.toLocaleString("en-IN", {
                    maximumFractionDigits: 2,
                  })}`}
                  disabled
                  onChange={() => {}}
                />
              </div>
            </div>

            {/* Footer */}
            <div className="dark:border-dark-500 flex justify-end gap-3 border-t border-gray-200 px-4 py-4 sm:px-6">
              <Button type="button" onClick={handleClose}>
                Cancel
              </Button>
              <Button type="button" color="primary" onClick={handleSubmit}>
                {isEditing ? "Update Quotation" : "Save Quotation"}
              </Button>
            </div>
          </div>
        </TransitionChild>
      </Dialog>
    </Transition>
  );
}
