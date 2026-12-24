/*
 * OBS Harf Notu Toplayıcı v8
 * OBS not listesinde F12 > Console'a yapıştırın.
 * Açılabilen akademik dönemleri sırayla okur ve bu tarayıcıda saklar.
 * Veriyi hiçbir sunucuya göndermez.
 */
(() => {
  "use strict";
  const KEY = "obs_istatistik_arsiv_v8";
  const PANEL_ID = "obs-toplayici-v8";
  const LETTERS = new Set(["AA", "BA", "BB", "CB", "CC", "DC", "DD", "FD", "FF", "F0", "VF", "NA"]);
  let root = window;
  try { if (window.top?.document) root = window.top; } catch (_) {}
  const doc = root.document;
  let worker = null, running = false, cancelled = false;
  const norm = (s) => String(s ?? "").replace(/\u00a0/g, " ").replace(/[ \t]+/g, " ").trim();
  const read = (key) => {
    try { const rows = JSON.parse(root.localStorage.getItem(key) || "[]"); return Array.isArray(rows) ? rows : []; }
    catch (_) { return []; }
  };
  const period = (text) => {
    const s = norm(text);
    const year = s.match(/\b((?:19|20)\d{2})\s*[-–/]\s*((?:(?:19|20)\d{2})|\d{2})\b/);
    const season = s.match(/\b(güz|bahar|yaz)\b/i);
    if (!year) return { year: "", season: "" };
    const end = year[2].length === 2 ? year[1].slice(0, 2) + year[2] : year[2];
    const name = season ? season[1][0].toLocaleUpperCase("tr-TR") + season[1].slice(1).toLocaleLowerCase("tr-TR") : "";
    return { year: year[1] + "-" + end, season: name };
  };
  const periodName = (text) => {
    const p = period(text);
    return p.year && p.season ? p.year + " " + p.season : "";
  };
  const signature = (r) => JSON.stringify([
    norm(r.dersKodu).toUpperCase(), periodName(r.donem), norm(r.program).toLowerCase(),
    norm(r.hoca).toLocaleLowerCase("tr-TR"), r.final, r.but
  ]);
  const unique = (rows) => [...new Map(rows.filter((r) => r && periodName(r.donem))
    .map((r) => [{ ...r, donem: periodName(r.donem) }])
    .map(([r]) => [signature(r), r])).values()];
  // Önceki sürümlerin dönem etiketleri belirsiz olabileceği için yeni tarama ayrı tutulur.
  let saved = unique([...read("obs_istatistik_arsiv_v7"), ...read(KEY)]);
  const persist = (rows) => {
    saved = unique([...saved, ...rows]);
    try { root.localStorage.setItem(KEY, JSON.stringify(saved)); return true; }
    catch (_) { return false; }
  };
  const docs = () => {
    const list = [], seen = new Set();
    const visit = (d) => {
      if (!d || seen.has(d)) return;
      seen.add(d); list.push(d);
      for (const frame of d.querySelectorAll("iframe,frame")) {
        try { visit(frame.contentDocument); } catch (_) {}
      }
    };
    try { visit((worker || root).document); } catch (_) {}
    return list;
  };
  const visible = (selector) => docs().flatMap((d) => [...d.querySelectorAll(selector)])
    .find((el) => el.getClientRects().length) || null;
  const links = () => docs().flatMap((d) =>
    [...d.querySelectorAll('a[id^="rptNotListesi_"][id$="_btnIstatistik"]')])
    .filter((el) => el.getClientRects().length);
  const tableText = (table, label) => {
    for (const tr of table?.querySelectorAll("tr") || []) {
      const cells = [...tr.querySelectorAll("th,td")].map((c) => norm(c.innerText));
      if (cells[0]?.toLocaleLowerCase("tr").includes(label.toLocaleLowerCase("tr"))) return cells[1] || "";
    }
    return "";
  };
  const cleanCode = (s) => norm(s).match(/[A-ZÇĞİÖŞÜ]{2,8}\s*\d{3,5}/i)?.[0].replace(/\s+/g, "").toUpperCase() || "";
  const num = (s) => {
    const value = norm(s).replace(",", ".");
    return /^\d+(?:\.\d+)?$/.test(value) ? Number(value) : null;
  };
  const ranges = (table) => {
    const rows = [];
    for (const tr of table?.querySelectorAll("tr") || []) {
      const cells = [...tr.querySelectorAll("th,td")].map((c) => norm(c.innerText));
      const harf = cells[0]?.toUpperCase();
      if (!LETTERS.has(harf)) continue;
      const sayi = num(tr.querySelector('[id*="lblOgrSay"]')?.innerText ?? cells.at(-2));
      if (sayi !== null) rows.push({ harf, min: num(cells[1]), max: num(cells[2]), sayi });
    }
    return rows;
  };
  const statsBox = () => docs().map((d) => d.getElementById("UpdatePanel1"))
    .find((x) => x?.querySelector("#grdNotlar")) || null;
  // OBS sınav istatistikleri tablosundaki toplu değerler.
  const statLabel = (s) => norm(s).toLocaleLowerCase("tr-TR")
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ı/g, "i").replace(/[^a-z0-9]/g, "");
  const statValue = (table, labels) => {
    const wanted = new Set(labels.map(statLabel));
    for (const tr of table?.querySelectorAll("tr") || []) {
      const cells = [...tr.querySelectorAll("th,td")].map((c) => norm(c.innerText));
      if (wanted.has(statLabel(cells[0]))) return cells[1] || "";
    }
    return "";
  };
  const readStats = (term) => {
    const box = statsBox();
    if (!box) return null;
    const meta = box.querySelector("#grdDers");
    const dersKodu = cleanCode(tableText(meta, "Ders Kodu"));
    const dersAdi = tableText(meta, "Ders Adı") || tableText(meta, "Ders Adi");
    const hoca = tableText(meta, "Öğretim Elemanı") || tableText(meta, "Ogretim Elemani");
    const rule = tableText(box.querySelector("#grdExamRules"), "Yönetmelik/Müfredat Adı");
    const program = /İngilizce|English/i.test(rule) ? "en" : /Yabancı Diller|Modern Diller|MDR/i.test(rule) ? "uss" : "tr";
    const final = ranges(box.querySelector("#grdNotlar"));
    const but = ranges(box.querySelector("#grdNotlarBut"));
    if (!dersKodu || !dersAdi || !hoca || !final.length) return null;
    const stats = box.querySelector("#grdIst");
    const stat = (...labels) => statValue(stats, labels);
    return {
      dersKodu, altKod: "", program, dersAdi, fakulte: tableText(meta, "Fakülte Program"),
      kategori: program, donem: term, hoca, subeNotu: "",
      degerlendirme: stat("Değerlendirme Şekli"),
      degistirildi: /evet/i.test(stat("Harf Aralıkları Değiştirildi")),
      sonucTarihi: stat("Sonuç Durum Tarihi"),
      ortalama: num(stat("Sınıf Ortalaması")), stdSapma: num(stat("Standart Sapma")),
      katilan: num(stat("Sınava Katılan Öğrenci Sayısı", "Katılan Öğrenci Sayısı")),
      ortKatilan: num(stat("Sınıf Ort.Katılan Öğr.Sayısı", "Sınıf Ortalamasına Katılan Öğrenci Sayısı")),
      duzey: stat("Sınıf Düzeyi"), hasTScore: /t\s*skor/i.test(stat("Hesap Şekli")), butTarihi: "",
      butKatilan: null, final: [{ value: final, Count: final.length }],
      but: [{ value: but, Count: but.length }], sinavlar: [{ value: [], Count: 0 }]
    };
  };
  const waitFor = async (condition, timeout = 25000) => {
    const end = Date.now() + timeout;
    while (Date.now() < end && !cancelled && !worker?.closed) {
      try { if (condition()) return true; } catch (_) {}
      await new Promise((resolve) => setTimeout(resolve, 250));
    }
    return false;
  };
  const controls = () => {
    const selects = docs().flatMap((d) => [...d.querySelectorAll("select")])
      .filter((s) => !s.disabled && s.getClientRects().length);
    const items = selects.map((el) => {
      const options = [...el.options].filter((o) => !o.disabled).map((o) => ({
        value: o.value, text: norm(o.text), parts: period(o.text)
      }));
      const combined = options.filter((o) => o.parts.year && o.parts.season);
      const years = options.filter((o) => o.parts.year && !o.parts.season);
      const seasons = options.filter((o) => !o.parts.year && /\b(güz|bahar|yaz)\b/i.test(o.text));
      const label = [el.id, el.name, el.getAttribute("aria-label"), el.title].join(" ");
      const bonus = /akademik|yil|yıl|donem|dönem|semester|year|term/i.test(label) ? 3 : 0;
      return { el, options, combined, years, seasons, bonus };
    });
    const best = (kind) => items.filter((x) => x[kind].length)
      .sort((a, b) => (b[kind].length * 2 + b.bonus) - (a[kind].length * 2 + a.bonus))[0] || null;
    return { combined: best("combined"), year: best("years"), season: best("seasons") };
  };
  const selectedText = (item) => item ? norm(item.el.options[item.el.selectedIndex]?.text) : "";
  const current = () => {
    const c = controls();
    if (c.combined) return periodName(selectedText(c.combined));
    const y = period(selectedText(c.year)).year;
    const s = selectedText(c.season).match(/\b(güz|bahar|yaz)\b/i)?.[1] || "";
    return y && s ? periodName(y + " " + s) : "";
  };
  const targets = () => {
    const c = controls();
    if (c.combined) return [...new Set(c.combined.combined.map((o) => periodName(o.text)).filter(Boolean))];
    if (!c.year || !c.season) return [];
    const seasons = c.season.seasons.map((o) => o.text.match(/\b(güz|bahar|yaz)\b/i)?.[1]).filter(Boolean);
    return [...new Set(c.year.years.flatMap((y) => seasons.map((s) => periodName(y.parts.year + " " + s))).filter(Boolean))];
  };
  const changeSelect = async (item, option) => {
    if (!item || !option) return false;
    if (item.el.value === option.value) return true;
    const beforeDoc = item.el.ownerDocument;
    const beforeRootDoc = worker.document;
    const beforeLinks = links();
    let ended = false, manager = null;
    const end = () => { ended = true; };
    try {
      manager = worker.Sys?.WebForms?.PageRequestManager?.getInstance();
      manager?.add_endRequest(end);
    } catch (_) {}
    try {
      item.el.value = option.value;
      item.el.dispatchEvent(new worker.Event("change", { bubbles: true }));
      return await waitFor(() => {
        const d = worker.document;
        const replaced = d !== beforeRootDoc || !docs().includes(beforeDoc) || beforeLinks.some((el) => !el.isConnected);
        return (ended || replaced) && d.readyState === "complete";
      }, 30000);
    } finally {
      try { manager?.remove_endRequest(end); } catch (_) {}
    }
  };
  const selectTarget = async (term) => {
    if (current() === term) return true;
    const p = period(term);
    let c = controls();
    if (c.combined) {
      const option = c.combined.combined.find((o) => periodName(o.text) === term);
      if (!await changeSelect(c.combined, option)) return false;
    } else {
      const yearOption = c.year?.years.find((o) => o.parts.year === p.year);
      if (!await changeSelect(c.year, yearOption)) return false;
      c = controls();
      const seasonOption = c.season?.seasons.find((o) => {
        const s = o.text.match(/\b(güz|bahar|yaz)\b/i)?.[1];
        return s && s.toLocaleLowerCase("tr-TR") === p.season.toLocaleLowerCase("tr-TR");
      });
      if (!await changeSelect(c.season, seasonOption)) return false;
    }
    return await waitFor(() => current() === term, 10000);
  };
  const closeModal = async () => {
    const close = visible("#UtModal_close");
    if (!close) return true;
    close.click();
    return await waitFor(() => !visible("#UtModal_close"), 4000);
  };

  doc.getElementById(PANEL_ID)?.remove();
  doc.getElementById("obs-toplayici-v6")?.remove();
  doc.getElementById("obs-toplayici-v5")?.remove();
  doc.getElementById("obs-toplayici-v4")?.remove();
  const panel = doc.createElement("section");
  panel.id = PANEL_ID;
  panel.style.cssText = "position:fixed;right:10px;bottom:10px;z-index:2147483647;width:min(285px,calc(100vw - 20px));max-height:42vh;overflow:auto;background:white;color:#182634;border:1px solid #cbd5e1;border-radius:10px;box-shadow:0 5px 20px #0003;padding:9px;font:12px/1.4 system-ui,sans-serif";
  panel.innerHTML = '<div style="display:flex;justify-content:space-between;align-items:center"><b>OBS veri toplayıcı</b><button data-close>×</button></div>' +
    '<p data-status style="margin:7px 0;color:#475569"></p><div style="display:flex;gap:5px;flex-wrap:wrap">' +
    '<button data-start>Topla</button><button data-stop hidden>Durdur</button><button data-download>JSON indir</button></div>' +
    '<details data-details hidden style="margin-top:6px"><summary>Atlanan kayıtlar</summary><p data-issues style="white-space:pre-line"></p></details>';
  doc.body.appendChild(panel);
  panel.querySelectorAll("button").forEach((b) => {
    b.style.cssText = "border:0;border-radius:6px;background:#e2e8f0;color:#172b3a;padding:7px 10px;font-weight:600;cursor:pointer";
  });
  const status = panel.querySelector("[data-status]");
  const start = panel.querySelector("[data-start]");
  const stop = panel.querySelector("[data-stop]");
  const download = panel.querySelector("[data-download]");
  const say = (text) => { status.textContent = text; };
  const update = () => {
    start.disabled = running; stop.hidden = !running; download.disabled = running || !saved.length;
  };
  say("Topla düğmesiyle erişilebilen tüm dönemler sırayla okunur. Yerel toplam " + saved.length + " kayıt.");
  update();
  const scanCourses = async (term, issues, progress) => {
    const entries = links().map((el) => ({
      id: el.id, doc: el.ownerDocument,
      code: cleanCode(norm(el.closest(".mb-1")?.innerText || el.parentElement?.innerText))
    }));
    const rows = [];
    if (!entries.length) issues.push(term + " · Ders listesi boş.");
    for (let i = 0; i < entries.length && !cancelled; i++) {
      if (!await closeModal()) { issues.push(term + " · İstatistik penceresi kapanmadı."); break; }
      const entry = entries[i];
      const link = docs().map((d) => d.getElementById(entry.id)).find(Boolean);
      if (!link) { issues.push(term + " · " + (entry.code || entry.id) + " düğmesi bulunamadı."); continue; }
      const before = statsBox();
      const beforeHtml = before?.innerHTML || "";
      const oldCode = before ? cleanCode(tableText(before.querySelector("#grdDers"), "Ders Kodu")) : "";
      let ended = false, manager = null;
      const end = () => { ended = true; };
      try {
        manager = worker.Sys?.WebForms?.PageRequestManager?.getInstance();
        manager?.add_endRequest(end);
      } catch (_) {}
      link.click();
      const opened = await waitFor(() => {
        const box = statsBox();
        const code = box ? cleanCode(tableText(box.querySelector("#grdDers"), "Ders Kodu")) : "";
        const refreshed = box && (ended || box !== before || box.innerHTML !== beforeHtml);
        return visible("#UtModal_close") && refreshed && code && (entry.code ? code === entry.code : code !== oldCode);
      }, 8000);
      try { manager?.remove_endRequest(end); } catch (_) {}
      const row = opened && current() === term ? readStats(term) : null;
      if (row) {
        rows.push(row);
        if (rows.length % 5 === 0) persist(rows.slice(-5));
      }
      else issues.push(term + " · " + (entry.code || entry.id) + " okunamadı.");
      progress(i + 1, entries.length);
    }
    await closeModal();
    return rows;
  };
  const collect = async () => {
    if (running) return;
    running = true; cancelled = false; update();
    const issues = [];
    let readCount = 0, storageOk = true, incomplete = false;
    try {
      // Ayrı pencere, OBS tam sayfa yenilense bile toplayıcıyı açık tutar.
      worker = root.open(root.location.href, "obsHarfToplayici" + Date.now(), "popup,width=1100,height=800");
      if (!worker) throw new Error("OBS penceresi açılamadı. Tarayıcıda bu site için açılır pencerelere izin verip tekrar dene.");
      say("OBS penceresi hazırlanıyor…");
      const ready = await waitFor(() => docs().length && controls() && targets().length, 35000);
      if (!ready) throw new Error("OBS’de yıl ve yarıyıl seçimleri bulunamadı. Not listesi sayfasının yeni pencerede açıldığını kontrol et.");
      const plan = targets();
      for (let i = 0; i < plan.length && !cancelled; i++) {
        const term = plan[i];
        say("Liste " + (i + 1) + "/" + plan.length + " hazırlanıyor…");
        if (!await closeModal() || !await selectTarget(term)) {
          issues.push(term + " · Liste güvenli biçimde yenilenemedi.");
          incomplete = true;
          break;
        }
        const rows = await scanCourses(term, issues, (n, total) =>
          say("Liste " + (i + 1) + "/" + plan.length + " · Ders " + n + "/" + total + " · Toplam " + saved.length));
        readCount += rows.length;
        storageOk = persist(rows) && storageOk;
      }
      const details = panel.querySelector("[data-details]");
      details.hidden = !issues.length;
      panel.querySelector("[data-issues]").textContent = issues.join("\n");
      say((cancelled ? "Tarama durduruldu. " : incomplete ? "Tarama kısmen tamamlandı. " : "Tarama tamamlandı. ") +
        saved.length + " kayıt hazır · bu taramada " + readCount + " okundu · " + issues.length + " atlandı." +
        (storageOk ? " JSON indirebilirsin." : " Tarayıcıya kaydedilemedi, JSON’u şimdi indir."));
    } catch (err) { say(err.message || "Tarama durdu."); }
    finally {
      try { worker?.close(); } catch (_) {}
      worker = null; running = false; update();
    }
  };
  start.addEventListener("click", collect);
  stop.addEventListener("click", () => { cancelled = true; say("Tarama durduruluyor…"); });
  panel.querySelector("[data-close]").addEventListener("click", () => {
    cancelled = true; try { worker?.close(); } catch (_) {} panel.remove();
  });
  let exportIndex = 0;
  download.addEventListener("click", () => {
    if (!saved.length) return;
    // Gönderim formunun kayıt ve boyut sınırına uygun dosyalar oluşturur.
    const parts = [];
    let part = [];
    for (const row of saved) {
      const next = [...part, row];
      if (part.length && (next.length > 300 || JSON.stringify(next).length > 240000)) {
        parts.push(part); part = [row];
      } else part = next;
    }
    if (part.length) parts.push(part);
    if (exportIndex >= parts.length) exportIndex = 0;
    const index = exportIndex;
    const url = URL.createObjectURL(new Blob([JSON.stringify(parts[index])], { type: "application/json" }));
    const a = doc.createElement("a"); a.href = url;
    a.download = "obs-harf-notlari-tumu" + (parts.length > 1 ? "-parca-" + (index + 1) : "") + ".json";
    a.click();
    if (parts.length > 1) {
      exportIndex = index + 1;
      download.textContent = exportIndex < parts.length ? "Sonraki JSON" : "JSON indir";
      say((index + 1) + "/" + parts.length + " dosya indirildi. Her dosyayı formdan ayrı gönder.");
      if (exportIndex >= parts.length) exportIndex = 0;
    } else say(saved.length + " kayıt tek JSON dosyasına indirildi.");
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
})();

