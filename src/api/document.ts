import api from '../lib/axios';

// ── Shared types (mirror API entities) ────────────────────────────────────────

export type DocumentType =
    | 'nda'
    | 'employment_contract'
    | 'service_agreement'
    | 'lease_agreement'
    | 'mou'
    | 'shareholder_agreement'
    | 'termination_letter'
    | 'demand_letter'
    | 'custom';

export type DocumentStatus = 'draft' | 'reviewed' | 'finalized';

export interface ReviewIssue {
    type: 'risk' | 'missing_clause' | 'ambiguity' | 'non_compliant' | 'suggestion';
    severity: 'high' | 'medium' | 'low';
    section?: string;
    description: string;
    recommendation: string;
}

export interface ReviewResult {
    overallRisk: 'high' | 'medium' | 'low';
    complianceScore: number;
    issues: ReviewIssue[];
    summary: string;
    missingClauses: string[];
    reviewedAt: string;
}

export interface DocumentDraft {
    id: string;
    userId: string;
    tenantId: string;
    title: string;
    type: DocumentType;
    status: DocumentStatus;
    content?: string;
    parameters?: Record<string, string>;
    reviewResult?: ReviewResult | null;
    version: number;
    createdAt: string;
    updatedAt: string;
}

// ── Request shapes ─────────────────────────────────────────────────────────────

export interface GenerateDocumentRequest {
    type: DocumentType;
    title: string;
    parameters?: Record<string, string>;
}

// ── API calls ─────────────────────────────────────────────────────────────────

export const listDocuments = async (): Promise<DocumentDraft[]> => {
    const res = await api.get<DocumentDraft[]>('/document');
    return res.data;
};

export const getDocument = async (id: string): Promise<DocumentDraft> => {
    const res = await api.get<DocumentDraft>(`/document/${id}`);
    return res.data;
};

export const generateDocument = async (req: GenerateDocumentRequest): Promise<DocumentDraft> => {
    const res = await api.post<DocumentDraft>('/document/generate', req);
    return res.data;
};

export const reviewDocument = async (id: string): Promise<DocumentDraft> => {
    const res = await api.post<DocumentDraft>(`/document/${id}/review`);
    return res.data;
};

export const updateDocument = async (id: string, content: string, title?: string): Promise<DocumentDraft> => {
    const res = await api.patch<DocumentDraft>(`/document/${id}`, { content, title });
    return res.data;
};

export const finalizeDocument = async (id: string): Promise<DocumentDraft> => {
    const res = await api.post<DocumentDraft>(`/document/${id}/finalize`);
    return res.data;
};

export const deleteDocument = async (id: string): Promise<void> => {
    await api.delete(`/document/${id}`);
};

export const exportDocumentUrl = (id: string): string => {
    return `/document/${id}/export`;
};
