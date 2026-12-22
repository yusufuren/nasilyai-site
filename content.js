/* Nasıl YAI? v2 içerik yükleyici.
   İçerik artık content/tools.json ve content/flow.json dosyalarında; bu dosyaları /admin (Sveltia CMS) düzenler.
   normalize(): CMS'in liste biçimini sihirbazın kullandığı şekle çevirir.
   check(): eksik/yanlış referansları (araç, plan, alt seçim, bütçe) liste olarak döndürür; sihirbaz bozulmaz, sorunlu adım "doğrulanmadı" görünür. */
(function (root) {
  function normalize(toolsDoc, flowDoc) {
    const tools = {};
    for (const t of (toolsDoc && toolsDoc.tools) || []) {
      if (!t || !t.id) continue;
      const plans = {};
      for (const p of t.plans || []) {
        if (!p || !p.id) continue;
        const price = p.price === "" || p.price == null || isNaN(Number(p.price)) ? null : Number(p.price);
        plans[p.id] = { label: p.label || p.id, price, local: p.local || "", checked: p.checked || null, note: p.note || "" };
      }
      // logo yalnızca marka kuralları kontrol edilip izin verildiyse doldurulur (svg path + resmî renk); yoksa sadece ad gösterilir
      const lg = t.logo && typeof t.logo.svg === "string" && /^[MmLlHhVvCcSsQqTtAaZz0-9.,\s-]+$/.test(t.logo.svg) ? { svg: t.logo.svg, color: /^#[0-9a-fA-F]{6}$/.test(t.logo.color || "") ? t.logo.color : "#000000" } : null;
      tools[t.id] = { name: t.name || t.id, url: t.url || "#", role: t.role || "", aff: t.affiliate && /^https:\/\//.test(t.affiliate.url || "") ? t.affiliate.url : "", credits: !!t.credits, plans, logo: lg };
    }
    const flow = flowDoc || {};
    const budgets = (flow.budgets || []).map(b => ({ ...b, max: Number(b.max) || 0 }));
    const intents = (flow.intents || []).map(i => ({
      ...i,
      detail: { title: (i.detail && i.detail.title) || "", options: (i.detail && i.detail.options) || [] },
      cards: (i.cards || []).map(c => ({
        ...c,
        fits: c.fits || [],
        steps: (c.steps || []).map(s => [s.tool, s.plan, s.text || "", s.how || "", { copy: s.copy || "", see: s.see || "", stuck: s.stuck || "" }]),
        example: c.example && /^https:\/\//.test(c.example.url || "") ? { url: c.example.url, kind: c.example.kind || "", owner: c.example.owner || "", checked: c.example.checked || "" } : null,
        tutorial: c.tutorial && /^https:\/\//.test(c.tutorial.url || "") ? { url: c.tutorial.url, length: c.tutorial.length || "", checked: c.tutorial.checked || "", thumb: /^content\/media\/[\w.-]+\.(jpg|png|webp)$/.test(c.tutorial.thumb || "") ? c.tutorial.thumb : "" } : null,
        upgrade: c.upgrade && c.upgrade.tool ? { when: c.upgrade.when || "", tool: c.upgrade.tool, plan: c.upgrade.plan || "" } : null
      }))
    }));
    return { tools, presets: flow.presets || [], budgets, intents, glossary: (flow.glossary || []).filter(g => g && g.term && g.text) };
  }

  function check(D) {
    const errs = [];
    const budgetIds = new Set(D.budgets.map(b => b.id));
    for (const i of D.intents) {
      const opts = new Set(i.detail.options.map(o => o.id));
      if (!opts.size) errs.push(`"${i.title}" işinde alt seçim yok`);
      for (const c of i.cards) {
        if (!c.steps.length) errs.push(`"${c.title}" kartında adım yok`);
        for (const f of c.fits) if (!opts.has(f)) errs.push(`"${c.title}" kartı bilinmeyen alt seçime bağlı: ${f}`);
        for (const [t, p] of c.steps) {
          if (!D.tools[t]) errs.push(`"${c.title}" kartında bilinmeyen araç: ${t}`);
          else if (!D.tools[t].plans[p]) errs.push(`"${c.title}" kartında ${D.tools[t].name} için bilinmeyen plan: ${p}`);
        }
        const u = c.upgrade;
        if (u && (!D.tools[u.tool] || !D.tools[u.tool].plans[u.plan])) errs.push(`"${c.title}" kartının "Büyüyünce geç" planı bulunamadı: ${u.tool}/${u.plan}`);
      }
    }
    for (const p of D.presets) {
      const it = D.intents.find(i => i.id === p.intent);
      if (!it) errs.push(`"${p.title}" hazır yolu bilinmeyen işe bağlı: ${p.intent}`);
      else if (!it.detail.options.some(o => o.id === p.detail)) errs.push(`"${p.title}" hazır yolu bilinmeyen alt seçime bağlı: ${p.detail}`);
      if (!budgetIds.has(p.budget)) errs.push(`"${p.title}" hazır yolu bilinmeyen bütçeye bağlı: ${p.budget}`);
    }
    return errs;
  }

  async function load(base) {
    const get = async f => { const r = await fetch(base + f, { cache: "no-cache" }); if (!r.ok) throw new Error(f + " " + r.status); return r.json(); };
    const [tools, flow] = await Promise.all([get("content/tools.json"), get("content/flow.json")]);
    return normalize(tools, flow);
  }

  const api = { normalize, check, load };
  if (typeof module === "object" && module.exports) module.exports = api; else root.NY2Content = api;
})(typeof window !== "undefined" ? window : globalThis);
