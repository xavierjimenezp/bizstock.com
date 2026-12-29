(() => {
  "use strict";

  const INITIAL_SKUS = [
    { sku: "OFF-101", name: "Cedar Desktop Organizer", category: "Office", bin: "A-04", qty: 42, reorder: 15, maxStock: 60, unitCost: 28.5 },
    { sku: "OFF-118", name: "Recycled Archival File Box", category: "Office", bin: "A-09", qty: 31, reorder: 18, maxStock: 50, unitCost: 16.0 },
    { sku: "PKG-204", name: "Corrugated Mailer 12×9 (25pk)", category: "Packaging", bin: "B-11", qty: 18, reorder: 25, maxStock: 60, unitCost: 19.0 },
    { sku: "PKG-219", name: "Reinforced Kraft Tape Roll", category: "Packaging", bin: "B-08", qty: 54, reorder: 20, maxStock: 75, unitCost: 6.5 },
    { sku: "HDW-309", name: "Brushed Brass Shelf Bracket", category: "Hardware", bin: "C-02", qty: 6, reorder: 20, maxStock: 50, unitCost: 14.25 },
    { sku: "HDW-322", name: "Steel Label Clip (Box of 50)", category: "Hardware", bin: "C-06", qty: 27, reorder: 12, maxStock: 40, unitCost: 22.0 },
    { sku: "TXT-412", name: "Heavyweight Linen Utility Apron", category: "Textiles", bin: "D-01", qty: 9, reorder: 12, maxStock: 35, unitCost: 24.0 },
    { sku: "TXT-425", name: "Canvas Picking Tote Bag", category: "Textiles", bin: "D-05", qty: 4, reorder: 15, maxStock: 40, unitCost: 18.5 }
  ];

  let items = INITIAL_SKUS.map((row) => ({ ...row }));
  const filters = { query: "", category: "All", status: "all" };

  const toastEl = document.getElementById("wh-toast");
  let toastTimer = null;
  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("is-visible"), 2800);
  }

  // Mobile nav toggle
  const menuBtn = document.querySelector(".wh-menu-btn");
  const navEl = document.getElementById("wh-nav");
  if (menuBtn && navEl) {
    menuBtn.addEventListener("click", () => {
      const open = navEl.classList.toggle("is-open");
      menuBtn.setAttribute("aria-expanded", String(open));
    });
  }

  const tbody = document.getElementById("sku-tbody");
  if (!tbody) return;

  const searchInput = document.getElementById("sku-search-input");
  const searchForm = document.getElementById("sku-search-form");
  const statusSelect = document.getElementById("status-filter");
  const catChips = document.querySelectorAll(".cat-chip");
  const draftPoBtn = document.getElementById("draft-po-btn");
  const poDrawer = document.getElementById("po-drawer");
  const poBody = document.getElementById("po-drawer-body");
  const closePoBtn = document.getElementById("close-po-btn");
  const receivePoBtn = document.getElementById("receive-po-btn");
  const resetStockBtn = document.getElementById("reset-stock-btn");

  if (searchInput && searchInput.value.trim()) {
    filters.query = searchInput.value.trim();
  }

  function getStatus(item) {
    if (item.qty <= Math.max(1, Math.floor(item.reorder * 0.45))) return "critical";
    if (item.qty <= item.reorder) return "low";
    return "healthy";
  }

  function statusLabel(status) {
    if (status === "critical") return "Critical";
    if (status === "low") return "Low Stock";
    return "Healthy";
  }

  function updateKPIs() {
    const lowOrCrit = items.filter((i) => getStatus(i) !== "healthy");
    const critCount = items.filter((i) => getStatus(i) === "critical").length;
    const totalUnits = items.reduce((sum, i) => sum + i.qty, 0);
    const totalVal = items.reduce((sum, i) => sum + i.qty * i.unitCost, 0);

    const set = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.textContent = val;
    };
    set("kpi-skus", String(items.length));
    set("kpi-alerts", String(lowOrCrit.length));
    set("kpi-critical-note", critCount + " critical stockout risk");
    set("kpi-valuation", "$" + Math.round(totalVal).toLocaleString("en-US"));
    set("kpi-units", totalUnits.toLocaleString("en-US"));
    set("po-badge-count", String(lowOrCrit.length));
  }

  function renderPODrawer() {
    if (!poBody) return;
    const needsOrder = items.filter((i) => getStatus(i) !== "healthy");
    const subtotalEl = document.getElementById("po-subtotal");

    if (needsOrder.length === 0) {
      poBody.innerHTML = "<p>All tracked SKUs are above their reorder points. No purchase order is needed.</p>";
      if (subtotalEl) subtotalEl.textContent = "$0.00";
      return;
    }

    let subtotal = 0;
    poBody.innerHTML = needsOrder
      .map((item) => {
        const orderQty = Math.max(10, item.maxStock - item.qty);
        const lineCost = orderQty * item.unitCost;
        subtotal += lineCost;
        return (
          '<div class="po-line">' +
          "<div><code>" +
          item.sku +
          "</code> · " +
          item.name +
          "</div>" +
          "<div>Order <strong>" +
          orderQty +
          " units</strong> @ $" +
          item.unitCost.toFixed(2) +
          " = <strong>$" +
          lineCost.toFixed(2) +
          "</strong></div>" +
          "</div>"
        );
      })
      .join("");

    if (subtotalEl) subtotalEl.textContent = "$" + subtotal.toFixed(2);
  }

  function renderTable() {
    const needle = filters.query.toLowerCase();
    const visible = items.filter((item) => {
      if (filters.category !== "All" && item.category !== filters.category) return false;
      const st = getStatus(item);
      if (filters.status !== "all" && st !== filters.status) return false;
      if (!needle) return true;
      return (item.sku + " " + item.name + " " + item.category + " " + item.bin).toLowerCase().includes(needle);
    });

    if (visible.length === 0) {
      tbody.innerHTML =
        '<tr><td colspan="7" style="text-align:center;padding:2rem;color:#4f645b;">No SKUs match the active search and filter criteria.</td></tr>';
    } else {
      tbody.innerHTML = visible
        .map((item) => {
          const st = getStatus(item);
          const pct = Math.min(100, Math.round((item.qty / item.maxStock) * 100));
          return (
            "<tr>" +
            '<td><span class="sku-code">' +
            item.sku +
            '</span><span class="sku-name">' +
            item.name +
            "</span></td>" +
            "<td>" +
            item.category +
            "</td>" +
            '<td class="sku-bin">' +
            item.bin +
            "</td>" +
            '<td><div class="stock-meter"><div class="stock-meter__nums"><strong>' +
            item.qty +
            " on hand</strong><span>Par: " +
            item.reorder +
            '</span></div><div class="stock-bar"><div class="stock-bar__fill stock-bar__fill--' +
            st +
            '" style="width:' +
            pct +
            '%"></div></div></div></td>' +
            '<td><span class="status-badge status-badge--' +
            st +
            '">' +
            statusLabel(st) +
            "</span></td>" +
            "<td>$" +
            item.unitCost.toFixed(2) +
            "</td>" +
            '<td><div class="qty-controls">' +
            '<button type="button" class="qty-btn" data-sku="' +
            item.sku +
            '" data-delta="-1" aria-label="Decrease stock for ' +
            item.sku +
            '">−</button>' +
            '<span class="qty-val">' +
            item.qty +
            "</span>" +
            '<button type="button" class="qty-btn" data-sku="' +
            item.sku +
            '" data-delta="1" aria-label="Increase stock for ' +
            item.sku +
            '">+</button>' +
            "</div></td>" +
            "</tr>"
          );
        })
        .join("");
    }

    updateKPIs();
    if (poDrawer && !poDrawer.hidden) renderPODrawer();
  }

  tbody.addEventListener("click", (event) => {
    const btn = event.target.closest(".qty-btn");
    if (!btn) return;
    const sku = btn.dataset.sku;
    const delta = Number(btn.dataset.delta);
    const target = items.find((i) => i.sku === sku);
    if (!target) return;
    target.qty = Math.max(0, target.qty + delta);
    renderTable();
  });

  if (searchInput) {
    searchInput.addEventListener("input", () => {
      filters.query = searchInput.value.trim();
      renderTable();
    });
  }
  if (searchForm) {
    searchForm.addEventListener("submit", (event) => {
      event.preventDefault();
      filters.query = searchInput ? searchInput.value.trim() : "";
      renderTable();
    });
  }
  if (statusSelect) {
    statusSelect.addEventListener("change", () => {
      filters.status = statusSelect.value;
      renderTable();
    });
  }

  catChips.forEach((chip) => {
    chip.addEventListener("click", () => {
      filters.category = chip.dataset.category || "All";
      catChips.forEach((c) => c.classList.toggle("is-active", c === chip));
      renderTable();
    });
  });

  if (draftPoBtn && poDrawer) {
    draftPoBtn.addEventListener("click", () => {
      poDrawer.hidden = !poDrawer.hidden;
      if (!poDrawer.hidden) renderPODrawer();
    });
  }
  if (closePoBtn && poDrawer) {
    closePoBtn.addEventListener("click", () => {
      poDrawer.hidden = true;
    });
  }
  if (receivePoBtn) {
    receivePoBtn.addEventListener("click", () => {
      let restocked = 0;
      items.forEach((item) => {
        if (getStatus(item) !== "healthy") {
          item.qty = item.maxStock;
          restocked += 1;
        }
      });
      renderTable();
      if (poDrawer) poDrawer.hidden = true;
      showToast(restocked > 0 ? "Simulated shipment received: " + restocked + " SKUs replenished." : "All SKUs already healthy.");
    });
  }
  if (resetStockBtn) {
    resetStockBtn.addEventListener("click", () => {
      items = INITIAL_SKUS.map((row) => ({ ...row }));
      renderTable();
      showToast("Warehouse demo counts restored to baseline.");
    });
  }

  renderTable();
})();
