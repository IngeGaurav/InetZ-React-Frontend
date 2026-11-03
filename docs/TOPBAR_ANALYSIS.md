# Top bar — Help menu & Home button — Analysis, React Implementation & Backend Backlog

> Angular: `NavBarComponent` (`InetZ Frontend/InetZ-Frontend/src/app/shared-component/nav-bar/`), shown on every page of `MainLayoutComponent`; `PdfDialogComponent` (`app/modal/pdf-dialog/`); `DatabaseUploadDialogComponent` (`app/shared-component/dialog/database-upload-dialog/`).
> Backend: `DecarbController` (`general/help-pdf`, `general/changeLog`) and `EmissionController` (`/database/upload`) → `DatabaseServiceImpl`.
> React: `src/layouts/DashboardLayout/Header.jsx` + `src/layouts/DashboardLayout/help/` (`HelpMenu`, `PdfViewerDialog`, `DatabaseUploadDialog`) + `src/services/helpService.js`. **Implemented — see Section F.**
> Scope of this document: the **"?" (Help) button and its menu**, and the **Home button** that replaces the placeholder Messages icon. The rest of the top bar (sidebar toggle, logo, date, logout) is listed in A.1 only for context.
> Same format as the other analysis documents.
>
> **How to read this document:** **A** what Angular does · **B** problems found · **C** backend backlog `TB-BE-*` · **D** frontend work list `TB-FE-*` · **E** decisions · **F** implemented + deviations · **G** status & verification.

---

## A. Current (Angular) Implementation

### A.1 Top bar contents (Angular)

Left: sidebar toggle · logo · **title** (`{siteName} {breadcrumbTitle} {orgName}` — the current section's breadcrumb) with an optional "details" chevron on some pages. Right: **date** (`Sun Jan 05 2026 14:03:09`, recomputed on every change-detection pass) · **Help (?)** · **Home** · **Logout** (user icon) · the **user name**. React's header already has the toggle, logo, a "Last Updated" time and Logout; its **"Messages" (mail) icon was a placeholder with no Angular counterpart**. The title/breadcrumb and the user name in the bar are **not** part of this task (React shows the user in the sidebar profile).

### A.2 Help (?) menu

Hovering the question-mark image opens a PrimeNG overlay panel (`[dismissable]="false"`, shown on `mouseenter`, hidden on `mouseleave`; the click handler that would open the PDF directly is commented out) with up to three items:

| Item | Who | What it does |
|---|---|---|
| **Help Document** (with a `?` icon) | everyone | `GET general/help-pdf` (Blob) → opens `PdfDialogComponent` ("PDF Viewer", an `<iframe>` of 600 px on a Blob URL, Close button). A failed request is only `console.error`-ed — the user sees nothing. |
| **Change Log Summary** | `hasUserManagemtnAccess()` = role **SUPER_ADMIN** | `GET general/changeLog` (Blob) → downloads `change_log.xlsx` |
| **Update Database** | SUPER_ADMIN | opens `DatabaseUploadDialogComponent` |

**Update Database dialog** ("Select Database To Upload"): a dropdown with four options — `IPCC_Stationary`, `DEFRA_Statioanry` (sic), `EPA_Stationary`, `IPCC_Mobile` — and a "Select Database File" button (`accept=".xlsx, .xls"`); **Upload** validates (a database must be chosen: "Please select a Database!"; a file: "Please select a Database File!"), then `POST database/upload` (multipart `file` + `database`). Body `status` 200 → clears `isChangesDetected`, closes, toast "Database successfully uploaded", then calls `recalculatePopup()` — which does nothing because the flag was just cleared (B.2); otherwise "Failed to upload file. Please try again." The button reads "Please wait..." while uploading.

### A.3 Backend

| # | Call | Behaviour |
|---|---|---|
| 1 | `GET general/help-pdf` | reads `<file.dir>/help/Help_Manual.pdf` fully into memory, answers `application/pdf`, `Content-Disposition: inline`, `no-cache`. A missing file is an unhandled `IOException` (HTTP 500). |
| 2 | `GET general/changeLog` | builds an `.xlsx` in memory with sheets `audit_log`, `user_audit_log`, and dropdown dumps (`Database`, `Fuel`, `Equipment Type`, `All`) — whole tables, no paging — and returns it as `change_log_data.xlsx` |
| 3 | `POST /database/upload` (`EmissionController`) | `DatabaseServiceImpl.upload(file, database)`: opens the workbook as **XSSF (.xlsx only)** and, depending on `database`, runs `readIpccStationary / readDefraStationary / readEpaStationary / readIpccMobile / readEpaMobile` (the last is **not offered by the UI**). Each reader walks **hard-coded sheet names and row ranges** (e.g. sheet "Stationary Combustion", rows 5–58, 70–123), and for every fuel does an **upsert into `emission_factors_ipcc`**: existing fuel (matched by name) → `UPDATE`, new fuel → `INSERT` with `max(id)+1` and a hard-coded `database_type` (EPA 216, IPCC 217, DEFRA 218). Row-level exceptions are printed and swallowed. Only a failure to open the workbook gives `ResponseModel(400,"error")`; otherwise `200 "success"`. |

None of the three endpoints checks the caller's role (cross-cutting: `docs/backend-context.md` — no `@PreAuthorize`/`@Secured` anywhere).

### A.4 Frontend business logic

- Role rule: the two admin items are rendered only for SUPER_ADMIN — a **UI-only** rule.
- Home: `router.navigate(['/landing-page'])`, no confirmation. (Pages that flagged unsaved calculation inputs still run their leave-prompt, see `docs/GHG_setup/README.md` GS-1.)

---

## B. Problems found — impact, frontend handling, backend follow-up

### B.1 No server-side authorisation on database upload / change log — *Security, High*
- **Angular:** the menu items are hidden for non-SUPER_ADMIN; the endpoints are open to any valid token.
- **Impact:** any authenticated user can `POST /database/upload` and overwrite **emission factors used by every calculation**, or download the audit log (user actions, IPs). Same class as the other un-gated endpoints.
- **React:** same UI-only gating (parity); nothing more is possible client-side. **Backend — TB-BE-1:** require SUPER_ADMIN on `database/upload` and `general/changeLog`.

### B.2 Database upload is a silent, non-atomic upsert; no follow-up recalculation — *Data integrity, High*
- Each fuel row is its own statement with its exception swallowed, so a workbook that is half-parseable updates half the database and still answers `200 "success"`; reader ranges and sheet names are hard-coded (a different layout silently loads wrong or no data); ids are `max(id)+1` (race), `database_type` ids are literals; "Natural gas4"-style footnote suffixes are special-cased by name.
- Calculations already stored keep the **old** factors until a recalculation. Angular *intends* to offer one — it sets `isChangesDetected = false` and then calls `recalculatePopup()`, which therefore never shows (dead call).
- **React:** body status checked (success only on 200); the dialog tells the user that existing fuels are overwritten, new ones added, and that a recalculation is needed. Behaviour otherwise as Angular (**no** automatic prompt — parity). **Later — TB-FE-1:** flag "changes detected" after a successful upload so leaving the page offers the recalculation. **Backend — TB-BE-2:** validate the workbook layout first, apply in one transaction, return a row-level report, reject on any error.

### B.3 Database keys: misspelled, one offered key missing, `.xls` accepted but unreadable — *Contract / UX, Low–Medium*
- `DEFRA_Statioanry` is the key the backend compares against — the typo is part of the contract. `EPA_Mobile` exists server-side but is not in the UI list. The file picker accepts `.xls` but the reader is XSSF only, so an old-format file fails.
- **React:** keeps the exact keys (commented in the code) with readable labels ("DEFRA Stationary"); the picker accepts `.xlsx` only. `EPA_Mobile` is **not** added (parity). **Later — TB-FE-2:** add it if the product wants it.

### B.4 A failed help-document request is invisible — *UX, Low*
- Angular only logs the error; a missing `Help_Manual.pdf` (HTTP 500) leaves the user clicking a menu item that does nothing. The Blob URL it creates is also never revoked.
- **React (deviation D-2):** loading state, an error message with Retry, and the Blob URL is revoked on close. **Backend — TB-BE-3:** return 404 with a message instead of a 500; stream the file instead of loading it into memory.

### B.5 Change-log export is unbounded — *Performance / disclosure, Medium*
- The workbook is built in memory from whole audit tables with no date range or row limit, and contains user audit data. **React:** unchanged (download). **Backend — TB-BE-4:** date-range parameters, streaming (`SXSSFWorkbook`), SUPER_ADMIN check (TB-BE-1).

### B.6 Hover-to-open menu — *UX, Low*
- The overlay opens on `mouseenter` and closes on `mouseleave` with no keyboard or touch access, and flickers when the pointer leaves the icon. **React (D-1):** a click-to-open menu (keyboard and touch work, closes on selection / Escape / outside click).

### B.7 Home has no guard against losing work — *UX, Low*
- Home navigates immediately; unsaved row edits on the Scope 1/2 or Customize pages are lost (those pages never warned either). The pending-recalculation prompt does fire when leaving a page that flagged changes. **React:** same (parity). **Later — TB-FE-3:** an unsaved-edits guard (shared with `SC1-FE-7`).

### B.8 Minor — *Low*
- The date shown in Angular's bar is recomputed on every change detection (never "ticks" on its own but changes whenever anything re-renders); React shows the time the page was opened ("Last Updated"). Icons are PNGs (`quetion.png` — sic); the help panel's "Help Document" label has a decorative icon, the others none.

---

## C. Backend backlog

| ID | Priority | Item | Acceptance test |
|---|---|---|---|
| **TB-BE-1** | **High** | Role check (SUPER_ADMIN) on `POST /database/upload` and `GET general/changeLog` | a non-SUPER_ADMIN token → 403 |
| **TB-BE-2** | **High** | Database upload: validate layout, one transaction, row-level report, fail loudly; keys without typos (accept both) | a workbook with a bad row changes nothing and returns the error |
| **TB-BE-3** | Low | Help PDF: 404 + message when missing; stream instead of buffering | missing file → 404 JSON, not 500 |
| **TB-BE-4** | Medium | Change log: date range, streaming workbook | export of a year does not load the whole table in memory |

## D. Frontend work list (not implemented — needs approval)

| ID | Item | Related |
|---|---|---|
| **TB-FE-1** | After a successful database upload, offer a recalculation (`markChangesDetected()` + prompt on leave, or an immediate prompt) | B.2 |
| **TB-FE-2** | Offer `EPA_Mobile` if wanted | B.3 |
| **TB-FE-3** | Unsaved-edits guard before Home / navigation | B.7 |
| **TB-FE-4** | Show the current section title (Angular's breadcrumb) and the user name in the bar | A.1 |

## E. Decisions

| # | Decision | Status |
|---|---|---|
| E.1 | The placeholder **Messages (mail)** icon is **removed** and replaced by a **Home** icon that goes to the landing page (`ROUTES.LANDING`) from any page that uses the dashboard layout (the landing page itself has its own full-screen bar). | Taken (by instruction) |
| E.2 | The Help menu opens **on click**, not on hover; items and role rules are Angular's. | Taken |
| E.3 | "Change Log Summary" and "Update Database" appear only for **SUPER_ADMIN** (`hasUserManagementAccess`) — UI-only, as in Angular (B.1). | Taken |
| E.4 | `DialogHeader` (tinted icon tile + title + subtitle) was promoted from the Scope 1 folder to `src/components/common/DialogHeader` because the layout now uses it too. | Taken |

## F. React: what is implemented

### F.1 Files

| File | Purpose |
|---|---|
| `src/layouts/DashboardLayout/Header.jsx` | Header: Help (`HelpMenu`) · **Home** (replaces Messages) · Sign out |
| `src/layouts/DashboardLayout/help/HelpMenu.jsx` | The "?" button + click menu (Help Document / Change Log Summary / Update Database) and the dialogs |
| `…/help/PdfViewerDialog.jsx` | Help-manual viewer: fetch → iframe on a Blob URL; loading / error + Retry; Open in new tab; Download |
| `…/help/DatabaseUploadDialog.jsx` | Update Database: database + file → `POST database/upload`; warnings; "Please wait..." |
| `src/services/helpService.js` | `getHelpPdf`, `getChangeLog` (Blobs), `uploadDatabase` (checks body status) |
| `src/api/endpoints.js`, `src/utils/accessUtils.js` | `general.helpPdf`, `general.changeLog`, `database.upload`; `hasUserManagementAccess` |
| `src/components/common/DialogHeader/DialogHeader.jsx` | Shared dialog title row (moved from `pages/ghgSetup/scopeOne/components`) |

### F.2 Behaviour reproduced from Angular

Help menu items and their role rules; Help Document in a viewer dialog with a Close button; change-log download named `change_log.xlsx`; the four database options with Angular's backend keys; the two validation messages ("Please select a Database!" / "Please select a Database File!"); success / failure toasts; "Please wait..." during upload; Home → landing page.

### F.3 Deviations from Angular (complete list)

| # | Deviation | Why |
|---|---|---|
| **D-1** | Click-to-open menu instead of hover | B.6 |
| **D-2** | PDF viewer has a loading state, error + Retry, Blob-URL cleanup, "Open in new tab" and "Download" (viewer is 70 vh instead of 600 px) | B.4 |
| **D-3** | Upload succeeds only when the response body `status` is 200 (Angular did too); the file picker accepts `.xlsx` only; readable database labels with Angular's keys | B.3 |
| **D-4** | A change-log download failure shows an error toast (Angular: silent) | UX |
| **D-5** | The dialog explains that existing fuels are overwritten / new ones added and that a recalculation is needed | B.2 |
| **D-6** | Messages icon removed, Home added | E.1 |

### F.4 Not ported

Angular's dead `recalculatePopup()` call after a database upload (B.2); the breadcrumb title and user name in the bar (D: TB-FE-4).

## G. Status & verification

| Item | State |
|---|---|
| Help menu (3 items, role rules), PDF viewer, change-log download, database upload dialog | Done |
| Messages → Home | Done |
| `npm run build` / ESLint / Prettier on new and changed files | Pass / clean |
| **Browser test against a live backend** (PDF opens inline in the dialog and downloads; as SUPER_ADMIN the change log downloads and the upload works with a real workbook, as a normal user only "Help Document" is listed; Home from several pages; missing PDF → error + Retry) | **Not done — must be done before release** |

Suggested manual checks: (1) click "?" → menu; "Help Document" shows the manual in the dialog, "Download" saves `Help_Manual.pdf`; (2) log in as a non-SUPER_ADMIN → only "Help Document"; (3) as SUPER_ADMIN → "Change Log Summary" downloads `change_log.xlsx`; (4) "Update Database" → Upload with nothing chosen → the two warnings; with a real workbook → "Database successfully uploaded"; (5) the Home icon from Scope 1, Customize and the dashboard goes to the landing page (and after saving on Scope 1, the recalculation prompt appears); (6) stop the backend / remove the PDF → "Could not load the help document." + Retry.
