/** Registration statuses that represent a completed, valid entry. */
export const COMPLETED_REGISTRATION_STATUSES = ["confirmed"] as const;

/** Incomplete registration — created on submit but not yet completed. */
export const PENDING_REGISTRATION_STATUS = "pending" as const;

export type CompletedRegistrationStatus = (typeof COMPLETED_REGISTRATION_STATUSES)[number];
