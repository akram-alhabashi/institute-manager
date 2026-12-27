# Institute Student Manager | نظام إدارة طلاب المعهد

A fast, lightweight, single-device web management system for training institutes and small academies to track student enrollments, course fees, payments, and remaining balances — with zero monthly subscriptions.

> **بالعربية:** نظام إدارة خفيف وسريع للمعاهد والمراكز التدريبية لمتابعة تسجيل الطلاب والرسوم والمدفوعات والمتبقي، يعمل ببيانات محلية بدون اشتراكات شهرية، مع تصدير Excel (`CSV`) ونسخ احتياطي `JSON` وتذكير دوري بحفظ البيانات.

---

## Live Demo | المعاينة الحية

- **Live App:** [https://institute-manager-ashen.vercel.app](https://institute-manager-ashen.vercel.app)

---

## Key Features | أبرز المميزات

- **Full CRUD Operations:** Add, view, edit in-place, and delete student records with instant KPI updates (total students, fully paid count, total collected, and total remaining).
- **Live Search & Dual Filters:** Search by student name or phone, and filter by payment status (`مسدد بالكامل` / `متبقي رسوم`) or course.
- **Data Integrity & Validation:** Validates real calendar dates (`isValidISODate`), prevents over-payment (`paid <= fee`), confirms before overwriting existing records on import, and reports accepted/rejected counts.
- **Excel CSV & JSON Backups + Periodic Reminder:** Exports Arabic-ready Excel `.csv` files (`UTF-8 BOM` + formula-injection protection), exports/imports validated `.json` backups, and displays a periodic backup reminder banner inside the UI.

---

## Scope & Cloud Upgrade Path | نطاق الاستخدام والترقية السحابية

- **Single-Device Mode (Included):** Stores records locally in browser `LocalStorage` (unencrypted on the local browser) with manual `JSON` backups — ideal for single-reception or single-PC institute desks.
- **Multi-Staff / Cloud Sync (Upgrade):** For multi-device sync, staff login roles, or encrypted cloud storage, the architecture upgrades cleanly to **Supabase** or **Firebase**.

---

## Tech Stack | التقنيات المستخدمة

- `HTML5` (Semantic RTL layout & accessible form controls)
- `CSS3` (Mobile-First Grid, `100dvh`, `40×40px` touch targets, responsive KPI cards & scrollable tables)
- `Vanilla JavaScript` (Modular CRUD functions, DOM-safe `textContent`, protected `LocalStorage`, CSV/JSON export & validated import)