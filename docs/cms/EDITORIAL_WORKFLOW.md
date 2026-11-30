# Trendline Editorial Workflow & Quality Assurance

## 1. Editorial Workflow State Machine

Trendline enforces a formal finite state machine across all article content. No article may be published to the public website without navigating this lifecycle.

```
       ┌────────────────────────┐
       │         DRAFT          │◄───────────────────────┐
       └───────────┬────────────┘                        │
                   │                                     │
         Submit for Review (Author)                      │
                   │                                     │
                   ▼                                     │
       ┌────────────────────────┐                        │
       │     PENDING_REVIEW     │                        │
       └─────┬────────────┬─────┘                        │
             │            │                              │
     Request Changes    Approve Revision                 │
       (Editor)          (Editor)                        │
             │            │                              │
             ▼            ▼                              │
┌──────────────────┐  ┌──────────────────┐               │
│ CHANGES_REQUIRED │  │     APPROVED     │               │
└────────┬─────────┘  └────────┬─────────┘               │
         │                     │                         │
      Resubmit           Edit Draft                      │
         │                     │                         │
         └─────────────────────┴─────────────────────────┘
```

### 1.1 State Definitions

1. **DRAFT:** The initial composition state. The writer or editor can freely modify headlines, body text, citations, and SEO settings. Autosave updates the working document and increments revision counters.
2. **PENDING_REVIEW:** The article has been submitted to the editorial desk for formal fact-checking and quality clearance. Reviewers evaluate the text against the 12-item quality checklist.
3. **CHANGES_REQUIRED:** The reviewer identified factual discrepancies, defamatory risks, or formatting issues and returned the piece to the author along with detailed guidance notes.
4. **APPROVED:** A qualified editor has approved the exact current revision (`approvedVersion === version`). The revision snapshot is permanently locked (`expiresAt: null`).
5. **Approval Invalidation:** If an approved article is subsequently edited, its status is immediately reset to `DRAFT`. This guarantees that unapproved post-approval modifications can never reach publication.

---

## 2. Separation of Duties Policy

To preserve journalistic integrity and adhere to institutional media governance standards:

- **Rule 1 (No Self-Review):** An author cannot request changes on their own submission.
- **Rule 2 (No Self-Approval):** An author cannot approve their own submission, even if their user profile holds the `editor` or `admin` role.
- **Exception:** Only system `super_admin` accounts hold an emergency override permission to self-approve breaking news in disaster scenarios.
- **Enforcement:** Enforced at the domain layer in `articleService.requestChanges()` and `articleService.approveArticle()`. Attempts by authors to approve their own stories return **HTTP 403 Forbidden**.

---

## 3. The 12-Item Editorial Quality Checklist

Every review decision requires the reviewer to evaluate 12 standardized criteria:

| #   | Checklist Criterion            | Description & Standard                                                                                 |
| --- | ------------------------------ | ------------------------------------------------------------------------------------------------------ |
| 1   | **Factual Accuracy**           | All dates, names, locations, quotes, and chronological timelines are confirmed.                        |
| 2   | **Source Credibility**         | Minimum of two independent, reputable entertainment industry publications cited.                       |
| 3   | **Headline Accuracy**          | The headline accurately reflects the story without deceptive or fabricated clickbait.                  |
| 4   | **Grammar & Readability**      | Adheres to American English journalistic style and AP grammar conventions.                             |
| 5   | **Originality**                | Free from plagiarism, unauthorized duplication, or uncredited text aggregation.                        |
| 6   | **Editorial Tone**             | Professional, authoritative, and aligned with Trendline's luxury/celebrity voice.                      |
| 7   | **Sensitive Claims Confirmed** | Legal allegations, divorce filings, or health claims are verified by public court or official records. |
| 8   | **Copyright Clearance**        | Referenced quotations conform to US Fair Use guidelines.                                               |
| 9   | **Defamation & Privacy**       | Verified that claims do not constitute libel, slander, or unlawful invasion of privacy.                |
| 10  | **SEO Readiness**              | Primary keyword present in headline, excerpt, and URL slug; meta description within length limits.     |
| 11  | **Sources Verified**           | Every primary source URL is accessible, responds over HTTPS, and is archived.                          |
| 12  | **Rights-Cleared Media**       | Cover image and inline graphics have verified licensing (Getty, AP, PR Handout).                       |

---

## 4. Revision History & Audit Non-Repudiation

### 4.1 Immutable Revision Stream

The `/admin/articles/[id]/revisions` screen displays an audit trail of all historical snapshots:

- Version number and timestamp.
- Author / Editor who performed the modification.
- Change classification (`create`, `autosave`, `manual_save`, `submit`, `request_changes`, `approve`, `restore`).
- Side-by-side or inline diff inspector highlighting changes in headlines, decks, and body paragraphs.
- One-click revision restoration.

### 4.2 Newsroom Audit Logging

Every editorial event generates an immutable record in MongoDB's `audit_logs` collection:

- `actorId`, `actorEmail`, `actorRole`.
- `action` (e.g., `article.create`, `article.update_draft`, `article.submit`, `article.request_changes`, `article.approve`, `article.restore`).
- `targetType` (`article`), `targetId`.
- `changes` (delta object containing modified versions, status, and feedback).
- Timestamp and client IP address.
