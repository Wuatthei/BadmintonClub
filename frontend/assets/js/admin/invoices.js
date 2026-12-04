import { request } from "../api.js?v=staff-invoices-20261204";
import { renderManagement } from "./management.js?v=staff-invoices-20261204";
import {
  $,
  $$,
  modal,
  options,
  esc,
  icon,
  formatDate,
  badge,
  formError,
  toast,
  applySettings,
} from "../common.js?v=html-20261202";

const currency = (value) =>
  new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 2,
  }).format(Number(value));
const EVENT_KEY = "smash-club-invoices-updated-v1";
let stopPrevious = () => {};
export const invoiceRecord = (row) => ({
  ...row,
  _databaseInvoice: true,
  databaseId: row.id,
  id: row.invoice_code,
  bookingId: row.booking_code,
  customerId: String(row.customer_id),
  customerName: row.customer_name,
  courtFee: Number(row.court_fee),
  serviceFee: Number(row.service_fee),
  discount: Number(row.discount),
  total: Number(row.total_amount),
  date: row.issued_at.replace(" ", "T"),
  employee: row.issuer_name,
});

export async function initInvoices(initialData) {
  stopPrevious();
  let active = true,
    pending = false,
    timer = null,
    readId = 0,
    statusId = 0,
    latestRows = [];
  const table = await renderManagement(initialData, "invoices", {
    loadData: async (data) => {
      const id = ++readId,
        rows = await request("admin.invoices.list");
      if (id === readId) latestRows = rows;
      return {
        ...data,
        _databaseInvoices: true,
        invoices: latestRows.map(invoiceRecord),
      };
    },
    isActive: () => active,
    defaultSort: "date",
    recordInvoice: invoiceRecord,
    createInvoice: (callback) => {
      statusId++;
      return openCreateInvoice(
        async (invoice) => {
          statusId++;
          readId++;
          latestRows = [
            invoice,
            ...latestRows.filter((row) => row.id !== invoice.id),
          ];
          await callback(invoice);
        },
        initialData.settings,
        applyPayment,
      );
    },
    invoiceActions: (row) =>
      `<div class="row-actions"><button class="icon-button" type="button" data-invoice-view="${row.databaseId}" aria-label="Xem hóa đơn ${esc(row.id)}" title="Xem hóa đơn">${icon("eye")}</button></div>`,
    bindInvoiceActions: () => {
      $$("[data-invoice-view]", $("#data-rows")).forEach((button) => {
        button.onclick = async () => {
          if (button.disabled) return;
          button.disabled = true;
          try {
            const invoice = await request("admin.invoice.detail", {
              id: Number(button.dataset.invoiceView),
            });
            if (active)
              openInvoice(invoice, initialData.settings, applyPayment);
          } catch (error) {
            toast(error.message, "error");
          } finally {
            button.disabled = false;
          }
        };
      });
    },
  });
  async function applyPayment(invoice) {
    if (!active) return;
    statusId++;
    readId++;
    latestRows = [
      invoice,
      ...latestRows.filter((row) => row.id !== invoice.id),
    ];
    await table.refresh(invoice);
    if (active) {
      $("#invoice-error").hidden = true;
      $("#create-invoice").disabled = false;
    }
  }
  const visible = () => active && !document.hidden;
  function schedule() {
    clearTimeout(timer);
    if (visible())
      timer = setTimeout(() => {
        if (document.querySelector("dialog[open]")) schedule();
        else void refresh();
      }, 15000);
  }
  async function refresh() {
    if (!active || pending) return;
    pending = true;
    clearTimeout(timer);
    const id = ++statusId;
    try {
      await table.refresh();
      if (!active || id !== statusId) return;
      $("#invoice-error").hidden = true;
      $("#create-invoice").disabled = false;
    } catch (error) {
      if (!active || id !== statusId) return;
      table.clear();
      $("#table-empty").innerHTML = "";
      $("#result-count").textContent = "Chưa thể tải hóa đơn.";
      $("[data-invoice-error]").textContent = error.message;
      $("#invoice-error").hidden = false;
      $("#create-invoice").disabled = true;
    } finally {
      pending = false;
      schedule();
    }
  }
  function onFocus() {
    if (visible() && !document.querySelector("dialog[open]")) void refresh();
  }
  function onVisibility() {
    if (document.hidden) clearTimeout(timer);
    else onFocus();
  }
  function onStorage(event) {
    if (event.key === EVENT_KEY) onFocus();
  }
  function stop() {
    active = false;
    clearTimeout(timer);
    window.removeEventListener("focus", onFocus);
    window.removeEventListener("storage", onStorage);
    window.removeEventListener("pagehide", stop);
    document.removeEventListener("visibilitychange", onVisibility);
  }
  stopPrevious = stop;
  window.addEventListener("focus", onFocus);
  window.addEventListener("storage", onStorage);
  window.addEventListener("pagehide", stop);
  document.addEventListener("visibilitychange", onVisibility);
  $("#retry-invoices").onclick = refresh;
  schedule();
  return { refresh, stop };
}

export async function openCreateInvoice(onCreated, settings, onPaid) {
  const trigger = $("#create-invoice");
  if (trigger.disabled) return;
  trigger.disabled = true;
  try {
    const rows = await request("admin.invoice.form");
    const dialog = modal("Lập hóa đơn từ đặt sân", "invoice-create-template");
    const form = $("#invoice-form", dialog),
      submit = $("button", form);
    form.elements.bookingId.innerHTML = options(
      rows.map((row) => ({
        value: String(row.id),
        label: `#${row.booking_code} · ${row.customer_name} · ${row.court_name} · ${formatDate(row.booking_date)} · ${currency(row.total_amount)}`,
      })),
      "",
      "Chọn đơn đặt sân",
    );
    submit.disabled = !rows.length;
    if (!rows.length)
      $(".form-error", form).textContent =
        "Chưa có đơn đủ điều kiện hoặc tất cả đơn đã có hóa đơn.";
    let pending = false;
    dialog.addEventListener("cancel", (event) => {
      if (pending) event.preventDefault();
    });
    dialog.addEventListener(
      "click",
      (event) => {
        if (
          pending &&
          (event.target === dialog || event.target.closest("[data-close]"))
        ) {
          event.preventDefault();
          event.stopImmediatePropagation();
        }
      },
      true,
    );
    form.onsubmit = async (event) => {
      event.preventDefault();
      if (pending || submit.disabled) return;
      pending = true;
      submit.disabled = true;
      $(".form-error", form).textContent = "";
      try {
        const id = Number(form.elements.bookingId.value);
        if (!Number.isInteger(id) || id < 1)
          throw new Error("Vui lòng chọn đơn đặt sân.");
        const invoice = await request("admin.invoice.create", {
          booking_id: id,
        });
        dialog.close();
        toast("Hóa đơn đã được lưu.");
        try {
          await onCreated(invoice);
        } catch (error) {
          toast(
            "Hóa đơn đã lưu. Chưa tải lại được bảng: " + error.message,
            "error",
          );
        }
        openInvoice(invoice, settings, onPaid);
      } catch (error) {
        formError(form, error);
      } finally {
        pending = false;
        submit.disabled = false;
      }
    };
    return dialog;
  } catch (error) {
    toast(error.message, "error");
  } finally {
    trigger.disabled = false;
  }
}

export function openInvoice(invoice, settings, onPaid = () => {}) {
  const dialog = modal(`Hóa đơn #${invoice.invoice_code}`, "invoice-template", {
    wide: true,
  });
  const values = {
    customer: invoice.customer_name,
    employee: invoice.issuer_name,
    bookingId: "#" + invoice.booking_code,
    status: invoice.status,
    courtFee: currency(invoice.court_fee),
    serviceFee: currency(invoice.service_fee),
    discount: Number(invoice.discount)
      ? "−" + currency(invoice.discount)
      : currency(0),
    total: currency(invoice.total_amount),
  };
  $$("[data-invoice-field]", dialog).forEach((node) => {
    if (node.dataset.invoiceField === "status")
      node.innerHTML = badge(invoice.status);
    else node.textContent = values[node.dataset.invoiceField] ?? "";
  });
  $("[data-invoice-label]", dialog).textContent =
    `#${invoice.invoice_code} · ${formatDate(invoice.issued_at.replace(" ", "T"))}`;
  $("[data-invoice-address]", dialog).textContent = "";
  const seconds = (value) =>
    value.split(":").reduce((total, part) => total * 60 + Number(part), 0);
  const duration =
    (seconds(invoice.end_time) - seconds(invoice.start_time)) / 3600;
  $("[data-invoice-rows]", dialog).innerHTML =
    `<tr><td>${esc(invoice.court_name)}<small>${formatDate(invoice.booking_date)} · ${esc(invoice.start_time.slice(0, 5))} – ${esc(invoice.end_time.slice(0, 5))}</small></td><td>${esc(new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 4 }).format(duration))} giờ</td><td>${currency(invoice.court_fee)}</td></tr>`;
  $("[data-print]", dialog).onclick = () => window.print();
  const pay = $("[data-confirm-payment]", dialog);
  pay.hidden = invoice.status !== "issued";
  pay.onclick = () => {
    if (pay.disabled || invoice.status !== "issued") return;
    pay.disabled = true;
    const paymentDialog = openPaymentForm(invoice, async (saved) => {
      invoice = saved;
      $('[data-invoice-field="status"]', dialog).innerHTML = badge(
        saved.status,
      );
      pay.hidden = saved.status !== "issued";
      await onPaid(saved);
    });
    paymentDialog.addEventListener(
      "close",
      () => {
        pay.disabled = false;
      },
      { once: true },
    );
  };
  applySettings(settings);
  return dialog;
}

export function openPaymentForm(invoice, onPaid) {
  const dialog = modal("Xác nhận đã thanh toán", "payment-form-template");
  const form = $("#payment-form", dialog),
    submit = $('[type="submit"]', form);
  $("[data-payment-label]", dialog).textContent =
    `Hóa đơn #${invoice.invoice_code} · ${invoice.customer_name}`;
  $("[data-payment-total]", dialog).textContent = currency(
    invoice.total_amount,
  );
  form.elements.method.value = invoice.payment_method;
  let pending = false;
  dialog.addEventListener("cancel", (event) => {
    if (pending) event.preventDefault();
  });
  dialog.addEventListener(
    "click",
    (event) => {
      if (
        pending &&
        (event.target === dialog || event.target.closest("[data-close]"))
      ) {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    },
    true,
  );
  form.onsubmit = async (event) => {
    event.preventDefault();
    if (pending) return;
    const method = form.elements.method.value;
    if (!["cash", "bank"].includes(method)) {
      formError(form, new Error("Vui lòng chọn phương thức thanh toán."));
      return;
    }
    pending = true;
    submit.disabled = true;
    $(".form-error", form).textContent = "";
    const inputs = $$('input[name="method"]', form);
    inputs.forEach((input) => {
      input.disabled = true;
    });
    const label = submit.textContent;
    submit.textContent = "Đang xác nhận...";
    try {
      const saved = await request("admin.invoice.pay", {
        invoice_id: invoice.id,
        payment_method: method,
      });
      dialog.close();
      toast("Hóa đơn đã được xác nhận thanh toán.");
      try {
        await onPaid(saved);
      } catch (error) {
        toast(
          "Đã xác nhận thanh toán. Chưa tải lại được bảng: " + error.message,
          "error",
        );
      }
    } catch (error) {
      formError(form, error);
    } finally {
      pending = false;
      submit.disabled = false;
      submit.textContent = label;
      inputs.forEach((input) => {
        input.disabled = false;
      });
    }
  };
  return dialog;
}
