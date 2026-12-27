// 1) إعدادات النظام الموحدة (يقابل const struct في C++ — عدّله لأي معهد خلال دقيقة)
const CONFIG = Object.freeze({
  systemName: "نظام إدارة طلاب المعهد",
  subtitle: "متابعة التسجيل والرسوم — سريع ويعمل ببياناتك محلياً بدون اشتراكات",
  currency: "ر.ي",
  backupReminderDays: 7,
  brandOwner: "Akram Anwar Al-Habashi",
  storageKey: "akram_institute_students_v1",
  lastBackupKey: "akram_institute_last_backup_v1"
});

// 2) حالة النظام
let students = [];
let searchQuery = "";
let statusFilter = "all";
let courseFilter = "all";
let backupBannerDismissed = false;

function getTodayLocalISO() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function isValidISODate(str) {
  if (typeof str !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(str)) return false;
  const [y, m, d] = str.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
}

function formatMoney(amount) {
  return `${Number(amount || 0).toLocaleString("en-US")} ${CONFIG.currency}`;
}

function showStatus(message, isError = false) {
  const el = document.getElementById("status-message");
  el.textContent = message;
  el.style.color = isError ? "var(--color-danger)" : "var(--color-success)";
}

// 3) التحقق الصارم من السجلات (لا يغيّر مبالغ الدفع بصمت ويرفض التواريخ الوهمية)
function sanitizeStudent(raw, index = 0) {
  if (!raw || typeof raw !== "object") return null;

  const name = typeof raw.name === "string" ? raw.name.trim() : "";
  const phone = typeof raw.phone === "string" ? raw.phone.trim() : "";
  const course = typeof raw.course === "string" ? raw.course.trim() : "";
  const fee = Number(raw.fee);
  const paid = Number(raw.paid);

  if (
    !name ||
    !course ||
    !Number.isFinite(fee) ||
    fee < 0 ||
    !Number.isFinite(paid) ||
    paid < 0 ||
    paid > fee
  ) {
    return null;
  }

  const date = isValidISODate(raw.date) ? raw.date : getTodayLocalISO();

  return {
    id: typeof raw.id === "string" && raw.id.trim() ? raw.id : `stu-${Date.now()}-${index}`,
    name,
    phone: phone || "—",
    course,
    fee,
    paid,
    date
  };
}

function sanitizeStudentsList(rawList) {
  if (!Array.isArray(rawList)) return null;
  const valid = [];
  const seenIds = new Set();
  let rejectedCount = 0;

  for (let i = 0; i < rawList.length; i++) {
    const item = sanitizeStudent(rawList[i], i);
    if (!item || seenIds.has(item.id)) {
      rejectedCount += 1;
      continue;
    }
    seenIds.add(item.id);
    valid.push(item);
  }
  return { valid, rejectedCount };
}

// 4) التخزين المحلي المحمي والتذكير الدوري بالنسخ الاحتياطي
function loadStudents() {
  try {
    const raw = localStorage.getItem(CONFIG.storageKey);
    if (!raw) return [];
    const result = sanitizeStudentsList(JSON.parse(raw));
    return result ? result.valid : [];
  } catch (err) {
    console.error("فشل قراءة سجل الطلاب:", err);
    return [];
  }
}

function saveStudents() {
  try {
    localStorage.setItem(CONFIG.storageKey, JSON.stringify(students));
    return true;
  } catch (err) {
    console.error("فشل حفظ سجل الطلاب:", err);
    return false;
  }
}

function recordBackupTimestamp() {
  try {
    localStorage.setItem(CONFIG.lastBackupKey, String(Date.now()));
  } catch (err) {
    console.error("فشل حفظ وقت النسخ الاحتياطي:", err);
  }
}

function checkBackupReminder() {
  const banner = document.getElementById("backup-banner");
  const textEl = document.getElementById("backup-banner-text");

  if (backupBannerDismissed || students.length === 0) {
    banner.hidden = true;
    return;
  }

  let lastRaw = null;
  try {
    lastRaw = localStorage.getItem(CONFIG.lastBackupKey);
  } catch (err) {
    console.error("تعذر قراءة تاريخ آخر نسخة احتياطية:", err);
    banner.hidden = true;
    return;
  }

  if (!lastRaw) {
    textEl.textContent =
      "تذكير وقائي: لديك سجلات محفوظة محلياً ولم تأخذ نسخة احتياطية بعد. احفظ نسخة JSON على جهازك لحماية بياناتك.";
    banner.hidden = false;
    return;
  }

  const daysPassed = Math.floor((Date.now() - Number(lastRaw)) / (1000 * 60 * 60 * 24));
  if (daysPassed >= CONFIG.backupReminderDays) {
    textEl.textContent = `تذكير دوري: مرّ ${daysPassed} يوماً منذ آخر نسخة احتياطية. يُنصح بحفظ نسخة JSON الآن.`;
    banner.hidden = false;
  } else {
    banner.hidden = true;
  }
}

// 5) حساب الإحصاءات والفلترة (منطق نقي)
function calculateKpis(list) {
  let fullyPaid = 0;
  let totalPaid = 0;
  let totalRemaining = 0;

  for (let i = 0; i < list.length; i++) {
    const remaining = Math.max(0, list[i].fee - list[i].paid);
    if (remaining === 0) fullyPaid += 1;
    totalPaid += list[i].paid;
    totalRemaining += remaining;
  }

  return { totalStudents: list.length, fullyPaid, totalPaid, totalRemaining };
}

function getFilteredStudents() {
  const q = searchQuery.trim().toLowerCase();
  return students.filter((s) => {
    const remaining = Math.max(0, s.fee - s.paid);
    const matchesSearch =
      !q || s.name.toLowerCase().includes(q) || s.phone.toLowerCase().includes(q);
    const matchesStatus =
      statusFilter === "all" ||
      (statusFilter === "paid" && remaining === 0) ||
      (statusFilter === "partial" && remaining > 0);
    const matchesCourse = courseFilter === "all" || s.course === courseFilter;
    return matchesSearch && matchesStatus && matchesCourse;
  });
}

// 6) العرض الآمن في الواجهة عبر textContent
function renderSystemIdentity() {
  document.title = CONFIG.systemName;
  document.getElementById("system-name").textContent = CONFIG.systemName;
  document.getElementById("system-subtitle").textContent = CONFIG.subtitle;
  document.getElementById("footer-text").textContent = `© ${new Date().getFullYear()} ${CONFIG.brandOwner}`;
}

function renderCourseFilterOptions() {
  const select = document.getElementById("course-filter");
  const current = courseFilter;
  select.textContent = "";

  const allOpt = document.createElement("option");
  allOpt.value = "all";
  allOpt.textContent = "كل الدورات";
  select.appendChild(allOpt);

  const uniqueCourses = [...new Set(students.map((s) => s.course))];
  uniqueCourses.forEach((course) => {
    const opt = document.createElement("option");
    opt.value = course;
    opt.textContent = course;
    select.appendChild(opt);
  });

  select.value = uniqueCourses.includes(current) ? current : "all";
  courseFilter = select.value;
}

function renderKpis() {
  const kpis = calculateKpis(students);
  document.getElementById("kpi-total-students").textContent = String(kpis.totalStudents);
  document.getElementById("kpi-fully-paid").textContent = String(kpis.fullyPaid);
  document.getElementById("kpi-total-paid").textContent = formatMoney(kpis.totalPaid);
  document.getElementById("kpi-total-remaining").textContent = formatMoney(kpis.totalRemaining);
}

function renderStudentsTable() {
  const tbody = document.getElementById("students-tbody");
  tbody.textContent = "";

  const list = getFilteredStudents();
  if (list.length === 0) {
    const tr = document.createElement("tr");
    tr.className = "empty-row";
    const td = document.createElement("td");
    td.colSpan = 7;
    td.textContent =
      students.length === 0
        ? "لا توجد سجلات طلاب بعد. أضف أول طالب من النموذج."
        : "لا توجد نتائج مطابقة للبحث أو الفلتر الحالي.";
    tr.appendChild(td);
    tbody.appendChild(tr);
    return;
  }

  list.forEach((student) => {
    const tr = document.createElement("tr");
    const remaining = Math.max(0, student.fee - student.paid);
    const isPaid = remaining === 0;

    const nameTd = document.createElement("td");
    const nameStrong = document.createElement("strong");
    nameStrong.textContent = student.name;
    const sub = document.createElement("span");
    sub.className = "student-sub";
    sub.textContent = `${student.phone} | ${student.date}`;
    nameTd.append(nameStrong, sub);

    const courseTd = document.createElement("td");
    courseTd.textContent = student.course;

    const feeTd = document.createElement("td");
    feeTd.textContent = formatMoney(student.fee);

    const paidTd = document.createElement("td");
    paidTd.textContent = formatMoney(student.paid);

    const remTd = document.createElement("td");
    remTd.textContent = formatMoney(remaining);

    const statusTd = document.createElement("td");
    const badge = document.createElement("span");
    badge.className = isPaid ? "badge badge-paid" : "badge badge-partial";
    badge.textContent = isPaid ? "مسدد بالكامل" : "متبقي رسوم";
    statusTd.appendChild(badge);

    const actionsTd = document.createElement("td");
    const actionsWrap = document.createElement("div");
    actionsWrap.className = "row-actions";

    const editBtn = document.createElement("button");
    editBtn.type = "button";
    editBtn.className = "btn btn-edit";
    editBtn.textContent = "تعديل";
    editBtn.dataset.action = "edit";
    editBtn.dataset.studentId = student.id;

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "btn btn-delete";
    delBtn.textContent = "حذف";
    delBtn.dataset.action = "delete";
    delBtn.dataset.studentId = student.id;

    actionsWrap.append(editBtn, delBtn);
    actionsTd.appendChild(actionsWrap);

    tr.append(nameTd, courseTd, feeTd, paidTd, remTd, statusTd, actionsTd);
    tbody.appendChild(tr);
  });
}

function renderAll() {
  renderCourseFilterOptions();
  renderKpis();
  renderStudentsTable();
  checkBackupReminder();
}

// 7) عمليات CRUD
function resetFormMode() {
  const form = document.getElementById("student-form");
  form.reset();
  document.getElementById("student-id").value = "";
  document.getElementById("student-date").value = getTodayLocalISO();
  document.getElementById("form-heading").textContent = "تسجيل طالب جديد";
  document.getElementById("btn-submit").textContent = "حفظ الطالب";
  document.getElementById("btn-cancel-edit").hidden = true;
}

function startEditStudent(studentId) {
  const student = students.find((s) => s.id === studentId);
  if (!student) return;

  document.getElementById("student-id").value = student.id;
  document.getElementById("student-name").value = student.name;
  document.getElementById("student-phone").value = student.phone === "—" ? "" : student.phone;

  const courseSelect = document.getElementById("student-course");
  const hasOption = Array.from(courseSelect.options).some((o) => o.value === student.course);
  if (!hasOption) {
    const opt = document.createElement("option");
    opt.value = student.course;
    opt.textContent = student.course;
    courseSelect.appendChild(opt);
  }
  courseSelect.value = student.course;

  document.getElementById("student-fee").value = String(student.fee);
  document.getElementById("student-paid").value = String(student.paid);
  document.getElementById("student-date").value = student.date;

  document.getElementById("form-heading").textContent = "تعديل بيانات الطالب";
  document.getElementById("btn-submit").textContent = "تحديث البيانات";
  document.getElementById("btn-cancel-edit").hidden = false;
  document.getElementById("student-name").focus();
}

function deleteStudent(studentId) {
  const target = students.find((s) => s.id === studentId);
  if (!target) return;
  if (!confirm(`هل تريد حذف سجل الطالب "${target.name}" نهائياً؟`)) return;

  students = students.filter((s) => s.id !== studentId);
  if (document.getElementById("student-id").value === studentId) {
    resetFormMode();
  }
  const saved = saveStudents();
  renderAll();
  showStatus(
    saved ? "تم حذف سجل الطالب." : "تم الحذف مؤقتاً، لكن تعذر الحفظ في المتصفح.",
    !saved
  );
}

// 8) تصدير Excel CSV (مع BOM للعربية وحماية صيغ Excel) و JSON
function escapeCsvCell(value) {
  let str = String(value ?? "");
  if (/^[=+\-@]/.test(str)) {
    str = `'${str}`;
  }
  return `"${str.replace(/"/g, '""')}"`;
}

function downloadFile(content, filename, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function exportCsv() {
  if (students.length === 0) {
    showStatus("لا توجد بيانات لتصديرها إلى Excel.", true);
    return;
  }

  const headers = ["الاسم", "الهاتف", "الدورة", "الرسوم", "المدفوع", "المتبقي", "الحالة", "تاريخ التسجيل"];
  const rows = students.map((s) => {
    const remaining = Math.max(0, s.fee - s.paid);
    const status = remaining === 0 ? "مسدد بالكامل" : "متبقي رسوم";
    return [s.name, s.phone, s.course, s.fee, s.paid, remaining, status, s.date]
      .map(escapeCsvCell)
      .join(",");
  });

  const csvContent = `\uFEFF${headers.map(escapeCsvCell).join(",")}\n${rows.join("\n")}`;
  downloadFile(csvContent, `students-${getTodayLocalISO()}.csv`, "text/csv;charset=utf-8");
  showStatus("تم تصدير ملف Excel (CSV) بنجاح.");
}

function exportJson() {
  if (students.length === 0) {
    showStatus("لا توجد بيانات لحفظها في نسخة احتياطية.", true);
    return;
  }
  const jsonContent = JSON.stringify(students, null, 2);
  downloadFile(jsonContent, `institute-backup-${getTodayLocalISO()}.json`, "application/json;charset=utf-8");
  recordBackupTimestamp();
  checkBackupReminder();
  showStatus("تم حفظ النسخة الاحتياطية JSON وتحديث تاريخ النسخ.");
}

function importJson(file) {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (event) => {
    try {
      const result = sanitizeStudentsList(JSON.parse(event.target.result));
      if (!result) {
        showStatus("ملف JSON غير صالح — يجب أن يحتوي على قائمة طلاب.", true);
        return;
      }
      if (students.length > 0) {
        const ok = confirm(
          `سيتم استبدال السجلات الحالية (${students.length}) بالملف المستورد (${result.valid.length} سجل صالح). هل تريد المتابعة؟`
        );
        if (!ok) return;
      }

      students = result.valid;
      const saved = saveStudents();
      resetFormMode();
      renderAll();

      if (!saved) {
        showStatus("تم تحميل السجلات مؤقتاً، لكن تعذر حفظها في المتصفح.", true);
        return;
      }
      const rejectedNote = result.rejectedCount > 0 ? ` (تم تجاهل ${result.rejectedCount} سجل غير صالح)` : "";
      showStatus(`تم استيراد ${result.valid.length} سجل بنجاح${rejectedNote}.`);
    } catch (err) {
      console.error("خطأ في استيراد JSON:", err);
      showStatus("تعذر قراءة الملف — تأكد أنه ملف JSON صحيح.", true);
    }
  };
  reader.readAsText(file);
}

// 9) ربط الأحداث ونقطة البداية (تشبه main() في C++)
function bindEvents() {
  document.getElementById("student-form").addEventListener("submit", (event) => {
    event.preventDefault();

    const editId = document.getElementById("student-id").value;
    const fee = Number(document.getElementById("student-fee").value);
    const paid = Number(document.getElementById("student-paid").value);
    const dateVal = document.getElementById("student-date").value;

    if (!Number.isFinite(fee) || fee < 0 || !Number.isFinite(paid) || paid < 0) {
      showStatus("أدخل أرقاماً صالحة للرسوم والمدفوع.", true);
      return;
    }

    if (paid > fee) {
      showStatus("لا يمكن أن يكون المبلغ المدفوع أكبر من الرسوم الكلية.", true);
      return;
    }

    if (!isValidISODate(dateVal)) {
      showStatus("أدخل تاريخ تسجيل صحيح.", true);
      return;
    }

    const record = sanitizeStudent({
      id: editId || `stu-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`,
      name: document.getElementById("student-name").value,
      phone: document.getElementById("student-phone").value,
      course: document.getElementById("student-course").value,
      fee,
      paid,
      date: dateVal
    });

    if (!record) {
      showStatus("تأكد من إكمال جميع الحقول بشكل صحيح.", true);
      return;
    }

    if (editId) {
      const idx = students.findIndex((s) => s.id === editId);
      if (idx !== -1) students[idx] = record;
    } else {
      students.unshift(record);
    }

    const saved = saveStudents();
    resetFormMode();
    renderAll();

    if (!saved) {
      showStatus("تمت الإضافة مؤقتاً، لكن تعذر الحفظ في المتصفح (تحقق من مساحة التخزين).", true);
      return;
    }
    showStatus(editId ? "تم تحديث بيانات الطالب بنجاح." : "تم تسجيل الطالب بنجاح.");
  });

  document.getElementById("btn-cancel-edit").addEventListener("click", resetFormMode);

  document.getElementById("students-tbody").addEventListener("click", (event) => {
    const btn = event.target.closest("button[data-action]");
    if (!btn) return;
    if (btn.dataset.action === "edit") startEditStudent(btn.dataset.studentId);
    if (btn.dataset.action === "delete") deleteStudent(btn.dataset.studentId);
  });

  document.getElementById("search-input").addEventListener("input", (event) => {
    searchQuery = event.target.value;
    renderStudentsTable();
  });

  document.getElementById("status-filter").addEventListener("change", (event) => {
    statusFilter = event.target.value;
    renderStudentsTable();
  });

  document.getElementById("course-filter").addEventListener("change", (event) => {
    courseFilter = event.target.value;
    renderStudentsTable();
  });

  document.getElementById("btn-export-csv").addEventListener("click", exportCsv);
  document.getElementById("btn-export-json").addEventListener("click", exportJson);
  document.getElementById("btn-banner-backup").addEventListener("click", exportJson);

  document.getElementById("btn-banner-dismiss").addEventListener("click", () => {
    backupBannerDismissed = true;
    checkBackupReminder();
  });

  document.getElementById("input-import-json").addEventListener("change", (event) => {
    importJson(event.target.files[0]);
    event.target.value = "";
  });
}

function initApp() {
  students = loadStudents();
  renderSystemIdentity();
  resetFormMode();
  renderAll();
  bindEvents();
}

document.addEventListener("DOMContentLoaded", initApp);