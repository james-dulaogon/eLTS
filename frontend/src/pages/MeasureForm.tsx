import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useNotifications } from "../context/NotificationContext";
import api from "../services/api";

interface Committee {
  id: number;
  name: string;
}
interface JointCommittee {
  id: number;
  name: string;
}
interface Legislature {
  id: number;
  term_label: string;
}
interface DocumentType {
  id: number;
  name: string;
  description?: string | null;
  is_active: boolean;
}

const toDateInputValue = (value: string | null | undefined) => {
  if (!value) return "";
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

export default function MeasureForm() {
  const { id } = useParams<{ id: "string" }>(); // Captures path variables dynamically
  const isEditMode = !!id;
  const navigate = useNavigate();
  const notify = useNotifications();
  // Unified State Form Context Model Elements
  const [trackingNumber, setTrackingNumber] = useState("");
  const [crNumber, setCrNumber] = useState("");
  const [committeeId, setCommitteeId] = useState("");
  const [jointCommitteeId, setJointCommitteeId] = useState("");
  const [selectedLegislatureId, setSelectedLegislatureId] = useState("");
  const [selectedMeasureType, setSelectedMeasureType] = useState("");
  const [selectedDocumentTypeId, setSelectedDocumentTypeId] = useState("");
  const [isEnactedInSession, setIsEnactedInSession] = useState(false);
  const [committeeHearingDate, setCommitteeHearingDate] = useState("");
  const [ordinanceResolutionNumber, setOrdinanceResolutionNumber] = useState("");
  const [subjectText, setSubjectText] = useState("");
  const [remarks, setRemarks] = useState("");
  const [dateReceived, setDateReceived] = useState("");
  // Dropdown lists
  const [committees, setCommittees] = useState<Committee[]>([]);
  const [jointcommittees, setJointCommittees] = useState<Committee[]>([]);
  const [legislatures, setLegislatures] = useState<Legislature[]>([]);
  const [documentTypes, setDocumentTypes] = useState<DocumentType[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  // 1. Initial configuration setup hook
  useEffect(() => {
    const fetchDependenciesAndData = async () => {
      setIsLoading(true);
      try {
        // Fetch active workspace options
        const [committeeRes, legRes, documentTypeRes] = await Promise.all([
          api.get("/committees"),
          api.get("/legislatures/all"),
          api.get("/document-types?activeOnly=true"),
        ]);
        setCommittees(committeeRes.data);
        setLegislatures(legRes.data);
        setDocumentTypes(documentTypeRes.data);

        // 2. If running under Edit Mode context, populate fields from the database
        if (isEditMode) {
          const measureRes = await api.get(`/measures/detail/${id}`);
          const data = measureRes.data;

          setTrackingNumber(data.tracking_number);
          setCrNumber(data.cr_number || "");
          setDateReceived(toDateInputValue(data.date_received));
          setCommitteeId(data.committee_id ? data.committee_id.toString() : "");
          setJointCommitteeId(
            data.joint_committee_id ? data.joint_committee_id.toString() : "",
          );
          setSelectedDocumentTypeId(
            data.document_type_id ? data.document_type_id.toString() : "",
          );
          setIsEnactedInSession(data.is_enacted_in_session === true);
          if (
            data.document_type_id &&
            data.document_type_name &&
            !data.document_type_is_active
          ) {
            setDocumentTypes((current) => [
              ...current,
              {
                id: data.document_type_id,
                name: data.document_type_name,
                is_active: false,
              },
            ]);
          }
          setSelectedLegislatureId(data.legislature_id.toString());
          setSelectedMeasureType(data.measure_type || "");
          setCommitteeHearingDate(
            toDateInputValue(data.committee_hearing_date),
          );
          setOrdinanceResolutionNumber(data.ordinance_resolution_number || "");
          setSubjectText(data.subject_text);
          setRemarks(data.remarks || "");
        }
      } catch (err) {
        notify("Failed to assemble internal entry parameters.", "error");
      } finally {
        setIsLoading(false);
      }
    };
    fetchDependenciesAndData();
  }, [id, isEditMode]);

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      tracking_number: trackingNumber,
      subject_text: subjectText,
      cr_number: isEnactedInSession ? null : crNumber,
      date_received: dateReceived,
      committee_id: isEnactedInSession ? null : parseInt(committeeId, 10),
      joint_committee_id:
        isEnactedInSession || !jointCommitteeId
          ? null
          : parseInt(jointCommitteeId, 10),
      committee_hearing_date: isEnactedInSession
        ? null
        : committeeHearingDate,
      legislature_id: parseInt(selectedLegislatureId),
      measure_type: selectedMeasureType,
      remarks,
      ordinance_resolution_number: ordinanceResolutionNumber.trim() || null,
      document_type_id: parseInt(selectedDocumentTypeId, 10),
      is_enacted_in_session: isEnactedInSession,
    };

    try {
      if (isEditMode) {
        // Target explicit transactional backend update route path mapping
        await api.put(`/measures/update/${id}`, payload);
        notify("Legislative measure updated successfully.", "success");
      } else {
        await api.post("/measures/upload-measure", payload);
        notify("New legislative record created successfully.", "success");
      }
      navigate("/dashboard");
    } catch (err: any) {
      notify(
        err.response?.data?.error ||
          "Database communication error occurred.",
        "error",
      );
    }
  };

  if (isLoading)
    return (
      <div className="p-8 text-center text-gray-500 font-medium">
        Fetching data...
      </div>
    );

  return (
    <div className="min-h-screen bg-slate-50 p-4 sm:p-6 lg:p-8 flex items-center justify-center font-sans">
      <div className="w-full max-w-4xl bg-white border border-gray-200 rounded-2xl shadow-xl p-6 sm:p-10 space-y-6">
        {/* Header Block with polymorphing titles */}
        <div className="border-b border-gray-100 pb-4 flex justify-between items-center">
          <h1 className="text-xl font-extrabold text-gray-900 tracking-tight flex items-center gap-2">
            <span
              className={`w-2.5 h-6 rounded-sm inline-block ${isEditMode ? "bg-amber-500" : "bg-blue-600"}`}
            />
            {isEditMode
              ? `Edit Document Received [${trackingNumber}]`
              : "New Document Received"}
          </h1>
          <button
            onClick={() => navigate("/dashboard")}
            className="text-xs font-semibold text-gray-400 hover:text-gray-700"
          >
            &larr; Cancel
          </button>
        </div>

        <form onSubmit={handleFormSubmit} className="space-y-5">
          {/* Reuse the 4-column dropdown layout matrix we updated in previous segment steps */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="block text-[10px] font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                1. Tracking Number
              </label>
              <input
                type="text"
                required
                value={trackingNumber}
                onChange={(e) => setTrackingNumber(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm font-mono font-bold bg-gray-50/40"
                placeholder="(eg., TN-001-26)"
              />
            </div>            
            <div>
              <label className="block text-[10px] font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                2. Received Date
              </label>
              <input
                type="date"
                required
                value={dateReceived}
                onChange={(e) => setDateReceived(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                3. Legislature
              </label>
              <select
                required
                value={selectedLegislatureId}
                onChange={(e) => setSelectedLegislatureId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm bg-white"
              >
                <option value="">-- Select --</option>
                {legislatures.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.term_label}
                  </option>
                ))}
              </select>
            </div>
            
            <div>
              <label className="block text-[10px] font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                4. Document Type
              </label>
              <select
                required
                value={selectedDocumentTypeId}
                onChange={(e) => setSelectedDocumentTypeId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm bg-white"
              >
                <option value="">Select Document Type...</option>
                {documentTypes.map((type) => (
                  <option key={type.id} value={type.id}>
                    {type.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-start gap-3 rounded-lg border border-blue-100 bg-blue-50/60 p-4">
            <button
              type="button"
              role="switch"
              aria-checked={isEnactedInSession}
              aria-label="Enacted at Session"
              onClick={() => {
                setIsEnactedInSession((current) => {
                  const next = !current;
                  if (next) {
                    setCommitteeId("");
                    setJointCommitteeId("");
                    setCommitteeHearingDate("");
                    setCrNumber("");
                  }
                  return next;
                });
              }}
              className={`relative mt-0.5 inline-flex h-6 w-11 shrink-0 rounded-full transition-colors ${
                isEnactedInSession ? "bg-blue-600" : "bg-slate-300"
              }`}
            >
              <span
                className={`inline-block h-5 w-5 translate-y-0.5 rounded-full bg-white shadow transition-transform ${
                  isEnactedInSession ? "translate-x-5" : "translate-x-0.5"
                }`}
              />
            </button>
            <div>
              <p className="text-sm font-semibold text-slate-800">
                Enacted at Session
              </p>
              <p className="mt-0.5 text-xs text-slate-600">
                Enable if this measure is enacted on the same day of the
                session (skips committee referral).
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
            <div>
              <label className="block text-[10px] font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                5. Committee Name
              </label>
              <select
                required={!isEnactedInSession}
                disabled={isEnactedInSession}
                value={committeeId}
                onChange={(e) => setCommitteeId(e.target.value)}
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <option value="">-- Select --</option>
                {committees.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                6. Joint Committee
              </label>
              <select
                required={!isEnactedInSession}
                disabled={isEnactedInSession}
                value={jointCommitteeId}
                onChange={(e) => setJointCommitteeId(e.target.value)}
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <option value="">-- Select --</option>
                {committees.map((jc) => (
                  <option key={jc.id} value={jc.id}>
                    {jc.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                5. Hearing Date
              </label>
              <input
                type="date"
                required={!isEnactedInSession}
                disabled={isEnactedInSession}
                value={committeeHearingDate}
                onChange={(e) => setCommitteeHearingDate(e.target.value)}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed disabled:opacity-60"
              />
            </div>
            
            <div>
              <label className="block text-[10px] font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                6. CR Number
              </label>
              <input
                type="text"
                required={!isEnactedInSession}
                disabled={isEnactedInSession}
                value={crNumber}
                onChange={(e) => setCrNumber(e.target.value)}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed disabled:opacity-60"
                placeholder="(eg., 01-2026)"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                7. Type {" "}
              </label>
              <select
                value={selectedMeasureType}
                onChange={(e) => setSelectedMeasureType(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm bg-white"
              >
                <option value="">-- Select --</option>
                <option value="ordinance">Ordinance</option>
                <option value="resolution">Resolution</option>
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                8. Ord. / Res. No.{" "}
                {/* <span className="lowercase text-2px text-gray-400">
                  (eg., 01-2026)
                </span> */}
              </label>
              <input
                type="text"
                value={ordinanceResolutionNumber}
                onChange={(e) => setOrdinanceResolutionNumber(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm"
                placeholder="(eg., 01-2026)"
              />
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-bold text-gray-700 uppercase tracking-wider mb-1.5">
              9. Title/Description of the Document Received
            </label>
            <textarea
              required
              rows={3}
              value={subjectText}
              onChange={(e) => setSubjectText(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm leading-relaxed"
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold text-gray-700 uppercase tracking-wider mb-1.5">
              10. Remarks
            </label>
            <textarea
              rows={2}
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-gray-300 text-xs text-gray-600 font-light"
            />
          </div>

          <div className="pt-4 flex items-center justify-end space-x-2 border-t border-gray-100">
            <button
              type="button"
              onClick={() => navigate("/dashboard")}
              className="px-4 py-2 border border-gray-200 rounded-lg text-xs font-semibold text-gray-500 hover:bg-gray-50 transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              className={`px-5 py-2 text-white font-bold text-xs rounded-lg shadow-sm transition ${isEditMode ? "bg-amber-500 hover:bg-amber-600" : "bg-blue-600 hover:bg-blue-700"}`}
            >
              {isEditMode
                ? "Update"
                : "Save"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
