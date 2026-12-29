(() => {
  const SITE_DEMO = {"demo_label": "Live SKU inventory console", "demo_preset_only": false, "demo_types": [{"id": "inventory", "label": "Inventory"}, {"id": "low-stock", "label": "Low stock"}, {"id": "movements", "label": "Movements"}], "demo_items": [{"name": "OFF-101 · Cedar Desktop Organizer", "provider": "Aisle A-04 · North Workshop", "detail": "42 units on hand · Reorder point 15", "price": "$28.50 / unit", "meta": "Office · Healthy stock", "badge": "Healthy", "types": ["inventory"]}, {"name": "PKG-204 · Corrugated Mailer 12×9", "provider": "Aisle B-11 · PackLine Co.", "detail": "18 bundles on hand · Reorder point 25", "price": "$19.00 / pack", "meta": "Packaging · Low stock", "badge": "Low Stock", "types": ["inventory"]}, {"name": "HDW-309 · Brushed Brass Shelf Bracket", "provider": "Aisle C-02 · Morrow Metal", "detail": "6 units on hand · Reorder point 20", "price": "$14.25 / unit", "meta": "Hardware · Critical stock", "badge": "Critical", "types": ["inventory"]}, {"name": "PKG-204 · Corrugated Mailer 12×9", "provider": "Reorder Queue · PackLine Co.", "detail": "7 bundles below par level · Lead time 4 days", "price": "Order 30", "meta": "Suggested PO · $570.00", "badge": "Low Stock", "types": ["low-stock"]}, {"name": "HDW-309 · Brushed Brass Shelf Bracket", "provider": "Reorder Queue · Morrow Metal", "detail": "14 units below par level · Immediate replenishment", "price": "Order 40", "meta": "Suggested PO · $570.00", "badge": "Critical", "types": ["low-stock"]}, {"name": "TXT-412 · Heavyweight Linen Utility Apron", "provider": "Reorder Queue · Field Loom", "detail": "9 units remaining · Reorder point 12", "price": "Order 25", "meta": "Suggested PO · $600.00", "badge": "Low Stock", "types": ["low-stock"]}, {"name": "RCV-8841 · Kraft Shipping Tape Rolls", "provider": "Receiving Dock 2 · Inbound", "detail": "+36 rolls scanned into Bin B-08", "price": "+36 units", "meta": "Supplier receipt · Today 08:40", "badge": "Received", "types": ["movements"]}, {"name": "SHP-5520 · Cedar Desktop Organizer", "provider": "Outbound Pick · Order #SO-2094", "detail": "−8 units picked for wholesale dispatch", "price": "−8 units", "meta": "Order allocation · Today 10:15", "badge": "Shipped", "types": ["movements"]}, {"name": "ADJ-119 · Brushed Brass Shelf Bracket", "provider": "Cycle Count · Bin C-02", "detail": "−2 damaged units quarantined from sellable stock", "price": "−2 units", "meta": "Audit adjustment · Yesterday", "badge": "Adjusted", "types": ["movements"]}]};
  const origFetch = window.fetch ? window.fetch.bind(window) : null;
  if (!origFetch) return;

  function buildDemoPayload(urlString) {
    const parsed = new URL(urlString, window.location.origin);
    const validTypes = new Set(SITE_DEMO.demo_types.map((t) => t.id));
    const kind = (parsed.searchParams.get("type") || SITE_DEMO.demo_types[0].id).toLowerCase();
    if (!validTypes.has(kind)) {
      return { status: 400, body: { error: "Choose one of the available demo categories." } };
    }
    const rawQuery = SITE_DEMO.demo_preset_only
      ? ""
      : (parsed.searchParams.get("query") || "").trim().slice(0, 120);
    let items = SITE_DEMO.demo_items.filter((item) => item.types.includes(kind));
    if (rawQuery && !SITE_DEMO.demo_preset_only) {
      const needle = rawQuery.toLowerCase();
      items = [...items].sort((a, b) => {
        const aHit = Object.values(a).join(" ").toLowerCase().includes(needle) ? 0 : 1;
        const bHit = Object.values(b).join(" ").toLowerCase().includes(needle) ? 0 : 1;
        return aHit - bHit;
      });
      items = items.map((item) => ({ ...item, name: `${rawQuery} · ${item.name}` }));
    }
    return {
      status: 200,
      body: {
        demo: true,
        type: kind,
        query: rawQuery,
        label: SITE_DEMO.demo_label,
        results: items.slice(0, 3),
      },
    };
  }

  window.fetch = function staticDemoFetch(input, init) {
    const urlStr = typeof input === "string" ? input : (input && input.url) || "";
    if (/(^|\/)(api\/demo|api\/search)(\?|$)/.test(urlStr)) {
      const res = buildDemoPayload(urlStr);
      return Promise.resolve(
        new Response(JSON.stringify(res.body), {
          status: res.status,
          headers: { "Content-Type": "application/json" },
        })
      );
    }
    return origFetch(input, init);
  };
})();
