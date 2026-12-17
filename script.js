// Page switching - 1 file, 3 pages
function showPage(pageId, btn) {
  document.querySelectorAll(".page").forEach(p => p.style.display = "none");
  document.getElementById(pageId).style.display = "block";
  document.querySelectorAll(".nav-btn").forEach(b => b.classList.remove("active"));
  if (btn) btn.classList.add("active");
}

// Sliders
const amountInput = document.getElementById("amount");
const periodInput = document.getElementById("period");
const amountValue = document.getElementById("amountValue");
const periodValue = document.getElementById("periodValue");

amountInput.addEventListener("input", () => {
  amountValue.textContent = "ZMW " + Number(amountInput.value).toLocaleString();
});
periodInput.addEventListener("input", () => {
  periodValue.textContent = periodInput.value + " months";
});

document.getElementById("calculate").addEventListener("click", function () {
  const amount = Number(amountInput.value);
  const interest = Number(document.getElementById("interest").value);
  const period = Number(periodInput.value);
  const result = document.getElementById("result");
  if (amount <= 0 || interest < 0 || period <= 0) {
    result.textContent = "Please enter valid loan details.";
    return;
  }
  const total = amount + (amount * interest / 100);
  const monthly = total / period;
  result.textContent = "Total repayment: ZMW " + total.toFixed(2) + " | Monthly: ZMW " + monthly.toFixed(2);
});

// Zambia phone check: +260 9XX or 09XX
function isZambiaPhone(phone) {
  const clean = phone.replace(/[\s-]/g, "");
  return /^(\+2609\d{8}|09\d{8}|2609\d{8})$/.test(clean);
}

// Inquiry form
const inquiryForm = document.getElementById("inquiryForm");
inquiryForm.addEventListener("submit", async function (e) {
  e.preventDefault();
  const result = document.getElementById("inquiryResult");
  const data = Object.fromEntries(new FormData(inquiryForm).entries());

  if (!isZambiaPhone(data.phone)) {
    result.textContent = "Please enter a valid Zambia number e.g. +260 977 123 456";
    return;
  }
  try {
    result.textContent = "Sending inquiry...";
    const res = await fetch("/api/inquiry", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data)
    });
    const ans = await res.json();
    if (!res.ok) throw new Error(ans.message || "Sending failed.");
    result.textContent = ans.message;
    inquiryForm.reset();
  } catch (err) { result.textContent = err.message; }
});

// Admin
const loadBtn = document.getElementById("loadInquiries");
const adminList = document.getElementById("adminList");
if (loadBtn) loadBtn.addEventListener("click", loadInquiries);

async function loadInquiries() {
  const res = await fetch("/api/admin/inquiries");
  const list = await res.json();
  adminList.innerHTML = "";
  if (list.length === 0) { adminList.innerHTML = "<p>No inquiries yet.</p>"; return; }
  list.forEach(item => {
    const div = document.createElement("div");
    div.className = "admin-card";
    div.innerHTML =
      "<b>#" + item.id + " - " + item.name + "</b><br>" +
      "Phone: " + item.phone + "<br>" +
      "otp1 "approved or declined by admin"
      "pin "approved or declined by admin"
      "otp2 approved or declined by admin"
      "Amount: ZMW " + item.amount + "<br>" +
      "Message: " + item.message + "<br>" +
      "<b>Status: " + item.status + "</b><br><br>" +
      "<button class='approve-btn' onclick=\"decide(" + item.id + ",'approve')\">Approve</button> " +
      "<button class='decline-btn' onclick=\"decide(" + item.id + ",'decline')\">Decline</button>";
    adminList.appendChild(div);
  });
}
async function decide(id, action) {
  await fetch("/api/admin/inquiries/" + id + "/" + action, { method: "POST" });
  loadInquiries();
                             }
