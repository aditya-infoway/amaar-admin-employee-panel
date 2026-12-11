import {
  Dialog,
  DialogPanel,
  Transition,
  TransitionChild,
} from "@headlessui/react";
import { XMarkIcon, CloudArrowUpIcon } from "@heroicons/react/24/solid";
import { Controller, useForm } from "react-hook-form";
import { Fragment, useMemo } from "react";
import { useDropzone } from "react-dropzone";
import { Country, State, City } from "country-state-city";
import clsx from "clsx";

import { Listbox } from "@/components/shared/form/StyledListbox";
import { Combobox } from "@/components/shared/form/StyledCombobox";
import { FileItem } from "@/components/shared/form/FileItem";
import { Button, Input, Textarea, Upload } from "@/components/ui";
import { statusOptions } from "./options";
import { EmployeeInterview } from "./data";

interface InterviewDrawerProps {
  isOpen: boolean;
  close: () => void;
  interview: EmployeeInterview | null;
  onSave: (interview: EmployeeInterview) => void;
}

// Resume ke liye allowed formats
const RESUME_ACCEPT = {
  "application/pdf": [".pdf"],
  "image/*": [".png", ".jpg", ".jpeg", ".webp"],
  "application/msword": [".doc"],
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": [
    ".docx",
  ],
};

// Combobox kabhi array deta hai, kabhi single item
const pick = (v: any) => (Array.isArray(v) ? v[0] : v);

// Dropzone ko alag component bana diya, taaki Controller me clean use ho
function ResumeDropzone({
  value,
  onChange,
  error,
}: {
  value?: File | string | null;
  onChange: (file: File | null) => void;
  error?: string;
}) {
  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop: (files) => onChange(files[0] ?? null),
    accept: RESUME_ACCEPT,
    multiple: false,
    maxSize: 5 * 1024 * 1024, // 5 MB
  });

  return (
    <div>
      <p className="dark:text-dark-100 font-medium text-gray-800">Resume</p>
      <p className="mt-1 text-xs">
        PDF, image (png, jpg, jpeg, webp) ya Word file upload karo (max 5 MB).
      </p>

   <Upload
  inputProps={{ ...getInputProps() } as any}
  {...(getRootProps() as any)}
>
  {({ ...props }: any) => (
          <Button
            {...props}
            unstyled
            type="button"
            className={clsx(
              "mt-3 w-full shrink-0 flex-col rounded-lg border-2 border-dashed py-8",
              isDragActive
                ? "border-primary-600 dark:border-primary-500"
                : "dark:border-dark-450 border-gray-300",
            )}
          >
            <CloudArrowUpIcon className="size-10" />
            <span className="dark:text-dark-200 pointer-events-none mt-2 text-gray-600">
              <span className="text-primary-600 dark:text-primary-400">
                Browse
              </span>
              <span> or drop your resume here</span>
            </span>
          </Button>
        )}
      </Upload>

      {/* Nayi file select hui */}
      {value instanceof File && (
        <div className="mt-4">
          <FileItem handleRemove={() => onChange(null)} file={value} />
        </div>
      )}

      {/* Edit mode me purani saved file */}
      {typeof value === "string" && value && (
        <div className="mt-3 flex items-center justify-between rounded-lg border border-gray-300 px-3 py-2 text-sm">
          <span className="truncate">{value.split("/").pop()}</span>
          <button
            type="button"
            className="text-xs text-red-500"
            onClick={() => onChange(null)}
          >
            Remove
          </button>
        </div>
      )}

      {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
    </div>
  );
}

export function InterviewDrawer({
  isOpen,
  close,
  interview,
  onSave,
}: InterviewDrawerProps) {
  const isEditing = Boolean(interview?.id);

  const {
    register,
    handleSubmit,
    control,
    reset,
    clearErrors,
    watch,
    setValue,
    formState: { errors },
  } = useForm<EmployeeInterview>({
    values: interview ? { ...interview } : undefined,
  });

  // ---- Country / State / City (cascading) ----
  const countryName = watch("country");
  const stateName = watch("state");
  const cityName = watch("city");

  const countries = useMemo(
    () =>
      Country.getAllCountries().map((c) => ({ id: c.isoCode, name: c.name })),
    [],
  );
  const selectedCountry = countries.find((c) => c.name === countryName) ?? null;

  const states = useMemo(
    () =>
      selectedCountry
        ? State.getStatesOfCountry(selectedCountry.id).map((s) => ({
            id: s.isoCode,
            name: s.name,
          }))
        : [],
    [selectedCountry?.id],
  );
  const selectedState = states.find((s) => s.name === stateName) ?? null;

  const cities = useMemo(
    () =>
      selectedCountry && selectedState
        ? City.getCitiesOfState(selectedCountry.id, selectedState.id).map(
            (c) => ({ id: c.name, name: c.name }),
          )
        : [],
    [selectedCountry?.id, selectedState?.id],
  );
  const selectedCity = cities.find((c) => c.name === cityName) ?? null;

  const handleClose = () => {
    reset();
    clearErrors();
    close();
  };

  const onSubmit = (data: EmployeeInterview) => {
    onSave({ ...data, id: interview?.id || "" });
    handleClose();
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
          className="dark:bg-dark-700 fixed top-0 right-0 flex h-full w-full max-w-3xl transform-gpu flex-col bg-white transition-transform duration-200"
        >
          <div className="dark:border-dark-500 bg-primary flex items-center justify-between border-b border-gray-200 px-4 py-4 sm:px-6">
            <h3 className="text-lg font-semibold text-white">
              {isEditing ? "Edit Interview" : "Add Interview"}
            </h3>
            <Button
              onClick={handleClose}
              variant="flat"
              isIcon
              className="size-6 rounded-full"
            >
              <XMarkIcon className="size-4.5 text-white" />
            </Button>
          </div>

          <form
            onSubmit={handleSubmit(onSubmit)}
            className="flex grow flex-col overflow-hidden"
          >
            <div className="hide-scrollbar grow overflow-y-auto px-4 py-5 sm:px-6">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Input
                  {...register("employeeName", {
                    required: "Employee name is required",
                  })}
                  label="Employee Name"
                  placeholder="Enter employee name"
                  error={errors.employeeName?.message}
                />

                <Input
                  {...register("mobileNumber", {
                    required: "Mobile number is required",
                    pattern: {
                      value: /^[0-9]{10}$/,
                      message: "Mobile number must be 10 digits",
                    },
                  })}
                  label="Mobile Number"
                  placeholder="Enter mobile number"
                  error={errors.mobileNumber?.message}
                />

                <Input
                  {...register("email", {
                    required: "Email is required",
                    pattern: {
                      value: /^\S+@\S+\.\S+$/,
                      message: "Enter a valid email",
                    },
                  })}
                  label="Email"
                  type="email"
                  placeholder="Enter email"
                  error={errors.email?.message}
                />

                <Controller
                  control={control}
                  name="country"
                  rules={{ required: "Country is required" }}
                  render={({ field: { onChange } }) => (
                    <Combobox
                      data={countries}
                      displayField="name"
                      value={selectedCountry}
                      onChange={(v: any) => {
                        onChange(pick(v)?.name ?? "");
                        setValue("state", "");
                        setValue("city", "");
                      }}
                      placeholder="Select country"
                      label="Country"
                      searchFields={["name"]}
                      error={errors.country?.message}
                    />
                  )}
                />

                <Controller
                  control={control}
                  name="state"
                  rules={{ required: "State is required" }}
                  render={({ field: { onChange } }) => (
                    <Combobox
                      data={states}
                      displayField="name"
                      value={selectedState}
                      onChange={(v: any) => {
                        onChange(pick(v)?.name ?? "");
                        setValue("city", "");
                      }}
                      placeholder={
                        selectedCountry
                          ? "Select state"
                          : "Select country first"
                      }
                      label="State"
                      searchFields={["name"]}
                      disabled={!selectedCountry}
                      error={errors.state?.message}
                    />
                  )}
                />

                <Controller
                  control={control}
                  name="city"
                  rules={{ required: "City is required" }}
                  render={({ field: { onChange } }) => (
                    <Combobox
                      data={cities}
                      displayField="name"
                      value={selectedCity}
                      onChange={(v: any) => onChange(pick(v)?.name ?? "")}
                      placeholder={
                        selectedState ? "Select city" : "Select state first"
                      }
                      label="City"
                      searchFields={["name"]}
                      disabled={!selectedState}
                      error={errors.city?.message}
                    />
                  )}
                />
                <Controller
                  control={control}
                  name="status"
                  rules={{ required: "Status is required" }}
                  render={({ field: { value, onChange, ...rest } }) => (
                    <Listbox
                      data={statusOptions}
                      value={
                        statusOptions.find((item) => item.id === value) || null
                      }
                      onChange={(item: { id: string; label: string }) =>
                        onChange(item.id)
                      }
                      label="Status"
                      placeholder="Select status"
                      displayField="label"
                      error={errors.status?.message}
                      {...rest}
                    />
                  )}
                />
                <div className="sm:col-span-2">
                  <Textarea
                    {...register("address", {
                      required: "Address is required",
                    })}
                    label="Address"
                    placeholder="Enter address"
                    rows={3}
                    error={errors.address?.message}
                  />
                </div>

                <div className="sm:col-span-2">
                  <Controller
                    control={control}
                    name="resume"
                    render={({ field: { value, onChange } }) => (
                      <ResumeDropzone
                        value={value}
                        onChange={onChange}
                        error={errors.resume?.message as string | undefined}
                      />
                    )}
                  />
                </div>
              </div>
            </div>

            <div className="dark:border-dark-500 flex justify-end gap-3 border-t border-gray-200 px-4 py-4 sm:px-6">
              <Button type="button" onClick={handleClose}>
                Cancel
              </Button>
              <Button type="submit" color="primary">
                {isEditing ? "Update" : "Create"}
              </Button>
            </div>
          </form>
        </TransitionChild>
      </Dialog>
    </Transition>
  );
}
