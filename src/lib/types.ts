import type {
  HandoverAccessory,
  HandoverCondition,
  HandoverPurpose,
  RequestStatus,
  TicketPriority,
  TicketStatus,
  UserRole,
} from "./constants";

export type Profile = {
  id: string;
  email: string;
  full_name: string | null;
  role: UserRole;
  phone: string | null;
  division: string | null;
};

export type PersonRef = { full_name: string | null; email: string } | null;

export type Category = { id: string; name: string; is_active: boolean };

export type TicketRow = {
  id: string;
  ticket_number: string;
  title: string;
  status: TicketStatus;
  priority: TicketPriority;
  created_at: string;
  updated_at: string;
  category: { name: string } | null;
  creator: PersonRef;
  assignee: PersonRef;
};

export type TicketDetail = TicketRow & {
  description: string;
  created_by: string;
  assigned_to: string | null;
};

export type CommentRow = {
  id: string;
  body: string;
  created_at: string;
  author: { full_name: string | null; email: string; role: UserRole } | null;
};

export type EventRow = {
  id: string;
  kind: "dibuat" | "status" | "penugasan";
  from_value: string | null;
  to_value: string | null;
  created_at: string;
  actor: PersonRef;
};

export type AttachmentRow = {
  id: string;
  storage_path: string;
  file_name: string;
  size_bytes: number;
  created_at: string;
  uploader: PersonRef;
};

export type RequestRow = {
  id: string;
  request_number: string;
  requester_name: string;
  division: string;
  status: RequestStatus;
  created_at: string;
  updated_at: string;
  completed_at: string | null;
  admin_note_at: string | null;
  category: { name: string } | null;
};

export type RequestDetail = RequestRow & {
  description: string;
  admin_note: string | null;
  note_author: PersonRef;
  decided_at: string | null;
  decider: PersonRef;
  created_by: string;
  creator: PersonRef;
};

export type RequestPhotoRow = {
  id: string;
  storage_path: string;
  file_name: string;
  size_bytes: number;
  created_at: string;
  uploader: PersonRef;
};

export type HandoverRow = {
  id: string;
  handover_number: string;
  user_name: string;
  user_division: string;
  device_type: string;
  device_brand: string;
  device_model: string;
  purpose: HandoverPurpose;
  purpose_other: string | null;
  handover_date: string;
};

export type HandoverDetail = HandoverRow & {
  user_position: string;
  user_phone: string;
  user_email: string;
  condition: HandoverCondition;
  accessories: HandoverAccessory[];
  ticket_number: string | null;
  notes: string | null;
  officer: PersonRef;
};
