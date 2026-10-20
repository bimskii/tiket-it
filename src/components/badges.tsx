import {
  PRIORITY_LABEL,
  REQUEST_STATUS_LABEL,
  STATUS_LABEL,
  type RequestStatus,
  type TicketPriority,
  type TicketStatus,
} from "@/lib/constants";

const statusStyle: Record<TicketStatus, string> = {
  baru: "bg-sky-100 text-sky-900",
  diproses: "bg-amber-100 text-amber-900",
  menunggu: "bg-violet-100 text-violet-900",
  selesai: "bg-emerald-100 text-emerald-900",
  ditutup: "bg-slate-200 text-slate-700",
};

const priorityStyle: Record<TicketPriority, string> = {
  rendah: "bg-slate-100 text-slate-700",
  sedang: "bg-sky-50 text-sky-800",
  tinggi: "bg-orange-100 text-orange-900",
  mendesak: "bg-red-100 text-red-800",
};

const base = "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap";

export function StatusBadge({ status }: { status: TicketStatus }) {
  return <span className={`${base} ${statusStyle[status]}`}>{STATUS_LABEL[status]}</span>;
}

export function PriorityBadge({ priority }: { priority: TicketPriority }) {
  return <span className={`${base} ${priorityStyle[priority]}`}>{PRIORITY_LABEL[priority]}</span>;
}

const requestStatusStyle: Record<RequestStatus, string> = {
  menunggu: "bg-amber-100 text-amber-900",
  diterima: "bg-sky-100 text-sky-900",
  ditolak: "bg-red-100 text-red-800",
  selesai: "bg-emerald-100 text-emerald-900",
};

export function RequestStatusBadge({ status }: { status: RequestStatus }) {
  return <span className={`${base} ${requestStatusStyle[status]}`}>{REQUEST_STATUS_LABEL[status]}</span>;
}
