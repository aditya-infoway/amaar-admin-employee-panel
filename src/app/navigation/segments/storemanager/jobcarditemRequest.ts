import { NavigationTree } from "@/@types/navigation";

export const jobCardItemRequest: NavigationTree = {
  id: "jobCardItemRequest",
  type: "collapse",
  path: "/jobcard-item-request",
  title: "Job Card Item Request",
  icon: "jobCardItemRequest",
  childs: [
    {
      id: "jobcard_item_request.jobCardItemRequest",
      type: "item",
      path: "/jobcard-item-request",
      title: "Job Card Item Request",
      icon: "jobcard_item_request.jobCardItemRequest",
    },
  ],
};