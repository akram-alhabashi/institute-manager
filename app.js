// كائن الإعدادات الموحد والمقفل (يقابل const struct في C++)
const CONFIG = Object.freeze({
  appName: "قالب الويب القياسي",
  subtitle: "تطبيق ويب سريع وخفيف مهيأ للجوال أولاً",
  brandOwner: "Akram Anwar Al-Habashi",
  currency: "ريال",
  whatsappNumber: ""
});

// دالة عرض الهوية من الإعدادات داخل الصفحة
function renderAppIdentity() {
  document.title = CONFIG.appName;
  const titleEl = document.getElementById("app-title");
  const subtitleEl = document.getElementById("app-subtitle");
  const footerEl = document.getElementById("footer-text");

  if (titleEl) titleEl.textContent = CONFIG.appName;
  if (subtitleEl) subtitleEl.textContent = CONFIG.subtitle;
  if (footerEl) {
    footerEl.textContent = `© ${new Date().getFullYear()} ${CONFIG.brandOwner}`;
  }
}

// نقطة البداية (تشبه دالة main() في C++)
function initApp() {
  renderAppIdentity();
}

document.addEventListener("DOMContentLoaded", initApp);