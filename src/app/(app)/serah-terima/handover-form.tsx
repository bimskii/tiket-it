"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { FieldError, FormMessage } from "@/components/form-message";
import {
  HANDOVER_ACCESSORIES,
  HANDOVER_ACCESSORY_LABEL,
  HANDOVER_CONDITIONS,
  HANDOVER_CONDITION_LABEL,
  HANDOVER_PURPOSES,
  HANDOVER_PURPOSE_LABEL,
  type HandoverPurpose,
} from "@/lib/constants";
import type { HandoverDetail } from "@/lib/types";
import type { FormState } from "@/lib/validation";
import { saveHandoverAction } from "./actions";

function Text({
  id, label, defaultValue, error, ...rest
}: { id: string; label: string; defaultValue?: string; error?: string } & Omit<React.InputHTMLAttributes<HTMLInputElement>, "id" | "defaultValue">) {
  return (
    <div>
      <label htmlFor={id} className="label">{label}</label>
      <input id={id} name={id} defaultValue={defaultValue} className="field" required
        aria-invalid={Boolean(error)} aria-describedby={error ? `${id}-error` : undefined} {...rest} />
      <FieldError id={`${id}-error`} message={error} />
    </div>
  );
}

export function HandoverForm({ handover, defaultDate }: { handover?: HandoverDetail; defaultDate: string }) {
  const router = useRouter();
  const [state, setState] = useState<FormState>({});
  const [pending, setPending] = useState(false);
  const [purpose, setPurpose] = useState<HandoverPurpose | "">(handover?.purpose ?? "");
  const fe = state.fieldErrors ?? {};

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (pending) return;
    setPending(true);
    setState({});
    const result = await saveHandoverAction(new FormData(e.currentTarget));
    setPending(false);
    if (result.ok && result.handoverId && !handover) {
      router.push(`/serah-terima/${result.handoverId}`);
      return;
    }
    setState(result);
    if (result.ok) router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="space-y-6" noValidate>
      {handover && <input type="hidden" name="id" value={handover.id} />}
      <FormMessage state={state} />

      <fieldset className="panel space-y-4 p-5">
        <legend className="px-1 text-sm font-semibold">Data user</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <Text id="user_name" label="Nama" defaultValue={handover?.user_name} error={fe.user_name} maxLength={100} autoComplete="off" />
          <Text id="user_position" label="Jabatan" defaultValue={handover?.user_position} error={fe.user_position} maxLength={80} />
          <Text id="user_division" label="Divisi" defaultValue={handover?.user_division} error={fe.user_division} maxLength={80} />
          <Text id="user_phone" label="Nomor telepon" type="tel" inputMode="tel" placeholder="081234567890"
            defaultValue={handover?.user_phone} error={fe.user_phone} />
          <div className="sm:col-span-2">
            <Text id="user_email" label="Email" type="email" defaultValue={handover?.user_email} error={fe.user_email} maxLength={254} />
          </div>
        </div>
      </fieldset>

      <fieldset className="panel space-y-4 p-5">
        <legend className="px-1 text-sm font-semibold">Detail perangkat</legend>
        <div className="grid gap-4 sm:grid-cols-3">
          <Text id="device_type" label="Jenis perangkat" placeholder="Laptop" defaultValue={handover?.device_type} error={fe.device_type} maxLength={60} />
          <Text id="device_brand" label="Merk" defaultValue={handover?.device_brand} error={fe.device_brand} maxLength={60} />
          <Text id="device_model" label="Model" defaultValue={handover?.device_model} error={fe.device_model} maxLength={80} />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <fieldset>
            <legend className="label">Kondisi</legend>
            <div className="flex flex-wrap gap-x-5 gap-y-2">
              {HANDOVER_CONDITIONS.map((c) => (
                <label key={c} className="flex items-center gap-2 text-sm">
                  <input type="radio" name="condition" value={c} defaultChecked={handover?.condition === c} className="size-4 accent-accent" />
                  {HANDOVER_CONDITION_LABEL[c]}
                </label>
              ))}
            </div>
            <FieldError id="condition-error" message={fe.condition} />
          </fieldset>

          <fieldset>
            <legend className="label">Kelengkapan</legend>
            <div className="flex flex-wrap gap-x-5 gap-y-2">
              {HANDOVER_ACCESSORIES.map((a) => (
                <label key={a} className="flex items-center gap-2 text-sm">
                  <input type="checkbox" name="accessories" value={a} defaultChecked={handover?.accessories.includes(a)} className="size-4 accent-accent" />
                  {HANDOVER_ACCESSORY_LABEL[a]}
                </label>
              ))}
            </div>
          </fieldset>
        </div>

        <div className="sm:max-w-xs">
          <label htmlFor="ticket_number" className="label">Nomor tiket <span className="font-normal text-muted">(opsional)</span></label>
          <input id="ticket_number" name="ticket_number" maxLength={30} className="field" placeholder="TKT-000012"
            defaultValue={handover?.ticket_number ?? ""} aria-invalid={Boolean(fe.ticket_number)} />
          <FieldError id="ticket_number-error" message={fe.ticket_number} />
        </div>
      </fieldset>

      <fieldset className="panel space-y-4 p-5">
        <legend className="px-1 text-sm font-semibold">Tujuan serah terima</legend>
        <div className="flex flex-wrap gap-x-6 gap-y-2">
          {HANDOVER_PURPOSES.map((p) => (
            <label key={p} className="flex items-center gap-2 text-sm">
              <input type="radio" name="purpose" value={p} checked={purpose === p} onChange={() => setPurpose(p)} className="size-4 accent-accent" />
              {HANDOVER_PURPOSE_LABEL[p]}
            </label>
          ))}
        </div>
        <FieldError id="purpose-error" message={fe.purpose} />
        {purpose === "lainnya" && (
          <div className="sm:max-w-md">
            <label htmlFor="purpose_other" className="label">Jelaskan tujuan lainnya</label>
            <input id="purpose_other" name="purpose_other" maxLength={100} className="field"
              defaultValue={handover?.purpose_other ?? ""} aria-invalid={Boolean(fe.purpose_other)}
              aria-describedby={fe.purpose_other ? "purpose_other-error" : undefined} />
            <FieldError id="purpose_other-error" message={fe.purpose_other} />
          </div>
        )}
      </fieldset>

      <div className="panel p-5">
        <label htmlFor="notes" className="label">Catatan <span className="font-normal text-muted">(opsional, maks. 300 karakter)</span></label>
        <textarea id="notes" name="notes" rows={3} maxLength={300} className="field" defaultValue={handover?.notes ?? ""}
          placeholder="Contoh: Laptop diserahkan lengkap dengan segel garansi."
          aria-invalid={Boolean(fe.notes)} aria-describedby={fe.notes ? "notes-error" : undefined} />
        <FieldError id="notes-error" message={fe.notes} />
      </div>

      <div className="panel p-5 sm:max-w-xs">
        <label htmlFor="handover_date" className="label">Tanggal serah terima</label>
        <input id="handover_date" name="handover_date" type="date" required className="field"
          defaultValue={handover?.handover_date ?? defaultDate} aria-invalid={Boolean(fe.handover_date)} />
        <FieldError id="handover_date-error" message={fe.handover_date} />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" className="btn btn-primary" disabled={pending} aria-busy={pending}>
          {pending ? "Menyimpan…" : handover ? "Simpan perubahan" : "Simpan form"}
        </button>
        <Link href="/serah-terima" className="btn btn-secondary">{handover ? "Kembali" : "Batal"}</Link>
      </div>
    </form>
  );
}
