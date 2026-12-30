import type {
  PolicyAssistantResult,
  PolicyConversation,
  SuggestedQuestionItem,
} from '../types/policyAssistant'

export const SUGGESTED_POLICY_QUESTIONS: ReadonlyArray<SuggestedQuestionItem> =
  [
    {
      id: 'sq-laptop',
      question: 'What approvals are required for laptop procurement?',
      category: 'IT Hardware',
    },
    {
      id: 'sq-supplier',
      question: 'What is the supplier selection policy?',
      category: 'Vendor Sourcing',
    },
    {
      id: 'sq-documents',
      question: 'What documents are required for purchasing?',
      category: 'Documentation',
    },
    {
      id: 'sq-thresholds',
      question: 'What are the procurement approval thresholds?',
      category: 'Governance',
    },
  ]

interface KnowledgeEntry {
  id: string
  keywords: ReadonlyArray<string>
  result: PolicyAssistantResult
}

const DEMO_KNOWLEDGE_BASE: ReadonlyArray<KnowledgeEntry> = [
  {
    id: 'kb-laptop-approvals',
    keywords: ['laptop', 'computer', 'hardware', 'ultrabook', 'notebook', 'it'],
    result: {
      status: 'answered',
      answer:
        'Laptop procurement requests must first undergo an inventory availability check against existing IT stock. For bulk orders (such as 100 units with an 80-unit shortage), you must obtain Department Head sign-off, Finance budget verification against the IT cost center, and VP / Management approval before a SAP purchase requisition is issued.',
      citation: {
        documentName: 'IT Hardware & End-User Computing Policy',
        documentCode: 'POL-IT-204 (v4.2)',
        section: 'Section 4.3 — Bulk Laptop & Device Requisitions',
        page: 'Page 11',
        effectiveDate: '01 Oct 2026',
        excerpt:
          '“All end-user computing requests exceeding 10 units or $15,000 in estimated spend require mandatory warehouse stock verification, at least three authorized OEM distributor quotes, Finance cost-center confirmation, and Executive Management approval prior to ERP requisition creation.”',
      },
      suggestedFollowUps: [
        'What is the supplier selection policy?',
        'What documents are required for purchasing?',
      ],
    },
  },
  {
    id: 'kb-supplier-selection',
    keywords: ['supplier', 'vendor', 'selection', 'quote', 'rfq', 'bid', 'compare'],
    result: {
      status: 'answered',
      answer:
        'For purchases above $10,000, the procurement team must solicit and compare at least three competitive quotes from approved or pre-qualified vendors. Selection must balance total landed cost (40%), delivery lead time (25%), technical & warranty compliance (20%), and supplier risk/ESG rating (15%). Single-source awards require a documented waiver.',
      citation: {
        documentName: 'Enterprise Supplier Selection & Sourcing Standard',
        documentCode: 'POL-SRC-112 (v3.5)',
        section: 'Section 2.1 — Competitive Bidding & Weighted Scoring',
        page: 'Page 6',
        effectiveDate: '15 Sep 2026',
        excerpt:
          '“No purchase exceeding $10,000 may be awarded without a documented three-bid comparison matrix evaluating price, lead time, quality history, and compliance standing. Deviations require written justification approved by Procurement Leadership and Finance.”',
      },
      suggestedFollowUps: [
        'What are the procurement approval thresholds?',
        'What documents are required for purchasing?',
      ],
    },
  },
  {
    id: 'kb-required-documents',
    keywords: ['document', 'documentation', 'paperwork', 'attachment', 'invoice', 'form', 'required'],
    result: {
      status: 'answered',
      answer:
        'Every standard procurement submission requires a completed Purchase Requisition with technical specifications, a verified Inventory Availability Check, business justification tied to a cost center, and vendor quotations (3 quotes above $10,000). High-value or IT hardware orders also require a signed SLA/warranty schedule, vendor compliance certificate, and budget approval memo.',
      citation: {
        documentName: 'Global Purchasing Documentation Checklist',
        documentCode: 'POL-PRC-305 (v2.8)',
        section: 'Section 3.2 — Mandatory Pre-Award Artifacts',
        page: 'Page 9',
        effectiveDate: '01 Nov 2026',
        excerpt:
          '“Audit-ready procurement packages must retain: (a) approved requisition form, (b) stock verification snapshot, (c) competitive quotation matrix, (d) business justification memo, (e) tax/compliance declarations, and (f) approval trail prior to SAP PO posting.”',
      },
      suggestedFollowUps: [
        'What approvals are required for laptop procurement?',
        'What are the procurement approval thresholds?',
      ],
    },
  },
  {
    id: 'kb-approval-thresholds',
    keywords: ['threshold', 'approval', 'limit', 'tier', 'budget', 'amount', 'authority', 'finance'],
    result: {
      status: 'answered',
      answer:
        'Procurement approval authority follows four tiered thresholds: Up to $5,000 requires Department Manager approval; $5,001 to $25,000 adds Finance verification; $25,001 to $100,000 requires Department Head, Finance Controller, and Procurement Director sign-off; above $100,000 mandates VP Operations / CFO executive authorization.',
      citation: {
        documentName: 'Delegation of Authority & Approval Matrix',
        documentCode: 'POL-FIN-018 (v5.0)',
        section: 'Section 5.1 — Capital & Operational Spend Tiers',
        page: 'Page 14',
        effectiveDate: '01 Jul 2026',
        excerpt:
          '“Tier 1 (≤$5K): Dept. Manager. Tier 2 ($5K–$25K): Dept. Manager + Finance Analyst. Tier 3 ($25K–$100K): Dept. Head + Finance Controller + Procurement Director. Tier 4 (>$100K): CFO / VP Operations. Splitting requisitions to bypass thresholds is strictly prohibited.”',
      },
      suggestedFollowUps: [
        'What approvals are required for laptop procurement?',
        'What is the supplier selection policy?',
      ],
    },
  },
]

export const INSUFFICIENT_EVIDENCE_RESULT: PolicyAssistantResult = {
  status: 'insufficient_evidence',
  answer:
    'I could not find sufficient supporting policy text in the current demonstration repository to answer this question reliably. To avoid inaccurate compliance guidance, please refine your question or select one of the covered enterprise policy topics below.',
  suggestedFollowUps: SUGGESTED_POLICY_QUESTIONS.map((item) => item.question),
}

export const ERROR_RESPONSE_RESULT: PolicyAssistantResult = {
  status: 'error',
  answer: 'Unable to retrieve a policy response at this time.',
  errorMessage:
    'Simulated service interruption while searching demonstration policy documents. Please try again.',
}

/**
 * Local demonstration resolver designed to mirror a future API service call:
 * Replace with `apiClient.post('/policy-assistant/query', { question })` when connecting backend.
 */
export function resolveDemoPolicyResponse(
  question: string,
  options?: { forceError?: boolean },
): PolicyAssistantResult {
  if (options?.forceError) {
    return ERROR_RESPONSE_RESULT
  }

  const normalized = question.trim().toLowerCase()

  if (normalized.includes('simulate error') || normalized.includes('test error')) {
    return ERROR_RESPONSE_RESULT
  }

  let bestMatch: KnowledgeEntry | null = null
  let bestScore = 0

  for (const entry of DEMO_KNOWLEDGE_BASE) {
    const score = entry.keywords.reduce(
      (sum, keyword) => (normalized.includes(keyword) ? sum + 1 : sum),
      0,
    )
    if (score > bestScore) {
      bestScore = score
      bestMatch = entry
    }
  }

  if (bestMatch && bestScore > 0) {
    return bestMatch.result
  }

  return INSUFFICIENT_EVIDENCE_RESULT
}

export const INITIAL_POLICY_CONVERSATIONS: ReadonlyArray<PolicyConversation> = [
  {
    id: 'conv-laptop-demo',
    title: 'Laptop procurement approvals',
    updatedAt: 'Today, 09:20 AM',
    messages: [
      {
        id: 'm-1',
        role: 'user',
        content: 'What approvals are required for laptop procurement?',
        timestamp: '09:20 AM',
      },
      {
        id: 'm-2',
        role: 'assistant',
        content: DEMO_KNOWLEDGE_BASE[0].result.answer,
        timestamp: '09:20 AM',
        status: 'answered',
        citation: DEMO_KNOWLEDGE_BASE[0].result.citation,
        suggestedFollowUps: DEMO_KNOWLEDGE_BASE[0].result.suggestedFollowUps,
        isDemo: true,
      },
    ],
  },
  {
    id: 'conv-thresholds-demo',
    title: 'Approval spend thresholds',
    updatedAt: 'Yesterday, 04:12 PM',
    messages: [
      {
        id: 'm-3',
        role: 'user',
        content: 'What are the procurement approval thresholds?',
        timestamp: '04:12 PM',
      },
      {
        id: 'm-4',
        role: 'assistant',
        content: DEMO_KNOWLEDGE_BASE[3].result.answer,
        timestamp: '04:12 PM',
        status: 'answered',
        citation: DEMO_KNOWLEDGE_BASE[3].result.citation,
        suggestedFollowUps: DEMO_KNOWLEDGE_BASE[3].result.suggestedFollowUps,
        isDemo: true,
      },
    ],
  },
]
