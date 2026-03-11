import { useState, useEffect, useCallback } from 'react';
import {
    FileText,
    Plus,
    Trash2,
    Download,
    ShieldCheck,
    AlertTriangle,
    CheckCircle,
    XCircle,
    Loader2,
    ChevronRight,
    Star,
    BookOpen,
} from 'lucide-react';
import {
    listDocuments,
    generateDocument,
    getDocument,
    reviewDocument,
    updateDocument,
    deleteDocument,
    DocumentDraft,
    DocumentType,
    ReviewIssue,
    GenerateDocumentRequest,
} from '../api/document';

// ── Helpers ───────────────────────────────────────────────────────────────────

const DOC_TYPE_LABELS: Record<DocumentType, string> = {
    nda: 'NDA',
    employment_contract: 'Employment Contract',
    service_agreement: 'Service Agreement',
    lease_agreement: 'Lease Agreement',
    mou: 'MOU',
    shareholder_agreement: 'Shareholder Agreement',
    termination_letter: 'Termination Letter',
    demand_letter: 'Demand Letter',
    custom: 'Custom',
};

const STATUS_COLORS = {
    draft: 'bg-slate-700 text-slate-300',
    reviewed: 'bg-amber-900/60 text-amber-400',
    finalized: 'bg-emerald-900/60 text-emerald-400',
};

const RISK_CONFIG = {
    high: { label: 'High Risk', icon: XCircle, cls: 'text-red-400' },
    medium: { label: 'Medium Risk', icon: AlertTriangle, cls: 'text-amber-400' },
    low: { label: 'Low Risk', icon: CheckCircle, cls: 'text-emerald-400' },
};

const SEVERITY_CHIP: Record<string, string> = {
    high: 'bg-red-900/50 text-red-300 border border-red-700/40',
    medium: 'bg-amber-900/50 text-amber-300 border border-amber-700/40',
    low: 'bg-slate-700/60 text-slate-300 border border-slate-600/40',
};

/** Parameter fields shown per doc type */
const TYPE_PARAMS: Record<DocumentType, { label: string; key: string; placeholder: string }[]> = {
    nda: [
        { label: 'Party A (Disclosing)', key: 'party_a', placeholder: 'e.g. Acme LLC (Dubai, UAE)' },
        { label: 'Party B (Receiving)', key: 'party_b', placeholder: 'e.g. Beta Corp (Abu Dhabi, UAE)' },
        { label: 'Duration', key: 'duration', placeholder: 'e.g. 2 years' },
        { label: 'Governing Jurisdiction', key: 'jurisdiction', placeholder: 'e.g. UAE / DIFC / ADGM' },
    ],
    employment_contract: [
        { label: 'Employer Name', key: 'employer', placeholder: 'e.g. XYZ Trading LLC' },
        { label: 'Employee Name', key: 'employee', placeholder: 'e.g. John Smith' },
        { label: 'Job Title', key: 'role', placeholder: 'e.g. Senior Software Engineer' },
        { label: 'Monthly Salary (AED)', key: 'salary', placeholder: 'e.g. 25,000 AED' },
        { label: 'Probation Period', key: 'probation', placeholder: 'e.g. 6 months' },
        { label: 'Notice Period', key: 'notice', placeholder: 'e.g. 30 days' },
    ],
    service_agreement: [
        { label: 'Service Provider', key: 'provider', placeholder: 'e.g. TechSoft LLC' },
        { label: 'Client', key: 'client', placeholder: 'e.g. Retail Group LLC' },
        { label: 'Scope of Services', key: 'scope', placeholder: 'e.g. Software development and maintenance' },
        { label: 'Payment Terms', key: 'payment', placeholder: 'e.g. Monthly retainer AED 50,000' },
    ],
    lease_agreement: [
        { label: 'Landlord', key: 'landlord', placeholder: 'e.g. Property Holdings LLC' },
        { label: 'Tenant', key: 'tenant', placeholder: 'e.g. John Doe' },
        { label: 'Property Address', key: 'property', placeholder: 'e.g. Unit 302, Tower A, Business Bay, Dubai' },
        { label: 'Annual Rent (AED)', key: 'rent', placeholder: 'e.g. 120,000 AED' },
        { label: 'Lease Duration', key: 'duration', placeholder: 'e.g. 1 year' },
    ],
    mou: [
        { label: 'Party A', key: 'party_a', placeholder: 'e.g. Alpha Corp' },
        { label: 'Party B', key: 'party_b', placeholder: 'e.g. Beta Ventures' },
        { label: 'Purpose', key: 'purpose', placeholder: 'e.g. Joint development of AI platform' },
        { label: 'Duration', key: 'duration', placeholder: 'e.g. 6 months' },
    ],
    shareholder_agreement: [
        { label: 'Company Name', key: 'company', placeholder: 'e.g. StartupXYZ LLC' },
        { label: 'Shareholders', key: 'shareholders', placeholder: 'e.g. Founder A (60%), Investor B (40%)' },
        { label: 'Governing Law', key: 'jurisdiction', placeholder: 'e.g. UAE / DIFC' },
    ],
    termination_letter: [
        { label: 'Employer Name', key: 'employer', placeholder: 'e.g. ABC Corp LLC' },
        { label: 'Employee Name', key: 'employee', placeholder: 'e.g. Jane Smith' },
        { label: 'Termination Reason', key: 'reason', placeholder: 'e.g. Redundancy / Performance / Misconduct' },
        { label: 'Last Working Day', key: 'last_day', placeholder: 'e.g. 14 April 2026' },
        { label: 'Notice Period', key: 'notice', placeholder: 'e.g. 30 days (per contract)' },
    ],
    demand_letter: [
        { label: 'Claimant', key: 'claimant', placeholder: 'e.g. ABC Trading LLC' },
        { label: 'Respondent', key: 'respondent', placeholder: 'e.g. XYZ Services LLC' },
        { label: 'Claim Amount (AED)', key: 'amount', placeholder: 'e.g. 150,000 AED' },
        { label: 'Legal Basis', key: 'basis', placeholder: 'e.g. Breach of contract — unpaid invoices' },
        { label: 'Response Deadline', key: 'deadline', placeholder: 'e.g. 14 days from receipt' },
    ],
    custom: [
        { label: 'Document Description', key: 'description', placeholder: 'Describe what you need drafted' },
        { label: 'Parties Involved', key: 'parties', placeholder: 'e.g. Party A and Party B' },
        { label: 'Governing Law', key: 'jurisdiction', placeholder: 'e.g. UAE' },
    ],
};

// ── Sub-components ─────────────────────────────────────────────────────────────

function RiskBadge({ risk }: { risk: 'high' | 'medium' | 'low' }) {
    const { label, icon: Icon, cls } = RISK_CONFIG[risk];
    return (
        <span className={`flex items-center gap-1.5 text-sm font-semibold ${cls}`}>
            <Icon size={16} />
            {label}
        </span>
    );
}

function IssueCard({ issue }: { issue: ReviewIssue }) {
    return (
        <div className="rounded-xl bg-white/5 border border-white/8 p-4 space-y-1.5">
            <div className="flex items-center gap-2 flex-wrap">
                <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${SEVERITY_CHIP[issue.severity]}`}>
                    {issue.severity.toUpperCase()}
                </span>
                <span className="text-xs text-slate-400 uppercase tracking-wide">{issue.type.replace('_', ' ')}</span>
                {issue.section && (
                    <span className="text-xs text-slate-500 ml-auto">{issue.section}</span>
                )}
            </div>
            <p className="text-sm text-slate-200">{issue.description}</p>
            <p className="text-xs text-amber-400/90 italic">&rarr; {issue.recommendation}</p>
        </div>
    );
}

// ── Main Component ─────────────────────────────────────────────────────────────

export function DocumentWorkspace() {
    const [docs, setDocs] = useState<DocumentDraft[]>([]);
    const [selectedDoc, setSelectedDoc] = useState<DocumentDraft | null>(null);
    const [editedContent, setEditedContent] = useState('');
    const [view, setView] = useState<'list' | 'generate' | 'editor'>('list');

    // Generate form state
    const [genType, setGenType] = useState<DocumentType>('nda');
    const [genTitle, setGenTitle] = useState('');
    const [genParams, setGenParams] = useState<Record<string, string>>({});

    // Loading states
    const [loadingList, setLoadingList] = useState(true);
    const [generating, setGenerating] = useState(false);
    const [reviewing, setReviewing] = useState(false);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const fetchList = useCallback(async () => {
        setLoadingList(true);
        try {
            setDocs(await listDocuments());
        } catch {
            setError('Failed to load documents.');
        } finally {
            setLoadingList(false);
        }
    }, []);

    useEffect(() => {
        fetchList();
    }, [fetchList]);

    const openDoc = async (id: string) => {
        setError(null);
        try {
            const doc = await getDocument(id);
            setSelectedDoc(doc);
            setEditedContent(doc.content ?? '');
            setView('editor');
        } catch {
            setError('Failed to load document.');
        }
    };

    const handleGenerate = async () => {
        if (!genTitle.trim()) return;
        setGenerating(true);
        setError(null);
        try {
            const req: GenerateDocumentRequest = { type: genType, title: genTitle.trim(), parameters: genParams };
            const doc = await generateDocument(req);
            setDocs((prev) => [doc, ...prev]);
            setSelectedDoc(doc);
            setEditedContent(doc.content ?? '');
            setView('editor');
        } catch (e: any) {
            setError(e?.response?.data?.message ?? 'Generation failed. Ensure AI credentials are configured.');
        } finally {
            setGenerating(false);
        }
    };

    const handleReview = async () => {
        if (!selectedDoc) return;
        setReviewing(true);
        setError(null);
        try {
            const updated = await reviewDocument(selectedDoc.id);
            setSelectedDoc(updated);
            setDocs((prev) => prev.map((d) => (d.id === updated.id ? updated : d)));
        } catch (e: any) {
            setError(e?.response?.data?.message ?? 'Review failed. Ensure AI credentials are configured.');
        } finally {
            setReviewing(false);
        }
    };

    const handleSave = async () => {
        if (!selectedDoc) return;
        setSaving(true);
        try {
            const updated = await updateDocument(selectedDoc.id, editedContent);
            setSelectedDoc(updated);
            setDocs((prev) => prev.map((d) => (d.id === updated.id ? updated : d)));
        } catch {
            setError('Failed to save.');
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (id: string) => {
        if (!confirm('Delete this document? This cannot be undone.')) return;
        try {
            await deleteDocument(id);
            setDocs((prev) => prev.filter((d) => d.id !== id));
            if (selectedDoc?.id === id) {
                setSelectedDoc(null);
                setView('list');
            }
        } catch {
            setError('Failed to delete.');
        }
    };

    const handleExport = () => {
        if (!selectedDoc) return;
        const blob = new Blob([editedContent], { type: 'text/markdown' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${selectedDoc.title.replace(/[^a-z0-9_-]/gi, '_')}.md`;
        a.click();
        URL.revokeObjectURL(url);
    };

    // ── Render ────────────────────────────────────────────────────────────────
    return (
        <div className="flex h-full overflow-hidden">
            {/* ── LEFT SIDEBAR: Document List ─────────────────────────────── */}
            <div className="w-72 flex-shrink-0 flex flex-col border-r border-white/5 bg-navy-950/60 backdrop-blur-sm">
                <div className="p-4 border-b border-white/5">
                    <button
                        onClick={() => { setView('generate'); setError(null); setGenParams({}); setGenTitle(''); }}
                        className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-amber-600 hover:bg-amber-500 text-white rounded-xl font-semibold text-sm transition-colors"
                    >
                        <Plus size={16} />
                        New Document
                    </button>
                </div>

                <div className="flex-1 overflow-y-auto p-2 space-y-1">
                    {loadingList ? (
                        <div className="flex items-center justify-center h-24 text-slate-500">
                            <Loader2 size={20} className="animate-spin" />
                        </div>
                    ) : docs.length === 0 ? (
                        <p className="text-center text-slate-500 text-sm mt-8 px-4">
                            No documents yet. Generate your first legal document.
                        </p>
                    ) : (
                        docs.map((doc) => (
                            <button
                                key={doc.id}
                                onClick={() => openDoc(doc.id)}
                                className={`w-full text-left px-3 py-3 rounded-xl transition-colors group ${
                                    selectedDoc?.id === doc.id
                                        ? 'bg-amber-600/20 border border-amber-600/30'
                                        : 'hover:bg-white/5 border border-transparent'
                                }`}
                            >
                                <div className="flex items-start justify-between gap-2">
                                    <div className="flex items-center gap-2 min-w-0">
                                        <FileText size={14} className="text-amber-500 flex-shrink-0 mt-0.5" />
                                        <span className="text-sm font-medium text-slate-200 truncate">{doc.title}</span>
                                    </div>
                                    <button
                                        onClick={(e) => { e.stopPropagation(); handleDelete(doc.id); }}
                                        className="opacity-0 group-hover:opacity-100 text-slate-500 hover:text-red-400 transition-all flex-shrink-0"
                                    >
                                        <Trash2 size={13} />
                                    </button>
                                </div>
                                <div className="flex items-center gap-2 mt-1.5 ml-5">
                                    <span className="text-xs text-slate-500">{DOC_TYPE_LABELS[doc.type]}</span>
                                    <span className={`text-xs px-1.5 py-0.5 rounded-full ${STATUS_COLORS[doc.status]}`}>
                                        {doc.status}
                                    </span>
                                </div>
                            </button>
                        ))
                    )}
                </div>
            </div>

            {/* ── MAIN AREA ─────────────────────────────────────────────────── */}
            <div className="flex-1 flex flex-col overflow-hidden">
                {error && (
                    <div className="mx-4 mt-4 px-4 py-3 rounded-xl bg-red-900/40 border border-red-700/40 text-red-300 text-sm flex items-start gap-2">
                        <AlertTriangle size={16} className="flex-shrink-0 mt-0.5" />
                        {error}
                    </div>
                )}

                {/* ── Generate Form ─────────────────────────────────────────── */}
                {view === 'generate' && (
                    <div className="flex-1 overflow-y-auto p-6 max-w-2xl mx-auto w-full">
                        <h2 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
                            <BookOpen size={20} className="text-amber-500" />
                            Generate Legal Document
                        </h2>

                        <div className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-slate-300 mb-1.5">Document Type</label>
                                <select
                                    value={genType}
                                    onChange={(e) => { setGenType(e.target.value as DocumentType); setGenParams({}); }}
                                    className="w-full bg-navy-900/80 border border-white/10 rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none focus:border-amber-500/50"
                                >
                                    {Object.entries(DOC_TYPE_LABELS).map(([k, v]) => (
                                        <option key={k} value={k}>{v}</option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-slate-300 mb-1.5">Document Title</label>
                                <input
                                    type="text"
                                    value={genTitle}
                                    onChange={(e) => setGenTitle(e.target.value)}
                                    placeholder={`e.g. Acme–Beta NDA 2026`}
                                    maxLength={200}
                                    className="w-full bg-navy-900/80 border border-white/10 rounded-xl px-4 py-2.5 text-white text-sm placeholder-slate-500 focus:outline-none focus:border-amber-500/50"
                                />
                            </div>

                            {TYPE_PARAMS[genType].map(({ label, key, placeholder }) => (
                                <div key={key}>
                                    <label className="block text-sm font-medium text-slate-300 mb-1.5">{label}</label>
                                    <input
                                        type="text"
                                        value={genParams[key] ?? ''}
                                        onChange={(e) => setGenParams((p) => ({ ...p, [key]: e.target.value }))}
                                        placeholder={placeholder}
                                        maxLength={300}
                                        className="w-full bg-navy-900/80 border border-white/10 rounded-xl px-4 py-2.5 text-white text-sm placeholder-slate-500 focus:outline-none focus:border-amber-500/50"
                                    />
                                </div>
                            ))}

                            <p className="text-xs text-slate-500 pt-1">
                                * AI-generated template. Review with a qualified UAE lawyer before use.
                            </p>

                            <button
                                onClick={handleGenerate}
                                disabled={!genTitle.trim() || generating}
                                className="w-full flex items-center justify-center gap-2 px-6 py-3 bg-amber-600 hover:bg-amber-500 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-xl font-semibold text-sm transition-colors"
                            >
                                {generating ? (
                                    <><Loader2 size={16} className="animate-spin" /> Generating…</>
                                ) : (
                                    <><Star size={16} /> Generate with AI</>
                                )}
                            </button>
                        </div>
                    </div>
                )}

                {/* ── Editor + Review Panel ─────────────────────────────────── */}
                {view === 'editor' && selectedDoc && (
                    <div className="flex-1 flex overflow-hidden">
                        {/* Center: Editor */}
                        <div className="flex-1 flex flex-col overflow-hidden">
                            {/* Toolbar */}
                            <div className="flex items-center gap-2 px-4 py-3 border-b border-white/5 bg-navy-950/60 backdrop-blur-sm flex-wrap">
                                <button
                                    onClick={() => setView('list')}
                                    className="text-slate-400 hover:text-white transition-colors"
                                >
                                    <ChevronRight size={16} className="rotate-180" />
                                </button>
                                <span className="font-semibold text-white text-sm truncate max-w-xs">{selectedDoc.title}</span>
                                <span className={`text-xs px-2 py-0.5 rounded-full ${STATUS_COLORS[selectedDoc.status]}`}>
                                    {selectedDoc.status}
                                </span>
                                <span className="text-xs text-slate-500">v{selectedDoc.version}</span>
                                <div className="ml-auto flex items-center gap-2">
                                    <button
                                        onClick={handleSave}
                                        disabled={saving}
                                        className="flex items-center gap-1.5 px-3 py-1.5 bg-white/10 hover:bg-white/15 text-white rounded-lg text-xs font-medium transition-colors disabled:opacity-50"
                                    >
                                        {saving ? <Loader2 size={12} className="animate-spin" /> : null}
                                        Save
                                    </button>
                                    <button
                                        onClick={handleExport}
                                        className="flex items-center gap-1.5 px-3 py-1.5 bg-white/10 hover:bg-white/15 text-white rounded-lg text-xs font-medium transition-colors"
                                    >
                                        <Download size={12} />
                                        Export .md
                                    </button>
                                    <button
                                        onClick={() => handleDelete(selectedDoc.id)}
                                        className="flex items-center gap-1.5 px-3 py-1.5 bg-red-900/40 hover:bg-red-900/60 text-red-400 rounded-lg text-xs font-medium transition-colors"
                                    >
                                        <Trash2 size={12} />
                                    </button>
                                </div>
                            </div>

                            {/* Textarea editor */}
                            <textarea
                                value={editedContent}
                                onChange={(e) => setEditedContent(e.target.value)}
                                className="flex-1 w-full bg-transparent text-slate-200 text-sm font-mono leading-relaxed resize-none p-6 focus:outline-none"
                                spellCheck={false}
                                placeholder="Document content will appear here…"
                            />
                        </div>

                        {/* Right: Review Panel */}
                        <div className="w-80 flex-shrink-0 flex flex-col border-l border-white/5 bg-navy-950/60 backdrop-blur-sm overflow-y-auto">
                            <div className="p-4 border-b border-white/5">
                                <button
                                    onClick={handleReview}
                                    disabled={reviewing}
                                    className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-amber-600 hover:bg-amber-500 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-xl font-semibold text-sm transition-colors"
                                >
                                    {reviewing ? (
                                        <><Loader2 size={15} className="animate-spin" /> Reviewing…</>
                                    ) : (
                                        <><ShieldCheck size={15} /> Review with AI</>
                                    )}
                                </button>
                            </div>

                            {selectedDoc.reviewResult ? (
                                <div className="p-4 space-y-4">
                                    {/* Risk + Score */}
                                    <div className="flex items-center justify-between">
                                        <RiskBadge risk={selectedDoc.reviewResult.overallRisk} />
                                        <div className="text-right">
                                            <span className="text-2xl font-bold text-white">
                                                {selectedDoc.reviewResult.complianceScore}
                                            </span>
                                            <span className="text-slate-400 text-sm">/100</span>
                                            <p className="text-xs text-slate-500">Compliance Score</p>
                                        </div>
                                    </div>

                                    {/* Summary */}
                                    <p className="text-xs text-slate-400 leading-relaxed border-t border-white/5 pt-3">
                                        {selectedDoc.reviewResult.summary}
                                    </p>

                                    {/* Missing clauses */}
                                    {selectedDoc.reviewResult.missingClauses.length > 0 && (
                                        <div>
                                            <h4 className="text-xs font-semibold text-slate-300 uppercase tracking-wide mb-2">
                                                Missing Clauses
                                            </h4>
                                            <ul className="space-y-1">
                                                {selectedDoc.reviewResult.missingClauses.map((c, i) => (
                                                    <li key={i} className="flex items-center gap-2 text-xs text-slate-400">
                                                        <XCircle size={11} className="text-red-400 flex-shrink-0" />
                                                        {c}
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>
                                    )}

                                    {/* Issues */}
                                    {selectedDoc.reviewResult.issues.length > 0 && (
                                        <div>
                                            <h4 className="text-xs font-semibold text-slate-300 uppercase tracking-wide mb-2">
                                                Issues ({selectedDoc.reviewResult.issues.length})
                                            </h4>
                                            <div className="space-y-2">
                                                {selectedDoc.reviewResult.issues.map((issue, i) => (
                                                    <IssueCard key={i} issue={issue} />
                                                ))}
                                            </div>
                                        </div>
                                    )}

                                    <p className="text-xs text-slate-600 pt-2 border-t border-white/5">
                                        Reviewed at {new Date(selectedDoc.reviewResult.reviewedAt).toLocaleString()}
                                    </p>
                                </div>
                            ) : (
                                <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
                                    <ShieldCheck size={32} className="text-slate-600 mb-3" />
                                    <p className="text-slate-500 text-sm">
                                        Click "Review with AI" to get a compliance analysis of this document.
                                    </p>
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {/* ── Empty state ───────────────────────────────────────────── */}
                {view === 'list' && (
                    <div className="flex-1 flex flex-col items-center justify-center text-center p-8">
                        <FileText size={48} className="text-slate-700 mb-4" />
                        <h3 className="text-lg font-semibold text-slate-400 mb-2">Document Workspace</h3>
                        <p className="text-slate-500 text-sm max-w-sm">
                            Generate UAE-compliant legal documents with AI, edit them, and get a compliance review — all in one place.
                        </p>
                        <button
                            onClick={() => { setView('generate'); setError(null); setGenParams({}); setGenTitle(''); }}
                            className="mt-6 flex items-center gap-2 px-5 py-2.5 bg-amber-600 hover:bg-amber-500 text-white rounded-xl font-semibold text-sm transition-colors"
                        >
                            <Plus size={16} />
                            Generate First Document
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
}
