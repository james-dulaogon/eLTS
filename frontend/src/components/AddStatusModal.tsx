import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useNotifications } from "../context/NotificationContext";
import api from "../services/api";

export const documentStatuses = {
  REFER_TO_COMMITTEE: "Refer to Committee",
  NOTED: "Noted",
  RETURNED_FOR_ENHANCEMENT: "Returned for Enhancement",
  PASSAGE_OF_ORDINANCE: "Passage of Ordinance",
  PASSAGE_OF_RESOLUTION: "Passage of Resolution",
  FIRST_READING: "First Reading",
  SECOND_READING: "Second Reading",
  THIRD_AND_FINAL_READING: "Third and Final Reading",
} as const;

type DocumentStatus = keyof typeof documentStatuses;

const getTodayDate = () => {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const formatDate = (date: string) =>
  new Date(`${date}T00:00:00`).toLocaleDateString();

const getDocumentStatus = (value: string | null): DocumentStatus | "" =>
  value && Object.prototype.hasOwnProperty.call(documentStatuses, value)
    ? (value as DocumentStatus)
    : "";

interface DocumentHistoryEntry {
  id: number;
  status: DocumentStatus;
  effective_date: string;
  remarks: string | null;
  created_by_name: string | null;
  created_at: string;
  updated_at: string | null;
}

interface AddStatusModalProps {
  isOpen: boolean;
  onClose: () => void;
  measure: {
    id: number;
    title: string;
    status: string | null;
  } | null;
  onStatusUpdate: (status: DocumentStatus) => void;
}

export default function AddStatusModal({
  isOpen,
  onClose,
  measure,
  onStatusUpdate,
}: AddStatusModalProps) {
  const notify = useNotifications();
  const [history, setHistory] = useState<DocumentHistoryEntry[]>([]);
  const [status, setStatus] = useState<DocumentStatus | "">("");
  const [effectiveDate, setEffectiveDate] = useState(getTodayDate);
  const [remarks, setRemarks] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const fetchHistory = useCallback(async () => {
    if (!measure) return;
    setIsLoading(true);
    try {
      const response = await api.get(
        `/legislative-measures/${measure.id}/history`,
      );
      setHistory(response.data);
    } catch (error: any) {
      notify(
        error.response?.data?.error || "Failed to load status history.",
        "error",
      );
    } finally {
      setIsLoading(false);
    }
  }, [measure?.id, notify]);

  useEffect(() => {
    if (!isOpen || !measure) return;
    setStatus(getDocumentStatus(measure.status));
    setEffectiveDate(getTodayDate());
    setRemarks("");
    setEditingId(null);
    setHistory([]);
    void fetchHistory();
  }, [isOpen, measure?.id, fetchHistory]);

  const cancelEdit = (
    currentStatus = measure?.status ?? null,
    currentEffectiveDate = getTodayDate(),
  ) => {
    setEditingId(null);
    setRemarks("");
    setStatus(getDocumentStatus(currentStatus));
    setEffectiveDate(currentEffectiveDate);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!measure || !status || !effectiveDate) return;
    setIsSaving(true);
    try {
      const payload = { status, effective_date: effectiveDate, remarks };
      let currentStatus = status;
      if (editingId !== null) {
        const response = await api.put(
          `/legislative-measures/${measure.id}/history/${editingId}`,
          payload,
        );
        currentStatus = response.data.current_status;
      } else {
        const response = await api.post(
          `/legislative-measures/${measure.id}/history`,
          payload,
        );
        currentStatus = response.data.current_status;
      }
      onStatusUpdate(currentStatus);
      notify(
        editingId !== null
          ? "Status history updated successfully."
          : "Status added successfully.",
        "success",
      );
      cancelEdit(currentStatus, effectiveDate);
      await fetchHistory();
    } catch (error: any) {
      notify(
        error.response?.data?.error || "Failed to save status.",
        "error",
      );
    } finally {
      setIsSaving(false);
    }
  };

  if (!isOpen || !measure) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/50 p-4">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="status-modal-title"
        className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl"
      >
        <header className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <h2 id="status-modal-title" className="text-lg font-bold text-slate-900">
            {editingId !== null ? "Edit Status" : "Add Status"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-md p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
          >
            <svg
              aria-hidden="true"
              className="h-5 w-5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path strokeLinecap="round" d="M6 6l12 12M18 6 6 18" />
            </svg>
          </button>
        </header>

        <div className="space-y-5 overflow-y-auto p-5">
          <div className="rounded-md border bg-slate-50 p-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Legislative measure
            </p>
            <p className="mt-1 whitespace-pre-wrap text-sm font-medium text-slate-900">
              {measure.title}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <label
                htmlFor="document-status"
                className="mb-1 block text-sm font-semibold text-slate-700"
              >
                Status
              </label>
              <select
                id="document-status"
                value={status}
                onChange={(event) =>
                  setStatus(event.target.value as DocumentStatus | "")
                }
                required
                className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
              >
                <option value="" disabled>
                  Select a status
                </option>
                {Object.entries(documentStatuses).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor="document-status-date"
                className="mb-1 block text-sm font-semibold text-slate-700"
              >
                Effective date
              </label>
              <input
                id="document-status-date"
                type="date"
                value={effectiveDate}
                onChange={(event) => setEffectiveDate(event.target.value)}
                required
                className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
              />
            </div>
            <div>
              <label
                htmlFor="document-status-remarks"
                className="mb-1 block text-sm font-semibold text-slate-700"
              >
                Remarks <span className="font-normal text-slate-500">(optional)</span>
              </label>
              <textarea
                id="document-status-remarks"
                rows={3}
                value={remarks}
                onChange={(event) => setRemarks(event.target.value)}
                className="w-full resize-y rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
              />
            </div>
            <div className="flex flex-wrap justify-end gap-2">
              {editingId !== null && (
                <button
                  type="button"
                  onClick={() => cancelEdit()}
                  className="rounded-md border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel Edit
                </button>
              )}
              <button
                type="submit"
                disabled={!status || isSaving}
                className="rounded-md bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSaving
                  ? "Saving..."
                  : editingId !== null
                    ? "Update Status"
                    : "Save Status"}
              </button>
            </div>
          </form>

          <section aria-labelledby="status-history-title">
            <h3
              id="status-history-title"
              className="mb-3 text-sm font-bold text-slate-900"
            >
              Status Trail
            </h3>
            {isLoading ? (
              <p className="py-4 text-center text-sm text-slate-500">
                Loading status history...
              </p>
            ) : history.length === 0 ? (
              <p className="rounded-md border border-dashed border-slate-300 px-4 py-6 text-center text-sm text-slate-500">
                No status history recorded yet.
              </p>
            ) : (
              <ol className="max-h-64 space-y-4 overflow-y-auto border-l-2 border-slate-200 pl-4">
                {history.map((entry) => (
                  <li key={entry.id} className="relative">
                    <span className="absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-blue-500 ring-1 ring-blue-200" />
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-800">
                        {documentStatuses[entry.status] ?? entry.status}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(entry.id);
                          setStatus(entry.status);
                          setEffectiveDate(entry.effective_date);
                          setRemarks(entry.remarks || "");
                        }}
                        className="text-xs font-semibold text-blue-600 hover:text-blue-800"
                      >
                        Edit
                      </button>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      Effective: {formatDate(entry.effective_date)} · Recorded:{" "}
                      {new Date(entry.created_at).toLocaleString()} ·{" "}
                      {entry.created_by_name || "Former user"}
                      {entry.updated_at ? " · Edited" : ""}
                    </p>
                    {entry.remarks && (
                      <p className="mt-2 whitespace-pre-wrap text-sm text-slate-700">
                        {entry.remarks}
                      </p>
                    )}
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>
      </section>
    </div>
  );
}
