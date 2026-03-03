# Architecture Outline – Modules 3 & 4

> These modules are **not fully implemented** in this release. This document provides a
> production-ready architecture blueprint that follows the same patterns established in
> Modules 1 (B2B Proposal Generator) and 2 (Auto-Category & Tag Generator).

---

## Module 3: AI Impact Reporting Generator

### Purpose

Generate per-order sustainability impact reports that quantify real environmental benefits:
estimated plastic saved, carbon avoided (via logic-based estimation), local sourcing impact,
and a human-readable impact statement — all **stored alongside the order/proposal** for
client-facing communication and internal ESG reporting.

### Core Features

| # | Feature | Approach |
|---|---------|----------|
| 1 | **Estimated plastic saved** | Logic-based: sum `plasticFree` items × weight factor table. AI converts raw grams into a relatable comparison ("equivalent to 120 plastic bags"). |
| 2 | **Carbon avoided** | Logic-based estimation using per-product carbon factor lookup (`carbonFactors` constant). Sum `quantity × factor` per line item. AI validates and narrates. |
| 3 | **Local sourcing impact summary** | Filter order items by `locallySourced: true`, compute % of order value local, AI generates logistics-impact narrative (reduced freight CO₂). |
| 4 | **Human-readable impact statement** | AI produces a 2–3 sentence branded statement suitable for invoices, emails, and dashboards. Stored permanently on the order document. |

### Key Design Decision: Logic-Based + AI Narrative

Impact **numbers** are computed deterministically in business logic (not hallucinated by the LLM):

```
Business Service (deterministic)          AI Service (narrative only)
┌─────────────────────────────┐           ┌──────────────────────────────┐
│ plasticSavedGrams = Σ       │           │ "By choosing EcoCatalog for  │
│   (qty × productWeight)     │──────────▶│  this order, you avoided     │
│   where plasticFree=true    │           │  2.4 kg of single-use        │
│                             │           │  plastic — equivalent to 160 │
│ carbonAvoidedKg = Σ         │           │  plastic bags — and reduced  │
│   (qty × carbonFactor)      │           │  carbon emissions by 38 kg   │
│                             │           │  CO₂e compared to            │
│ localSourcingPercent =      │           │  conventional alternatives." │
│   localValue / totalValue   │           └──────────────────────────────┘
└─────────────────────────────┘
```

This ensures **auditability**: the numbers are reproducible and deterministic; only the
human-readable prose is AI-generated.

### Data Flow

```
POST /api/reports/generate
  { orderId }                             ← orderId references a Proposal
       │
       ▼
┌──────────────────┐
│ reportController  │  ← validate request, extract orderId
└────────┬─────────┘
         ▼
┌──────────────────────────────────────────────────────────────┐
│ reportService  (services/business/reportService.js)          │
│                                                              │
│  1. Fetch Proposal by orderId (must be status: "accepted")   │
│  2. Fetch referenced Products with sustainability metadata   │
│  3. DETERMINISTIC computation:                               │
│     a. plasticSavedGrams – sum plasticFree items × weight    │
│     b. carbonAvoidedKg – sum qty × CARBON_FACTORS[category]  │
│     c. localSourcingPercent – local items value / total       │
│     d. localItemsSummary – list of locally sourced products   │
│  4. Call reportAIService with computed metrics                │
│  5. Store ImpactReport document                              │
│  6. Patch the Proposal document: set proposal.impactReport   │
│     (embed the human-readable statement on the order)        │
│  7. Return full report                                       │
└────────┬─────────────────────────────────────────────────────┘
         ▼
┌──────────────────────────┐
│ reportAIService           │  (services/ai/reportAIService.js)
│  - buildImpactPrompt()    │  ← receives COMPUTED metrics, not raw data
│  - responseSchema         │  ← enforces JSON shape via Gemini
│  - geminiClient call      │  ← temperature 0.3 for consistent prose
│  - returns narrative JSON │
└──────────────────────────┘
         ▼
┌────────────────┐
│ ImpactReport   │ (MongoDB – full report)
│ Proposal       │ (patched with impactStatement field)
│ PromptLog      │ (audit trail)
└────────────────┘
```

### New Constant: Carbon Factors

```
src/constants/carbonFactors.js
```

```javascript
// kg CO₂e avoided per unit when choosing sustainable alternative
// Source: EPA Waste Reduction Model (WARM) + published LCA data
const CARBON_FACTORS = {
  'Sustainable Packaging':           0.04,   // per piece
  'Eco-Friendly Office Supplies':    0.02,
  'Green Cleaning Products':         0.08,   // per liter
  'Renewable Energy Equipment':      2.50,   // per piece
  'Sustainable Textiles & Apparel':  0.35,   // per piece
  'Eco Building Materials':          1.20,   // per unit
  'Water Conservation':              0.15,
  'Organic & Fair Trade Food':       0.12,   // per kg
  'Waste Management & Recycling':    0.25,
  'Sustainable Electronics':         3.00,
  'Eco Personal Care':               0.03,
  'Green Transportation':            5.00,
  'Sustainable Agriculture':         0.18,
  'Carbon Offset & ESG Services':    0.00,   // already offset
};

// Average single-use plastic weight per conventional equivalent (grams)
const PLASTIC_WEIGHT_FACTORS = {
  'Sustainable Packaging':           15,
  'Eco-Friendly Office Supplies':    5,
  'Green Cleaning Products':         30,
  'Eco Personal Care':               12,
  'Waste Management & Recycling':    20,
  'Organic & Fair Trade Food':       8,
  // categories with no plastic displacement default to 0
};

module.exports = { CARBON_FACTORS, PLASTIC_WEIGHT_FACTORS };
```

### Proposed Mongoose Model: `ImpactReport`

```javascript
const impactReportSchema = new mongoose.Schema(
  {
    // Link to the order/proposal
    order: { type: ObjectId, ref: 'Proposal', required: true, index: true },

    // ─── Deterministic metrics (computed in business logic) ───
    metrics: {
      plasticSaved: {
        grams: Number,                         // e.g., 2400
        itemCount: Number,                     // how many plastic-free items
        breakdown: [{                          // per-product detail
          productName: String,
          quantity: Number,
          gramsAvoided: Number,
        }],
      },
      carbonAvoided: {
        totalKgCO2e: Number,                   // e.g., 38.5
        methodology: { type: String, default: 'EPA WARM + category LCA factors' },
        breakdown: [{
          productName: String,
          category: String,
          quantity: Number,
          factorUsed: Number,
          kgCO2e: Number,
        }],
      },
      localSourcing: {
        percentOfOrderValue: Number,           // e.g., 42.5
        localItemsCount: Number,
        localItemsValue: Number,
        totalOrderValue: Number,
        items: [{
          productName: String,
          value: Number,
        }],
      },
    },

    // ─── AI-generated narrative (from Gemini) ───
    aiNarrative: {
      plasticSavedStatement: String,           // "Equivalent to 160 plastic bags"
      carbonAvoidedStatement: String,          // "Like taking 2 cars off the road for a day"
      localSourcingStatement: String,          // "42% locally sourced, reducing freight emissions by ..."
      humanReadableImpactStatement: String,    // THE key output – stored on order
      sustainabilityScore: Number,             // 0–100
    },

    // ─── Metadata ───
    generatedBy: { type: String, default: 'gemini' },
    modelVersion: String,
    promptLogRef: { type: ObjectId, ref: 'PromptLog' },
  },
  { timestamps: true }
);

impactReportSchema.index({ order: 1 }, { unique: true }); // one report per order
```

### Gemini Response Schema

```javascript
const IMPACT_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    plasticSavedStatement: { type: 'string' },       // relatable comparison
    carbonAvoidedStatement: { type: 'string' },      // relatable comparison
    localSourcingStatement: { type: 'string' },      // logistics impact narrative
    humanReadableImpactStatement: { type: 'string' },// 2–3 sentence branded statement
    sustainabilityScore: { type: 'number' },         // 0–100
  },
  required: [
    'plasticSavedStatement',
    'carbonAvoidedStatement',
    'localSourcingStatement',
    'humanReadableImpactStatement',
    'sustainabilityScore',
  ],
};
```

### Prompt Template

```javascript
function buildImpactPrompt({ clientName, metrics }) {
  return `You are a sustainability communications expert for EcoCatalog, a B2B
sustainable products marketplace.

Given the following VERIFIED impact metrics for an order placed by "${clientName}",
generate compelling but accurate narrative statements.

VERIFIED METRICS (computed deterministically — do NOT alter the numbers):
- Plastic saved: ${metrics.plasticSaved.grams} grams across ${metrics.plasticSaved.itemCount} items
- Carbon avoided: ${metrics.carbonAvoided.totalKgCO2e} kg CO₂e (methodology: ${metrics.carbonAvoided.methodology})
- Local sourcing: ${metrics.localSourcing.percentOfOrderValue}% of order value sourced locally (${metrics.localSourcing.localItemsCount} items, $${metrics.localSourcing.localItemsValue})

INSTRUCTIONS:
1. plasticSavedStatement — Convert grams to a relatable comparison (e.g., "equivalent to X plastic bags" or "X plastic bottles"). Use 5g per bag, 12g per bottle as reference.
2. carbonAvoidedStatement — Convert kg CO₂e to a relatable comparison (e.g., "like taking X cars off the road for a day" using 12.4 kg/day per car, or "equivalent to planting X trees" using 22 kg/year per tree).
3. localSourcingStatement — Describe the logistics and community impact of local sourcing (reduced shipping distance, supported local economy).
4. humanReadableImpactStatement — A polished 2–3 sentence statement suitable for client invoices and emails. Professional but warm tone. Must reference specific numbers.
5. sustainabilityScore — Rate 0–100 based on the combination of all three metrics.

Return JSON matching the schema exactly. Be precise with comparisons.`;
}
```

### Business Logic: Deterministic Impact Computation

```javascript
// reportService.js – _computeMetrics(proposal, products)

function _computeMetrics(proposal, productsMap) {
  const plasticBreakdown = [];
  const carbonBreakdown = [];
  const localItems = [];
  let totalOrderValue = 0;
  let localItemsValue = 0;

  for (const item of proposal.productMix) {
    const product = productsMap[item.productName];
    const lineValue = item.lineTotal;
    totalOrderValue += lineValue;

    // Plastic saved
    if (product?.sustainabilityFilters?.plasticFree) {
      const factor = PLASTIC_WEIGHT_FACTORS[product.category] || 0;
      const grams = item.quantity * factor;
      if (grams > 0) {
        plasticBreakdown.push({
          productName: item.productName,
          quantity: item.quantity,
          gramsAvoided: grams,
        });
      }
    }

    // Carbon avoided
    const carbonFactor = CARBON_FACTORS[product?.category] || 0;
    const kgCO2e = item.quantity * carbonFactor;
    if (kgCO2e > 0) {
      carbonBreakdown.push({
        productName: item.productName,
        category: product?.category || 'Unknown',
        quantity: item.quantity,
        factorUsed: carbonFactor,
        kgCO2e: Math.round(kgCO2e * 100) / 100,
      });
    }

    // Local sourcing
    if (product?.sustainabilityFilters?.locallySourced) {
      localItems.push({ productName: item.productName, value: lineValue });
      localItemsValue += lineValue;
    }
  }

  return {
    plasticSaved: {
      grams: plasticBreakdown.reduce((s, i) => s + i.gramsAvoided, 0),
      itemCount: plasticBreakdown.length,
      breakdown: plasticBreakdown,
    },
    carbonAvoided: {
      totalKgCO2e: Math.round(carbonBreakdown.reduce((s, i) => s + i.kgCO2e, 0) * 100) / 100,
      methodology: 'EPA WARM + category LCA factors',
      breakdown: carbonBreakdown,
    },
    localSourcing: {
      percentOfOrderValue: totalOrderValue > 0
        ? Math.round((localItemsValue / totalOrderValue) * 10000) / 100
        : 0,
      localItemsCount: localItems.length,
      localItemsValue: Math.round(localItemsValue * 100) / 100,
      totalOrderValue: Math.round(totalOrderValue * 100) / 100,
      items: localItems,
    },
  };
}
```

### Storing Impact Statement on the Order

After generating the report, the business service **patches the Proposal** so the
human-readable statement travels with the order:

```javascript
// reportService.js – after AI call
await Proposal.findByIdAndUpdate(orderId, {
  'impactReport': {
    impactStatement: aiResult.humanReadableImpactStatement,
    sustainabilityScore: aiResult.sustainabilityScore,
    plasticSavedGrams: metrics.plasticSaved.grams,
    carbonAvoidedKgCO2e: metrics.carbonAvoided.totalKgCO2e,
    localSourcingPercent: metrics.localSourcing.percentOfOrderValue,
    reportRef: savedReport._id,
    generatedAt: new Date(),
  },
});
```

Requires adding an `impactReport` sub-document to the existing Proposal schema:

```javascript
// Addition to Proposal model
impactReport: {
  impactStatement: String,
  sustainabilityScore: Number,
  plasticSavedGrams: Number,
  carbonAvoidedKgCO2e: Number,
  localSourcingPercent: Number,
  reportRef: { type: ObjectId, ref: 'ImpactReport' },
  generatedAt: Date,
}
```

### API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/api/reports/generate` | Generate impact report for an order (`{ orderId }`) |
| `GET`  | `/api/reports/:id` | Retrieve a specific impact report |
| `GET`  | `/api/reports/order/:orderId` | Get report by order/proposal ID |
| `GET`  | `/api/reports` | List reports (paginated, filter by date) |

### Request / Response Example

**Request:**
```json
POST /api/reports/generate
{
  "orderId": "6601abc123def456789abcde"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "_id": "6601fff...",
    "order": "6601abc123def456789abcde",
    "metrics": {
      "plasticSaved": {
        "grams": 2400,
        "itemCount": 4,
        "breakdown": [
          { "productName": "Biodegradable Mailer Bags", "quantity": 80, "gramsAvoided": 1200 },
          { "productName": "Bamboo Toothbrush Pack", "quantity": 50, "gramsAvoided": 600 }
        ]
      },
      "carbonAvoided": {
        "totalKgCO2e": 38.50,
        "methodology": "EPA WARM + category LCA factors",
        "breakdown": [
          { "productName": "Biodegradable Mailer Bags", "category": "Sustainable Packaging", "quantity": 80, "factorUsed": 0.04, "kgCO2e": 3.20 },
          { "productName": "Solar-Powered Desk Lamp", "category": "Renewable Energy Equipment", "quantity": 10, "factorUsed": 2.50, "kgCO2e": 25.00 }
        ]
      },
      "localSourcing": {
        "percentOfOrderValue": 42.50,
        "localItemsCount": 2,
        "localItemsValue": 1240.00,
        "totalOrderValue": 2917.50,
        "items": [
          { "productName": "Mushroom Packaging Inserts", "value": 620.00 },
          { "productName": "Low-VOC Interior Wall Paint", "value": 620.00 }
        ]
      }
    },
    "aiNarrative": {
      "plasticSavedStatement": "Equivalent to 480 single-use plastic bags or 200 plastic bottles",
      "carbonAvoidedStatement": "Like taking 3 cars off the road for a full day, or the annual absorption of 2 mature trees",
      "localSourcingStatement": "42.5% of this order was sourced locally, reducing freight emissions by an estimated 60% on those items and supporting regional sustainable manufacturers",
      "humanReadableImpactStatement": "By choosing EcoCatalog for this order, GreenCo Ltd avoided 2.4 kg of single-use plastic and reduced carbon emissions by 38.5 kg CO₂e — equivalent to taking 3 cars off the road for a day. With 42.5% of products sourced locally, this order also significantly reduced shipping-related emissions while supporting regional sustainable businesses.",
      "sustainabilityScore": 78
    }
  }
}
```

### New Files Required

```
src/
├── constants/carbonFactors.js              ← deterministic impact lookup tables
├── models/ImpactReport.js                  ← full report storage
├── routes/reportRoutes.js
├── controllers/reportController.js
├── services/
│   ├── ai/reportAIService.js               ← prompt + schema + Gemini call
│   └── business/reportService.js           ← metric computation + orchestration
```

---

## Module 4: AI WhatsApp Support Bot

### Purpose

An AI-powered WhatsApp chatbot that answers **real business queries** using live database
data — order status lookups, return policy Q&A, and intelligent escalation of high-priority
or refund-related issues. Every conversation is fully logged for audit and training.

### Core Features

| # | Feature | Implementation |
|---|---------|----------------|
| 1 | **Order status queries** | Parse order ID / client name from message → query `Proposal` collection in real-time → AI formats the status, product mix, and timeline into a conversational response |
| 2 | **Return policy questions** | AI responds using an injected return-policy knowledge base (not hallucinated). Policy constants loaded from `src/constants/policies.js` |
| 3 | **Escalation (refund/high-priority)** | Intent classifier detects refund requests, complaints, or urgent keywords → marks `ChatSession.status = "escalated"` → notifies support team via webhook → bot informs customer of hand-off |
| 4 | **Conversation logging** | Every user message + AI response logged in `ChatSession` collection with timestamp, intent, and metadata. Also logged to `PromptLog` for AI audit trail |

### Integration Architecture

```
WhatsApp User sends message
     │
     ▼ (HTTPS webhook from Meta/Twilio)
┌──────────────────────────────────────────────────────────────────────┐
│  POST /api/whatsapp/webhook                                         │
│  ┌────────────────────┐                                             │
│  │ verifyWebhook.js   │ ← validate X-Hub-Signature-256 / Twilio sig│
│  └────────┬───────────┘                                             │
│           ▼                                                         │
│  ┌────────────────────┐                                             │
│  │ whatsappController │ ← parse incoming message, extract text,     │
│  │                    │   sender phone number, message ID            │
│  └────────┬───────────┘                                             │
│           ▼                                                         │
│  ┌─────────────────────────────────────────────────────────┐        │
│  │ whatsappService  (services/business/whatsappService.js) │        │
│  │                                                         │        │
│  │  Step 1: Find or create ChatSession for this phone#     │        │
│  │                                                         │        │
│  │  Step 2: INTENT CLASSIFICATION (fast, keyword-first)    │        │
│  │    ┌───────────────────┐                                │        │
│  │    │ Keyword match:    │                                │        │
│  │    │  "order"/"status" │──▶ order_status                │        │
│  │    │  "return"/"refund"│──▶ return_policy / escalate    │        │
│  │    │  "urgent"/"help"  │──▶ escalate                    │        │
│  │    │  No match?        │──▶ Gemini classifies intent    │        │
│  │    └───────────────────┘                                │        │
│  │                                                         │        │
│  │  Step 3: GATHER CONTEXT (based on intent)               │        │
│  │    ┌──────────────────────────────────────────┐         │        │
│  │    │ order_status → query Proposals collection│         │        │
│  │    │   by orderId or clientName from message  │         │        │
│  │    │ return_policy → load RETURN_POLICY const │         │        │
│  │    │ product_inquiry → query Products         │         │        │
│  │    │ escalate → skip AI, notify support team  │         │        │
│  │    └──────────────────────────────────────────┘         │        │
│  │                                                         │        │
│  │  Step 4: Call chatAIService (unless escalated)          │        │
│  │  Step 5: Log message pair to ChatSession                │        │
│  │  Step 6: Send reply via WhatsApp API                    │        │
│  └────────┬────────────────────────────────────────────────┘        │
│           ▼                                                         │
│  ┌──────────────────────────────────────────────────────┐           │
│  │ chatAIService  (services/ai/chatAIService.js)        │           │
│  │                                                      │           │
│  │  - model.startChat({ history, systemInstruction })   │           │
│  │  - System prompt includes:                           │           │
│  │      • Role definition (EcoCatalog support agent)    │           │
│  │      • REAL order data fetched from DB               │           │
│  │      • Return policy text                            │           │
│  │      • Escalation rules                              │           │
│  │  - chat.sendMessage(userText)                        │           │
│  │  - Log to PromptLog                                  │           │
│  │  - Return { reply, shouldEscalate, confidence }      │           │
│  └──────────────────────────────────────────────────────┘           │
│           ▼                                                         │
│  ┌────────────┐   ┌────────────┐   ┌────────────────────┐          │
│  │ ChatSession │   │ PromptLog  │   │ Twilio / Meta API  │          │
│  │ (MongoDB)   │   │ (audit)    │   │ (send reply)       │          │
│  └────────────┘   └────────────┘   └────────────────────┘          │
└──────────────────────────────────────────────────────────────────────┘
     │
     ▼
WhatsApp User receives reply
```

### New Constant: Return & Support Policies

```
src/constants/policies.js
```

```javascript
const RETURN_POLICY = {
  standardWindow: '30 days from delivery',
  condition: 'Products must be unused and in original packaging',
  nonReturnable: [
    'Opened food & beverage items',
    'Custom-branded products',
    'Hygiene products (toothbrushes, personal care) once opened',
  ],
  refundProcess: 'Refunds processed within 5–7 business days after inspection',
  shippingReturn: 'Return shipping is free for defective items; buyer pays for change-of-mind returns',
  bulkOrders: 'Orders over $5,000 have custom return terms — contact account manager',
  exchangePolicy: 'Exchanges available within 30 days for same-value or higher (pay difference)',
};

const ESCALATION_TRIGGERS = {
  keywords: ['refund', 'urgent', 'complaint', 'manager', 'escalate', 'lawyer', 'legal', 'damage', 'broken', 'fraud'],
  refundKeywords: ['refund', 'money back', 'chargeback', 'credit', 'reimburse'],
  highPriorityKeywords: ['urgent', 'asap', 'immediately', 'critical', 'emergency'],
};

const SUPPORT_HOURS = {
  timezone: 'UTC',
  weekday: '09:00 – 18:00',
  weekend: 'Closed (AI support available)',
  escalationResponseTime: 'Within 2 business hours',
};

module.exports = { RETURN_POLICY, ESCALATION_TRIGGERS, SUPPORT_HOURS };
```

### Proposed Mongoose Model: `ChatSession`

```javascript
const chatSessionSchema = new mongoose.Schema(
  {
    // Identification
    phoneNumber: { type: String, required: true, index: true },   // hashed
    phoneNumberHash: { type: String, index: true },                // SHA-256 for lookup
    sessionId: { type: String, unique: true },                     // UUID
    status: {
      type: String,
      enum: ['active', 'closed', 'escalated'],
      default: 'active',
    },

    // ─── Full conversation log ───
    messages: [{
      role: { type: String, enum: ['user', 'assistant', 'system'], required: true },
      content: { type: String, required: true },
      timestamp: { type: Date, default: Date.now },
      intent: String,                                // classified intent
      confidence: Number,                            // AI confidence in intent
      metadata: {
        orderIdReferenced: String,                   // if they asked about an order
        productsReferenced: [String],                // product names mentioned
        escalationReason: String,                    // why it was escalated
        dbQueryPerformed: String,                    // what DB query was run
      },
      promptLogRef: { type: ObjectId, ref: 'PromptLog' },  // link to AI audit log
    }],

    // ─── Running context (for multi-turn awareness) ───
    context: {
      lastIntent: String,
      customerName: String,                          // if identified
      activeOrderId: String,                         // order they're asking about
      referencedProducts: [ObjectId],
      referencedProposals: [ObjectId],
      returnInProgress: { type: Boolean, default: false },
    },

    // ─── Gemini chat history (for multi-turn model continuity) ───
    geminiHistory: [{
      role: { type: String, enum: ['user', 'model'] },
      parts: [{ text: String }],
    }],

    // ─── Escalation tracking ───
    escalation: {
      escalatedAt: Date,
      reason: String,                                // "refund_request" | "high_priority" | "user_requested"
      escalatedTo: String,                           // agent ID or channel
      resolved: { type: Boolean, default: false },
      resolvedAt: Date,
      resolution: String,
    },

    // ─── Session stats ───
    messageCount: { type: Number, default: 0 },
    firstMessageAt: Date,
    lastMessageAt: Date,
  },
  { timestamps: true }
);

chatSessionSchema.index({ status: 1, lastMessageAt: -1 });
chatSessionSchema.index({ 'escalation.reason': 1, 'escalation.resolved': 1 });
```

### Intent Classification Logic

The service uses a **fast two-tier** approach: keyword matching first (zero latency),
Gemini classification only when keywords aren't sufficient.

```javascript
// whatsappService.js – _classifyIntent(messageText, context)

function _classifyIntent(text, context) {
  const lower = text.toLowerCase();

  // Tier 1: Keyword detection (instant)
  // ── Escalation triggers (highest priority) ──
  const isRefundRelated = ESCALATION_TRIGGERS.refundKeywords.some(k => lower.includes(k));
  const isHighPriority = ESCALATION_TRIGGERS.highPriorityKeywords.some(k => lower.includes(k));
  if (isRefundRelated) return { intent: 'escalate_refund', confidence: 0.95, needsAI: false };
  if (isHighPriority)  return { intent: 'escalate_urgent', confidence: 0.90, needsAI: false };

  // ── Escalation keywords ──
  if (ESCALATION_TRIGGERS.keywords.some(k => lower.includes(k))) {
    return { intent: 'escalate_general', confidence: 0.85, needsAI: false };
  }

  // ── Order status ──
  const orderPattern = /order|status|tracking|where.+my|proposal.+(status|update)/;
  if (orderPattern.test(lower)) return { intent: 'order_status', confidence: 0.85, needsAI: false };

  // ── Return policy ──
  const returnPattern = /return|exchange|warranty|replace|defective/;
  if (returnPattern.test(lower)) return { intent: 'return_policy', confidence: 0.80, needsAI: false };

  // ── Product inquiry ──
  const productPattern = /product|price|catalog|available|stock|moq|bulk/;
  if (productPattern.test(lower)) return { intent: 'product_inquiry', confidence: 0.75, needsAI: false };

  // Tier 2: AI classification (when keywords don't match)
  return { intent: 'unknown', confidence: 0, needsAI: true };
}
```

When `needsAI: true`, a quick Gemini call classifies the intent:

```javascript
// chatAIService.js – classifyIntent(messageText)

const INTENT_CLASSIFICATION_SCHEMA = {
  type: 'object',
  properties: {
    intent: {
      type: 'string',
      enum: ['order_status', 'return_policy', 'product_inquiry',
             'escalate_refund', 'escalate_urgent', 'general_support'],
    },
    confidence: { type: 'number' },
    extractedOrderId: { type: 'string' },
    extractedProductName: { type: 'string' },
  },
  required: ['intent', 'confidence'],
};
```

### Feature 1: Order Status with Real DB Data

When intent is `order_status`, the service queries MongoDB for the actual order:

```javascript
// whatsappService.js – _handleOrderStatus(messageText, session)

async function _handleOrderStatus(messageText, session) {
  // Extract order ID or client name from the message
  const orderIdMatch = messageText.match(/[0-9a-fA-F]{24}/);     // MongoDB ObjectId
  const orderId = orderIdMatch?.[0] || session.context.activeOrderId;

  let proposal;
  if (orderId) {
    proposal = await Proposal.findById(orderId).lean();
  } else {
    // Try to find by client name from session context
    const name = session.context.customerName;
    if (name) {
      proposal = await Proposal.findOne({ clientName: new RegExp(name, 'i') })
        .sort({ createdAt: -1 }).lean();
    }
  }

  if (!proposal) {
    return {
      context: 'No order found. Please provide your order ID (24-character code from your confirmation email).',
      orderData: null,
    };
  }

  // Build real context string for Gemini
  return {
    context: `
ORDER FOUND (real database data):
  Order ID: ${proposal._id}
  Client: ${proposal.clientName}
  Status: ${proposal.status.toUpperCase()}
  Created: ${proposal.createdAt.toISOString().split('T')[0]}
  Budget: ${proposal.budget.amount} ${proposal.budget.currency}
  Products: ${proposal.productMix.map(p => `${p.productName} (×${p.quantity})`).join(', ')}
  Total: ${proposal.budgetAllocation?.total || 'N/A'} ${proposal.budget.currency}
  Impact Score: ${proposal.impactReport?.sustainabilityScore || 'Not yet generated'}`,
    orderData: proposal,
  };
}
```

### Feature 2: Return Policy from Knowledge Base

```javascript
// whatsappService.js – _handleReturnPolicy()

function _getReturnPolicyContext() {
  return `
RETURN POLICY (use ONLY this information — do not fabricate policy details):
  Standard window: ${RETURN_POLICY.standardWindow}
  Condition: ${RETURN_POLICY.condition}
  Non-returnable: ${RETURN_POLICY.nonReturnable.join('; ')}
  Refund process: ${RETURN_POLICY.refundProcess}
  Return shipping: ${RETURN_POLICY.shippingReturn}
  Bulk orders: ${RETURN_POLICY.bulkOrders}
  Exchanges: ${RETURN_POLICY.exchangePolicy}`;
}
```

### Feature 3: Escalation Flow

```javascript
// whatsappService.js – _handleEscalation(session, reason, messageText)

async function _handleEscalation(session, reason, messageText) {
  // 1. Update session status
  session.status = 'escalated';
  session.escalation = {
    escalatedAt: new Date(),
    reason,                                           // "refund_request" | "high_priority" | "user_requested"
    resolved: false,
  };
  await session.save();

  // 2. Notify support team (webhook / Slack / email)
  await _notifySupportTeam({
    sessionId: session.sessionId,
    phoneNumber: session.phoneNumber,
    reason,
    lastMessages: session.messages.slice(-5),         // last 5 messages for context
    customerName: session.context.customerName,
    activeOrderId: session.context.activeOrderId,
  });

  // 3. Return canned response (not AI-generated for escalation)
  const responses = {
    escalate_refund: `I understand you'd like to discuss a refund. I've escalated this to our support team who will contact you within ${SUPPORT_HOURS.escalationResponseTime}. Your case reference: ${session.sessionId.slice(0, 8).toUpperCase()}`,
    escalate_urgent: `I can see this is urgent. I've flagged this as high-priority and our team will respond within ${SUPPORT_HOURS.escalationResponseTime}. Reference: ${session.sessionId.slice(0, 8).toUpperCase()}`,
    escalate_general: `I'm connecting you with a human agent who can better assist you. Expected response time: ${SUPPORT_HOURS.escalationResponseTime}. Reference: ${session.sessionId.slice(0, 8).toUpperCase()}`,
  };

  return responses[reason] || responses.escalate_general;
}
```

### Feature 4: Conversation Logging

Every interaction is dual-logged:

```javascript
// whatsappService.js – _logMessage(session, role, content, intent, promptLogId, metadata)

async function _logMessage(session, { role, content, intent, confidence, promptLogId, metadata }) {
  session.messages.push({
    role,
    content,
    timestamp: new Date(),
    intent,
    confidence,
    metadata,
    promptLogRef: promptLogId,
  });
  session.messageCount = session.messages.length;
  session.lastMessageAt = new Date();
  if (session.messages.length === 1) session.firstMessageAt = new Date();
  await session.save();
}
```

**Dual logging structure:**

| Store | What | Purpose |
|-------|------|---------|
| `ChatSession.messages[]` | Full conversation with intent + metadata | Business logic, session continuity, admin dashboard |
| `PromptLog` | Raw prompt + Gemini response + tokens + latency | AI audit trail, debugging, cost tracking |

### Gemini Chat Configuration

```javascript
// chatAIService.js – generateReply(userMessage, context, session)

async function generateReply(userMessage, context, session) {
  const model = getModel({
    responseMimeType: 'text/plain',     // free-form text for chat (not JSON)
    temperature: 0.4,                   // slightly creative but still consistent
    maxOutputTokens: 512,               // keep responses WhatsApp-friendly (short)
  });

  const chat = model.startChat({
    history: session.geminiHistory || [],
    systemInstruction: {
      parts: [{
        text: `You are EcoBot, the customer support assistant for EcoCatalog — a B2B
sustainable products marketplace.

RULES:
1. Be concise — WhatsApp messages should be under 300 words.
2. Use the CONTEXT DATA provided below to answer questions with REAL data. Never fabricate order details.
3. If you don't have the data to answer, ask the user for their order ID or clarify what they need.
4. For return/refund topics, use ONLY the return policy provided. Do not invent policy details.
5. If you detect frustration, anger, or repeated issues, suggest escalation to a human agent.
6. Always be professional, empathetic, and helpful.
7. Format with short paragraphs and emojis (sparingly) for WhatsApp readability.

${context}`
      }]
    }
  });

  const startTime = Date.now();
  const result = await chat.sendMessage(userMessage);
  const reply = result.response.text();
  const latencyMs = Date.now() - startTime;

  // Check if AI is suggesting escalation in its reply
  const shouldEscalate = /escalat|human agent|support team|connect you with/.test(reply.toLowerCase());

  // Log to PromptLog
  const log = await PromptLog.create({
    module: 'whatsapp',
    promptText: userMessage,
    responseText: reply,
    model: config.gemini.model,
    latencyMs,
    status: 'success',
    tokenUsage: {
      promptTokens: result.response.usageMetadata?.promptTokenCount || 0,
      completionTokens: result.response.usageMetadata?.candidatesTokenCount || 0,
      totalTokens: result.response.usageMetadata?.totalTokenCount || 0,
    },
  });

  return { reply, shouldEscalate, promptLogId: log._id.toString() };
}
```

### Webhook Security Middleware

```javascript
// middleware/verifyWebhook.js

const crypto = require('crypto');

// Meta WhatsApp Cloud API signature verification
function verifyMetaSignature(req, res, next) {
  const signature = req.headers['x-hub-signature-256'];
  if (!signature) return res.sendStatus(401);

  const expectedSig = 'sha256=' + crypto
    .createHmac('sha256', process.env.WHATSAPP_APP_SECRET)
    .update(JSON.stringify(req.body))
    .digest('hex');

  if (!crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expectedSig))) {
    return res.sendStatus(403);
  }
  next();
}

// Meta webhook verification (GET request for setup)
function verifyWebhookSubscription(req, res) {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];

  if (mode === 'subscribe' && token === process.env.WHATSAPP_VERIFY_TOKEN) {
    return res.status(200).send(challenge);
  }
  return res.sendStatus(403);
}

module.exports = { verifyMetaSignature, verifyWebhookSubscription };
```

### API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/api/whatsapp/webhook` | Incoming message webhook (from Meta/Twilio) |
| `GET`  | `/api/whatsapp/webhook` | Meta webhook verification handshake |
| `GET`  | `/api/whatsapp/sessions` | Admin: list sessions (filter by status, phone) |
| `GET`  | `/api/whatsapp/sessions/:id` | Admin: full conversation transcript |
| `POST` | `/api/whatsapp/sessions/:id/escalate` | Manual escalation by admin |
| `POST` | `/api/whatsapp/sessions/:id/resolve` | Mark escalation as resolved |
| `GET`  | `/api/whatsapp/stats` | Dashboard: message counts, escalation rates, avg response time |

### Sample Conversation Flow

```
USER: "Hi, what's the status of my order?"

BOT INTERNAL:
  → Intent classified: order_status (keyword match, confidence: 0.85)
  → No order ID found in message
  → No activeOrderId in session context

BOT: "Hi! 👋 I'd be happy to check your order status. Could you share your
      order ID? It's a 24-character code from your confirmation email (e.g.,
      6601abc123def456789abcde)."

USER: "It's 6601abc123def456789abcde"

BOT INTERNAL:
  → Extracted orderId: 6601abc123def456789abcde
  → DB query: Proposal.findById("6601abc123def456789abcde")
  → Found proposal: { clientName: "GreenCo Ltd", status: "sent", ... }
  → Context injected into Gemini system prompt with real data

BOT: "Found it! 📦 Here's the latest on your order:

      **Order:** GreenCo Ltd (#6601ab...)
      **Status:** Sent ✅
      **Products:** Biodegradable Mailer Bags (×80), Solar Desk Lamp (×10),
                    Zero-Waste Office Kit (×50)
      **Total:** $4,850 USD
      **Sustainability Score:** 78/100 🌿

      Your order is currently with the client for review. Is there anything
      else I can help with?"

USER: "I want a refund"

BOT INTERNAL:
  → Intent classified: escalate_refund (keyword "refund", confidence: 0.95)
  → ESCALATION TRIGGERED
  → Session.status = "escalated"
  → Support team notified via webhook
  → Canned response (no AI)

BOT: "I understand you'd like to discuss a refund. I've escalated this to
      our support team who will contact you within 2 business hours. Your
      case reference: 6601ABC1"
```

### PromptLog Extension

The existing `PromptLog` model needs one more `module` enum value:

```javascript
// Update PromptLog schema enum
module: {
  type: String,
  enum: ['proposal', 'category', 'impact_report', 'whatsapp'],  // ← add 'whatsapp'
  required: true,
},
```

### Environment Variables (Additional)

```env
# Meta WhatsApp Cloud API
WHATSAPP_TOKEN=your_meta_whatsapp_token
WHATSAPP_PHONE_NUMBER_ID=your_phone_number_id
WHATSAPP_VERIFY_TOKEN=your_webhook_verification_token
WHATSAPP_APP_SECRET=your_app_secret_for_signature_verification

# Escalation notifications
ESCALATION_WEBHOOK_URL=https://hooks.slack.com/services/xxx/yyy/zzz
ESCALATION_EMAIL=support@ecocatalog.com

# Session config
WHATSAPP_SESSION_TIMEOUT_HOURS=24
WHATSAPP_MAX_MESSAGES_PER_MINUTE=20
```

### New Files Required

```
src/
├── constants/policies.js                    ← return policy + escalation triggers
├── models/ChatSession.js                    ← full conversation + escalation tracking
├── routes/whatsappRoutes.js
├── controllers/whatsappController.js
├── services/
│   ├── ai/chatAIService.js                  ← Gemini chat mode + intent classification
│   └── business/whatsappService.js          ← intent routing, DB queries, escalation
├── middleware/
│   └── verifyWebhook.js                     ← Meta/Twilio signature verification
```

---

## Shared Infrastructure (Already Built)

Both Modules 3 and 4 leverage the existing infrastructure from Modules 1 & 2:

| Component | Path | Used By |
|-----------|------|---------|
| Gemini client wrapper | `src/services/ai/geminiClient.js` | Module 3 (structured JSON for impact reports) |
| Gemini config singleton | `src/config/gemini.js` | Module 4 (chat mode via `getModel()`) |
| Prompt/response logging | `src/models/PromptLog.js` | Both (every AI call logged) |
| Retry with backoff | `src/utils/retryHelper.js` | Both (wraps Gemini API calls) |
| Global error handler | `src/middleware/errorHandler.js` | Both (catches all route errors) |
| Env validation | `src/config/environment.js` | Both (new env vars added) |
| Product model | `src/models/Product.js` | Module 3 (sustainability metadata for impact calc), Module 4 (product inquiry context) |
| Proposal model | `src/models/Proposal.js` | Module 3 (order data for impact), Module 4 (order status queries) |
| Winston logger | `src/utils/logger.js` | Both |
| Rate limiter | `src/middleware/rateLimiter.js` | Module 4 (per-phone-number limiting) |

### Consistent Pattern

```
Route → Middleware (validate + auth) → Controller → Business Service → AI Service → Gemini
                                                           ↓
                                                    MongoDB (store result + log)
```

- **Deterministic logic** (metrics, policy lookups, escalation rules) lives in **business services**
- **AI logic** (prompt engineering, Gemini calls, response formatting) lives in **AI services**
- **Every AI call** is logged to `PromptLog` with prompt, response, tokens, latency, and status
- **Business rules are never delegated to the AI** — the LLM narrates, it doesn't decide
