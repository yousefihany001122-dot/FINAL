// نظام الفواتير - كل حاجة في الصفحة دي
// "قاعدة البيانات" هنا هي localStorage في المتصفح

var items = []; // المنتجات اللي في الفاتورة الحالية
var currentInvoice = null; // آخر فاتورة اتعملت
var itemRowCount = 0;

// إضافة سطر منتج جديد في الفورم
function addItemRow() {
  itemRowCount++;
  var row = document.createElement("div");
  row.className = "item-row";
  row.id = "row-" + itemRowCount;
  row.innerHTML =
    "<input type='text' class='p-name' placeholder='اسم المنتج'>" +
    "<input type='number' class='p-price' placeholder='سعر البيع' min='0'>" +
    "<input type='number' class='p-cost' placeholder='التكلفة' min='0'>" +
    "<input type='number' class='p-qty' placeholder='العدد' min='1'>" +
    "<button type='button' class='remove-item' onclick='removeRow(" + itemRowCount + ")'>×</button>";
  document.getElementById("items").appendChild(row);
  var inputs = row.querySelectorAll("input");
  for (var i = 0; i < inputs.length; i++) {
    inputs[i].addEventListener("input", updateTotals);
  }
}

// حذف سطر منتج
function removeRow(id) {
  var row = document.getElementById("row-" + id);
  if (row) row.remove();
  updateTotals();
}

// قراءة المنتجات من الفورم
function readItems() {
  var rows = document.querySelectorAll(".item-row");
  var list = [];
  for (var i = 0; i < rows.length; i++) {
    var name = rows[i].querySelector(".p-name").value.trim();
    var price = parseFloat(rows[i].querySelector(".p-price").value) || 0;
    var cost = parseFloat(rows[i].querySelector(".p-cost").value) || 0;
    var qty = parseInt(rows[i].querySelector(".p-qty").value) || 0;
    if (name && qty > 0) {
      list.push({ name: name, price: price, cost: cost, qty: qty });
    }
  }
  return list;
}

// حساب الإجمالي والربح وعرضهم
function updateTotals() {
  var list = readItems();
  var total = 0;
  var profit = 0;
  for (var i = 0; i < list.length; i++) {
    total += list[i].price * list[i].qty;
    profit += (list[i].price - list[i].cost) * list[i].qty;
  }
  document.getElementById("live-total").textContent = "الإجمالي: " + total + " جنيه";
  document.getElementById("live-profit").textContent = "الربح: " + profit + " جنيه";
  return { list: list, total: total, profit: profit };
}

// تحميل الفواتير المتخزنة
function loadInvoices() {
  var saved = localStorage.getItem("invoices");
  return saved ? JSON.parse(saved) : [];
}

// حفظ الفواتير
function saveInvoices(invoices) {
  localStorage.setItem("invoices", JSON.stringify(invoices));
}

// رسالة تنبيه صغيرة
function showToast(msg) {
  var toast = document.getElementById("toast");
  toast.textContent = msg;
  toast.classList.add("show");
  setTimeout(function () {
    toast.classList.remove("show");
  }, 2500);
}// إصدار الفاتورة
function issueInvoice() {
  var error = document.getElementById("form-error");
  error.textContent = "";

  var custName = document.getElementById("cust-name").value.trim();
  var custPhone = document.getElementById("cust-phone").value.trim();
  var seller = document.getElementById("seller").value;
  var data = updateTotals();

  if (!custName) {
    error.textContent = "اكتب اسم العميل";
    return;
  }
  if (!/^01[0-9]{9}$/.test(custPhone)) {
    error.textContent = "اكتب رقم واتساب صحيح من 11 رقم ويبدأ بـ 01";
    return;
  }
  if (!seller) {
    error.textContent = "اختار البائع";
    return;
  }
  if (data.list.length === 0) {
    error.textContent = "أضف منتج واحد على الأقل باسم وعدد";
    return;
  }

  var invoices = loadInvoices();
  var invoice = {
    id: invoices.length + 1,
    date: new Date().toISOString(),
    customer: custName,
    phone: custPhone,
    seller: seller,
    items: data.list,
    total: data.total,
    profit: data.profit
  };
  invoices.push(invoice);
  saveInvoices(invoices);
  currentInvoice = invoice;

  renderInvoice(invoice);
  renderReports();
  showToast("اتعملت الفاتورة رقم " + invoice.id);
}

// عرض الفاتورة على الشاشة
function renderInvoice(invoice) {
  var dateStr = new Date(invoice.date).toLocaleString("ar-EG");
  var html = "<h3>فاتورة رقم " + invoice.id + "</h3>" +
    "<p>العميل: " + invoice.customer + " · " + invoice.phone + "</p>" +
    "<p>البائع: " + invoice.seller + " · " + dateStr + "</p>" +
    "<table><tr><th>المنتج</th><th>العدد</th><th>السعر</th><th>القيمة</th></tr>";
  for (var i = 0; i < invoice.items.length; i++) {
    var it = invoice.items[i];
    html += "<tr><td>" + it.name + "</td><td>" + it.qty + "</td><td>" + it.price + "</td><td>" + (it.qty * it.price) + "</td></tr>";
  }
  html += "</table><p class='invoice-total-line'>الإجمالي: " + invoice.total + " جنيه</p>";
  document.getElementById("invoice-card").innerHTML = html;

  document.getElementById("new-invoice").classList.add("hidden");
  document.getElementById("invoice-view").classList.remove("hidden");
  document.getElementById("invoice-view").scrollIntoView({ behavior: "smooth" });
}

// نص الفاتورة للواتساب
function invoiceText(invoice) {
  var lines = ["فاتورة رقم " + invoice.id, "العميل: " + invoice.customer, "البائع: " + invoice.seller, "----------------"];
  for (var i = 0; i < invoice.items.length; i++) {
    var it = invoice.items[i];
    lines.push(it.name + " × " + it.qty + " = " + (it.qty * it.price) + " جنيه");
  }
  lines.push("----------------");
  lines.push("الإجمالي: " + invoice.total + " جنيه");
  lines.push("شكرا لتعاملكم معنا");
  return lines.join("\n");
}

// إرسال الفاتورة على واتساب
function sendWhatsApp() {
  if (!currentInvoice) return;
  var phone = "2" + currentInvoice.phone;
  var text = encodeURIComponent(invoiceText(currentInvoice));
  window.open("https://wa.me/" + phone + "?text=" + text, "_blank");
}// تحميل الفاتورة كصورة PNG
function downloadPng() {
  if (!currentInvoice) return;
  var invoice = currentInvoice;
  var canvas = document.createElement("canvas");
  var width = 600;
  var lineH = 38;
  var height = 320 + invoice.items.length * lineH;
  canvas.width = width;
  canvas.height = height;
  var ctx = canvas.getContext("2d");

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, width, height);
  ctx.direction = "rtl";
  ctx.textAlign = "right";
  var x = width - 30;
  var y = 55;

  ctx.fillStyle = "#6d28d9";
  ctx.font = "bold 28px Tahoma";
  ctx.fillText("فاتورة رقم " + invoice.id, x, y);
  y += 45;

  ctx.fillStyle = "#5a5a6a";
  ctx.font = "18px Tahoma";
  ctx.fillText("العميل: " + invoice.customer + " · " + invoice.phone, x, y);
  y += 30;
  ctx.fillText("البائع: " + invoice.seller + " · " + new Date(invoice.date).toLocaleString("ar-EG"), x, y);
  y += 25;

  ctx.strokeStyle = "#9333ea";
  ctx.beginPath();
  ctx.moveTo(30, y);
  ctx.lineTo(width - 30, y);
  ctx.stroke();
  y += 35;

  ctx.fillStyle = "#1e1e28";
  ctx.font = "18px Tahoma";
  for (var i = 0; i < invoice.items.length; i++) {
    var it = invoice.items[i];
    ctx.fillText(it.name + " × " + it.qty, x, y);
    ctx.textAlign = "left";
    ctx.fillText((it.qty * it.price) + " جنيه", 30, y);
    ctx.textAlign = "right";
    y += lineH;
  }

  y += 10;
  ctx.strokeStyle = "#e2e2ec";
  ctx.beginPath();
  ctx.moveTo(30, y);
  ctx.lineTo(width - 30, y);
  ctx.stroke();
  y += 40;

  ctx.fillStyle = "#9333ea";
  ctx.font = "bold 24px Tahoma";
  ctx.fillText("الإجمالي: " + invoice.total + " جنيه", x, y);
  y += 45;
  ctx.fillStyle = "#5a5a6a";
  ctx.font = "16px Tahoma";
  ctx.fillText("شكرا لتعاملكم معنا", x, y);

  var link = document.createElement("a");
  link.download = "فاتورة-" + invoice.id + ".png";
  link.href = canvas.toDataURL("image/png");
  link.click();
}

// فاتورة جديدة
function resetForm() {
  document.getElementById("cust-name").value = "";
  document.getElementById("cust-phone").value = "";
  document.getElementById("seller").value = "";
  document.getElementById("items").innerHTML = "";
  addItemRow();
  updateTotals();
  document.getElementById("invoice-view").classList.add("hidden");
  document.getElementById("new-invoice").classList.remove("hidden");
  window.scrollTo({ top: 0, behavior: "smooth" });
}// عرض التقارير وسجل الفواتير
function renderReports() {
  var invoices = loadInvoices();
  var now = new Date();
  var today = now.toDateString();
  var month = now.getFullYear() + "-" + now.getMonth();

  var salesToday = 0, profitToday = 0, salesMonth = 0, profitMonth = 0;
  for (var i = 0; i < invoices.length; i++) {
    var d = new Date(invoices[i].date);
    if (d.getFullYear() + "-" + d.getMonth() === month) {
      salesMonth += invoices[i].total;
      profitMonth += invoices[i].profit;
      if (d.toDateString() === today) {
        salesToday += invoices[i].total;
        profitToday += invoices[i].profit;
      }
    }
  }

  document.getElementById("sales-today").textContent = salesToday + " جنيه";
  document.getElementById("profit-today").textContent = profitToday + " جنيه";
  document.getElementById("sales-month").textContent = salesMonth + " جنيه";
  document.getElementById("profit-month").textContent = profitMonth + " جنيه";

  var log = document.getElementById("invoice-log");
  if (invoices.length === 0) {
    log.innerHTML = "<p class='empty-msg'>مفيش فواتير لسه</p>";
    return;
  }
  var html = "";
  var start = Math.max(0, invoices.length - 10);
  for (var j = invoices.length - 1; j >= start; j--) {
    var inv = invoices[j];
    var dateStr = new Date(inv.date).toLocaleDateString("ar-EG");
    html += "<div class='log-row'><span>فاتورة " + inv.id + " · " + inv.customer + "</span><span>" + dateStr + "</span><b>" + inv.total + " جنيه</b></div>";
  }
  log.innerHTML = html;
}

// تشغيل
document.getElementById("add-item").addEventListener("click", addItemRow);
document.getElementById("issue-btn").addEventListener("click", issueInvoice);
document.getElementById("send-wa").addEventListener("click", sendWhatsApp);
document.getElementById("download-png").addEventListener("click", downloadPng);
document.getElementById("new-one").addEventListener("click", resetForm);

addItemRow();
updateTotals();
renderReports();

// تشغيل
document.getElementById("add-item").addEventListener("click", addItemRow);
document.getElementById("issue-btn").addEventListener("click", issueInvoice);
document.getElementById("send-wa").addEventListener("click", sendWhatsApp);
document.getElementById("download-png").addEventListener("click", downloadPng);
document.getElementById("new-one").addEventListener("click", resetForm);

addItemRow();
updateTotals();
renderReports();


// مسح فاتورة من السجل
function deleteInvoice(id) {
  if (!confirm("متأكد إنك عايز تمسح الفاتورة دي؟")) return;
  var invoices = loadInvoices();
  var kept = [];
  for (var i = 0; i < invoices.length; i++) {
    if (invoices[i].id != id) kept.push(invoices[i]);
  }
  saveInvoices(kept);
  renderReports();
  showToast("الفاتورة اتمسحت");
}// عرض التقارير وسجل الفواتير (مع زرار المسح)
function renderReports() {
  var invoices = loadInvoices();
  var now = new Date();
  var today = now.toDateString();
  var month = now.getFullYear() + "-" + now.getMonth();

  var salesToday = 0, profitToday = 0, salesMonth = 0, profitMonth = 0;
  for (var i = 0; i < invoices.length; i++) {
    var d = new Date(invoices[i].date);
    if (d.getFullYear() + "-" + d.getMonth() === month) {
      salesMonth += invoices[i].total;
      profitMonth += invoices[i].profit;
      if (d.toDateString() === today) {
        salesToday += invoices[i].total;
        profitToday += invoices[i].profit;
      }
    }
  }

  document.getElementById("sales-today").textContent = salesToday + " جنيه";
  document.getElementById("profit-today").textContent = profitToday + " جنيه";
  document.getElementById("sales-month").textContent = salesMonth + " جنيه";
  document.getElementById("profit-month").textContent = profitMonth + " جنيه";

  var log = document.getElementById("invoice-log");
  if (invoices.length === 0) {
    log.innerHTML = "<p class='empty-msg'>مفيش فواتير لسه</p>";
    return;
  }
  var html = "";
  var start = Math.max(0, invoices.length - 10);
  for (var j = invoices.length - 1; j >= start; j--) {
    var inv = invoices[j];
    var dateStr = new Date(inv.date).toLocaleDateString("ar-EG");
    html += "<div class='log-row'><span>فاتورة " + inv.id + " · " + inv.customer + "</span><span>" + dateStr + "</span><b>" + inv.total + " جنيه</b><button class='del-btn' data-del='" + inv.id + "' type='button'>مسح</button></div>";
  }
  log.innerHTML = html;
}

// تشغيل زرار المسح
document.getElementById("invoice-log").addEventListener("click", function (e) {
  var btn = e.target.closest("[data-del]");
  if (btn) deleteInvoice(btn.getAttribute("data-del"));
});
renderReports();


// قفل الموقع: باسورد واحد للموظف
var STAFF_PASSWORD = "0000"; // باسورد الموقع - غيّره زي ما تحب

// تعبئة التكلفة وسعر البيع لوحدهم من آخر فاتورة لنفس المنتج
function autofillFromHistory(row) {
  var name = row.querySelector(".p-name").value.trim();
  if (!name) return;
  var invoices = loadInvoices();
  for (var i = invoices.length - 1; i >= 0; i--) {
    var its = invoices[i].items;
    for (var j = 0; j < its.length; j++) {
      if (its[j].name === name) {
        row.querySelector(".p-cost").value = its[j].cost;
        var priceInput = row.querySelector(".p-price");
        if (!priceInput.value) priceInput.value = its[j].price;
        updateTotals();
        return;
      }
    }
  }
}
document.getElementById("items").addEventListener("change", function (e) {
  if (e.target.classList && e.target.classList.contains("p-name")) {
    autofillFromHistory(e.target.closest(".item-row"));
  }
});

// وضع الموظف: إخفاء التكلفة والأرباح وتقرير الواتساب
function applyStaffMode() {
  document.body.classList.add("staff-mode");
  var st = document.createElement("style");
  st.textContent = ".staff-mode .p-cost{display:none}.staff-mode #live-profit{display:none}.staff-mode #backup-btn{display:none}";
  document.head.appendChild(st);
  var cards = document.querySelectorAll(".report-card");
  for (var i = 0; i < cards.length; i++) {
    if (cards[i].querySelector("#profit-today") || cards[i].querySelector("#profit-month")) {
      cards[i].style.display = "none";
    }
  }
}(function () {
  var cover = document.createElement("div");
  cover.style.cssText = "position:fixed;top:0;left:0;right:0;bottom:0;background:#1a1a2e;display:flex;flex-direction:column;align-items:center;justify-content:center;z-index:99999;direction:rtl;";
  cover.innerHTML = '<h2 style="color:#fff;margin:0 0 16px;">الموقع مقفول</h2>' +
    '<input id="site-pass" type="password" placeholder="اكتب الباسورد" style="padding:12px;font-size:18px;border-radius:8px;border:none;text-align:center;width:220px;">' +
    '<button id="site-unlock" type="button" style="margin-top:12px;padding:10px 28px;font-size:16px;border:none;border-radius:8px;background:#27ae60;color:#fff;cursor:pointer;">دخول</button>' +
    '<p id="pass-error" style="color:#e74c3c;margin:10px 0 0;display:none;">الباسورد غلط، حاول تاني</p>';
  document.body.appendChild(cover);
  function tryUnlock() {
    var val = document.getElementById("site-pass").value;
    if (val === STAFF_PASSWORD) {
      cover.remove();
      applyStaffMode();
    } else {
      document.getElementById("pass-error").style.display = "block";
      document.getElementById("site-pass").value = "";
    }
  }
  document.getElementById("site-unlock").addEventListener("click", tryUnlock);
  document.getElementById("site-pass").addEventListener("keydown", function (e) {
    if (e.key === "Enter") tryUnlock();
  });
  document.getElementById("site-pass").focus();
})();

// إضافة سطر منتج جديد في الفورم
function addItemRow() {
  itemRowCount++;
  var row = document.createElement("div");
  row.className = "item-row";
  row.id = "row-" + itemRowCount;
  row.innerHTML =
    "<input type='text' class='p-name' placeholder='اسم المنتج'>" +
    "<input type='number' class='p-price' placeholder='سعر البيع' min='0'>" +
    "<input type='number' class='p-cost' placeholder='التكلفة' min='0'>" +
    "<input type='number' class='p-qty' placeholder='العدد' min='1'>" +
    "<button type='button' class='remove-item' onclick='removeRow(" + itemRowCount + ")'>×</button>";
  document.getElementById("items").appendChild(row);
  var inputs = row.querySelectorAll("input");
  for (var i = 0; i < inputs.length; i++) {
    inputs[i].addEventListener("input", updateTotals);
  }
}// الشيفت: الموظف يفتحه أول الشغل ويقفله في الآخر، والتقرير يروح لصاحب المحل واتساب
var OWNER_WHATSAPP = "201032183708"; // رقم واتساب صاحب المحل اللي يوصله التقرير

function getShiftStart() {
  var s = localStorage.getItem("shiftStart");
  return s ? new Date(s) : null;
}

function renderShiftBar() {
  var bar = document.getElementById("shift-bar");
  var start = getShiftStart();
  if (start) {
    bar.innerHTML = "<span>الشيفت مفتوح من " + start.toLocaleString("ar-EG") + "</span><button id='close-shift' type='button'>قفل الشيفت وإرسال التقرير</button>";
    document.getElementById("close-shift").addEventListener("click", closeShift);
  } else {
    bar.innerHTML = "<span>مفيش شيفت مفتوح</span><button id='open-shift' type='button'>فتح الشيفت</button>";
    document.getElementById("open-shift").addEventListener("click", openShift);
  }
}

function openShift() {
  localStorage.setItem("shiftStart", new Date().toISOString());
  renderShiftBar();
  showToast("الشيفت اتفتح، بالتوفيق");
}

function closeShift() {
  var start = getShiftStart();
  if (!start) return;
  if (!confirm("هيتقفل الشيفت ويتبعت تقريره واتساب لصاحب المحل. متأكد؟")) return;
  var end = new Date();
  var invoices = loadInvoices();
  var count = 0;
  var totalSales = 0;
  var byProduct = {};
  for (var i = 0; i < invoices.length; i++) {
    var inv = invoices[i];
    if (new Date(inv.date) < start) continue;
    count++;
    totalSales += inv.total;
    for (var j = 0; j < inv.items.length; j++) {
      var it = inv.items[j];
      if (!byProduct[it.name]) byProduct[it.name] = { qty: 0, sales: 0 };
      byProduct[it.name].qty += it.qty;
      byProduct[it.name].sales += it.qty * it.price;
    }
  }
  var lines = ["تقرير الشيفت", "من: " + start.toLocaleString("ar-EG"), "إلى: " + end.toLocaleString("ar-EG"), "----------------"];
  lines.push("عدد الفواتير: " + count);
  lines.push("إجمالي المبيعات: " + totalSales + " جنيه");
  lines.push("----------------");
  for (var name in byProduct) {
    lines.push(name + " × " + byProduct[name].qty + " = " + byProduct[name].sales + " جنيه");
  }
  window.open("https://wa.me/" + OWNER_WHATSAPP + "?text=" + encodeURIComponent(lines.join("\n")), "_blank");
  localStorage.removeItem("shiftStart");
  renderShiftBar();
}

// شريط الشيفت فوق فاتورة جديدة
var shiftBar = document.createElement("div");
shiftBar.id = "shift-bar";
shiftBar.style.cssText = "display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;background:#f3effd;border:1.5px solid #e2d9fb;border-radius:10px;padding:10px 14px;margin-bottom:16px;font-size:14px";
document.getElementById("new-invoice").prepend(shiftBar);
var shiftBtnStyle = document.createElement("style");
shiftBtnStyle.textContent = "#shift-bar button{background:#6d28d9;color:#fff;border:none;border-radius:8px;padding:8px 14px;font-size:13px;cursor:pointer;font-family:inherit}";
document.head.appendChild(shiftBtnStyle);
renderShiftBar();