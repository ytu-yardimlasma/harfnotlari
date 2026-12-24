/*
 * OBS Harf Notu Toplayıcı v4 · kontrollü sürüm
 * OBS'de ders notlarının listesi açıkken F12 > Console'a yapıştırın.
 * Yalnızca sayfada görünen ders istatistiği tablosunu okur. Veriler bu
 * tarayıcıda saklanır; herhangi bir sunucuya gönderilmez.
 */
(() => {
  "use strict";
  const KEY = "obs_istatistik_arsiv_v4";
  const PANEL_ID = "obs-toplayici-v4fix";
  const LETTERS = new Set(["AA", "BA", "BB", "CB", "CC", "DC", "DD", "FD", "FF", "F0", "VF", "NA"]);
  let pending = [];
  let rootWindow = window;
  try { if (window.top?.document) rootWindow = window.top; } catch (_) {}
  const rootDoc = rootWindow.document;
  const getDocs = () => {
    const out = [], seen = new Set();
    const walk = (doc) => {
      if (!doc || seen.has(doc)) return;
      seen.add(doc); out.push(doc);
      for (const frame of doc.querySelectorAll("iframe,frame")) { try { walk(frame.contentDocument); } catch (_) {} }
    };
    walk(rootDoc); return out;
  };
  const findEl = (selector) => getDocs().map((d) => d.querySelector(selector)).find(Boolean) || null;
  const findVisibleEl = (selector) => getDocs().map((d) => d.querySelector(selector)).find((el) => el?.getClientRects().length) || null;
  const norm = (s) => (s || "").replace(/\u00a0/g, " ").replace(/[ \t]+/g, " ").trim();
  const num = (s) => { const t = norm(s).replace(",", "."); return /^\d+(?:\.\d+)?$/.test(t) ? Number(t) : null; };
  const load = () => { try { const x = JSON.parse(localStorage.getItem(KEY) || "[]"); return Array.isArray(x) ? x : []; } catch (_) { return []; } };
  const save = (x) => localStorage.setItem(KEY, JSON.stringify(x));
  rootDoc.getElementById(PANEL_ID)?.remove();
  rootDoc.getElementById("obs-toplayici-v4")?.remove();

  const panel = rootDoc.createElement("section"); panel.id = PANEL_ID;
  panel.style.cssText = "position:fixed;right:10px;bottom:10px;z-index:2147483647;width:min(310px,calc(100vw - 20px));max-height:45vh;overflow:auto;background:#fff;color:#14202b;border:1px solid #cbd5e1;border-radius:10px;box-shadow:0 6px 24px #0004;padding:8px;font:12px/1.4 system-ui,sans-serif";
  panel.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center"><b>OBS veri toplayıcı</b><button data-x style="padding:3px 8px">×</button></div><div data-main><p data-status style="margin:7px 0;color:#475569">Ders listesi açıkken başlayabilirsin. Veriler sadece bu tarayıcıda kalır.</p><div style="display:flex;flex-wrap:wrap;gap:5px"><button data-scan>Tüm dönemleri topla</button><button data-approve disabled>Önizlemeyi kaydet</button><button data-export>JSON indir</button><button data-copy>JSON kopyala</button></div><p data-summary style="white-space:pre-line;margin:7px 0;color:#475569"></p><small>Bu araç OBS’ye giriş bilgisi göndermez ve veriyi otomatik yüklemez.</small></div>`;
  rootDoc.body.appendChild(panel);
  const warning = rootDoc.createElement("p");
  warning.style.cssText = "margin:7px 0;padding:7px;border-radius:6px;background:#fff3cd;color:#684500;font-weight:600";
  panel.querySelector("[data-status]").before(warning);
  const showTabWarning = () => {
    warning.textContent = rootDoc.hidden
      ? "OBS sekmesi arka planda. Taramaya devam etmek için bu sekmeye dön."
      : "Tarama boyunca OBS sekmesini kapatma veya değiştirme. Tarama yavaşlayabilir ya da duraklayabilir.";
  };
  showTabWarning();
  rootDoc.addEventListener("visibilitychange", showTabWarning);
  const status = panel.querySelector("[data-status]"), summary = panel.querySelector("[data-summary]");
  panel.querySelectorAll("button").forEach((b) => { b.style.cssText += ";border:0;border-radius:6px;background:#e7edf2;color:#172b3a;padding:7px 9px;font-weight:600;cursor:pointer"; });
  const say = (s) => { status.textContent = s; };
  const cleanCode = (s) => norm(s).match(/[A-ZÇĞİÖŞÜ]{2,8}\s*\d{3,5}/i)?.[0].replace(/\s+/g, "").toUpperCase() || "";
  const activeStatsBox = () => getDocs().map((d) => d.getElementById("UpdatePanel1")).find((x) => x?.querySelector("#grdNotlar")) || null;
  const tableText = (table, label) => {
    for (const tr of table?.querySelectorAll("tr") || []) {
      const cells = [...tr.querySelectorAll("th,td")].map((c) => norm(c.innerText));
      if (cells[0]?.toLocaleLowerCase("tr").includes(label.toLocaleLowerCase("tr"))) return cells[1] || "";
    }
    return "";
  };
  const readRanges = (table) => {
    const rows = [];
    for (const tr of table?.querySelectorAll("tr") || []) {
      const cells = [...tr.querySelectorAll("th,td")].map((c) => norm(c.innerText));
      const grade = cells[0]?.toUpperCase();
      if (!LETTERS.has(grade)) continue;
      const countCell = tr.querySelector('[id*="lblOgrSay"]')?.innerText;
      const count = num(countCell ?? cells.at(-2));
      if (count === null) continue;
      rows.push({ harf: grade, min: num(cells[1]), max: num(cells[2]), sayi: count });
    }
    return rows;
  };
  const parseOpenStats = () => {
    const box = activeStatsBox();
    if (!box || !box.querySelector("#grdNotlar")) return null;
    const meta = box.querySelector("#grdDers");
    const code = cleanCode(tableText(meta, "Ders Kodu"));
    const name = tableText(meta, "Ders Adı") || tableText(meta, "Ders Adi");
    const teacher = tableText(meta, "Öğretim Elemanı") || tableText(meta, "Ogretim Elemani");
    const programName = tableText(box.querySelector("#grdExamRules"), "Yönetmelik/Müfredat Adı");
    const program = /İngilizce|English/i.test(programName) ? "en" : /Yabancı Diller|Modern Diller|MDR/i.test(programName) ? "uss" : "tr";
    const term = getDocs().flatMap((d) => [...d.querySelectorAll("select")]).map((s) => norm(s.options[s.selectedIndex]?.text)).find((x) => /20\d{2}\s*[-–]\s*20\d{2}.*(?:Güz|Bahar|Yaz)/i.test(x)) || "";
    const stats = box.querySelector("#grdIst");
    const stat = label => tableText(stats, label);
    const final = readRanges(box.querySelector("#grdNotlar"));
    const but = readRanges(box.querySelector("#grdNotlarBut"));
    if (!code || !name || !final.length) return null;
    return { dersKodu: code, altKod: "", program, dersAdi: name, fakulte: tableText(meta, "Fakülte Program"), kategori: program, donem: term, hoca: teacher, subeNotu: "", degerlendirme: stat("Değerlendirme Şekli"), degistirildi: false, sonucTarihi: stat("Sonuç Durum Tarihi"), ortalama: num(stat("Sınıf Ortalaması")), stdSapma: num(stat("Standart Sapma")), katilan: num(stat("Sınava Katılan Öğrenci Sayısı")), ortKatilan: num(stat("Sınıf Ort.Katılan Öğr.Sayısı")), duzey: stat("Sınıf Düzeyi"), hasTScore: false, butTarihi: "", butKatilan: null, final: [{ value: final, Count: final.length }], but: but.length ? [{ value: but, Count: but.length }] : [{ value: [], Count: 0 }], sinavlar: [{ value: [], Count: 0 }] };
  };
  // Aynı kayıt farklı sırada gelse de aynı imzayı üretir.
  const identity = r => {
    const p = termOf(r.donem);
    return JSON.stringify([cleanCode(r.dersKodu), termName(p.year, p.season) || norm(r.donem),
      norm(r.program).toLowerCase(), norm(r.hoca).toLocaleLowerCase("tr-TR")]);
  };
  const gradeKey = value => {
    const rows = Array.isArray(value) && Array.isArray(value[0]?.value) ? value[0].value : (Array.isArray(value) ? value : []);
    return rows.map(r => [norm(r.harf).toUpperCase(), r.min ?? null, r.max ?? null, r.sayi ?? null])
      .sort((a, b) => String(a[0]).localeCompare(String(b[0])));
  };
  const signature = r => JSON.stringify([identity(r), gradeKey(r.final), gradeKey(r.but)]);
  const waitFor = async (condition, timeout = 12000) => {
    const end = Date.now() + timeout;
    while (Date.now() < end) { if (condition()) return true; await new Promise((r) => setTimeout(r, 250)); }
    return false;
  };
  const closeModal = async () => {
    const close = findVisibleEl("#UtModal_close");
    if (close) close.click();
    if (close) await waitFor(() => !findVisibleEl("#UtModal_close"), 2200);
  };
  // Dönem seçicileri varsa aynı sekmede sırayla kullanılır.
  const fold = (s) => norm(s).toLocaleLowerCase("tr-TR");
  const termOf = (s) => {
    const y = norm(s).match(/((?:19|20)\d{2})\s*[-–/]\s*((?:19|20)\d{2}|\d{2})/);
    const season = norm(s).match(/\b(güz|bahar|yaz)\b/i);
    return { year: y ? y[1] + "-" + (y[2].length === 2 ? y[1].slice(0, 2) + y[2] : y[2]) : "",
      season: season ? fold(season[1]) : "" };
  };
  const termName = (y, t) => y && t ? y + " " + t[0].toLocaleUpperCase("tr-TR") + t.slice(1) : "";
  const selectors = () => {
    const items = getDocs().flatMap(d => [...d.querySelectorAll("select")])
      .filter(el => !el.disabled && el.getClientRects().length)
      .map(el => ({ el, options: [...el.options].filter(o => !o.disabled)
        .map(o => ({ value: o.value, ...termOf(o.text) })) }));
    const best = fn => items.map(x => ({ ...x, matches: x.options.filter(fn) }))
      .filter(x => x.matches.length).sort((a,b) => b.matches.length - a.matches.length)[0];
    return { combined: best(o => o.year && o.season), year: best(o => o.year && !o.season),
      season: best(o => !o.year && o.season) };
  };
  const SESSION = "obs_v4guard_scan_progress";
  const readProgress = () => {
    try { return JSON.parse(rootWindow.sessionStorage.getItem(SESSION) || "null"); } catch (_) { return null; }
  };
  const writeProgress = p => rootWindow.sessionStorage.setItem(SESSION, JSON.stringify(p));
  const change = async (item, option) => {
    if (!item || !option) return false;
    if (item.el.value === option.value) return true;
    const old = findEl("#grdIst")?.innerHTML, oldDoc = item.el.ownerDocument;
    let done = false, mgr;
    const onEnd = () => { done = true; };
    try { mgr = rootWindow.Sys?.WebForms?.PageRequestManager?.getInstance(); mgr?.add_endRequest(onEnd); } catch (_) {}
    try {
      item.el.value = option.value;
      item.el.dispatchEvent(new rootWindow.Event("change", { bubbles: true }));
      return await waitFor(() => done || !oldDoc.isConnected ||
        (old && findEl("#grdIst")?.innerHTML !== old) ||
        !item.el.isConnected, 20000);
    } finally { try { mgr?.remove_endRequest(onEnd); } catch (_) {} }
  };
  const selectTermUnchecked = async t => {
    let c = selectors();
    if (c.combined) {
      return await change(c.combined, c.combined.matches.find(o => termName(o.year, o.season) === t));
    }
    const p = termOf(t);
    if (!await change(c.year, c.year?.matches.find(o => o.year === p.year))) return false;
    c = selectors();
    return await change(c.season, c.season?.matches.find(o => o.season === p.season));
  };
  const selectedTerm = () => {
    const c = selectors();
    const selected = item => item?.matches.find(o => o.value === item.el.value);
    const combined = selected(c.combined);
    if (combined) return termName(combined.year, combined.season);
    const y = selected(c.year), t = selected(c.season);
    return y && t ? termName(y.year, t.season) : "";
  };
  const selectTerm = async t => {
    if (selectedTerm() === t) return true;
    if (!await selectTermUnchecked(t)) return false;
    return await waitFor(() => selectedTerm() === t, 10000);
  };
  const scanVisible = async (term, issues) => {
    const links = () => getDocs().flatMap(d => [...d.querySelectorAll('a[id^="rptNotListesi_"][id$="_btnIstatistik"]')])
      .filter(a => a.getClientRects().length);
    const ids = links().map(a => a.id);
    const rows = [];
    if (!ids.length) { issues.push((term || "Liste") + " · Ders düğmesi bulunamadı."); return rows; }
    for (let i = 0; i < ids.length; i++) {
      let record = null;
      for (let attempt = 0; attempt < 2 && !record; attempt++) {
        await closeModal();
        if (findVisibleEl("#UtModal_close")) break;
        const link = links().find(a => a.id === ids[i]);
        if (!link) break;
        const code = cleanCode(link.closest(".mb-1")?.innerText || link.parentElement?.innerText || "");
        const before = activeStatsBox(), oldHtml = before?.innerHTML;
        let ended = false, manager;
        const end = () => { ended = true; };
        try { manager = rootWindow.Sys?.WebForms?.PageRequestManager?.getInstance(); manager?.add_endRequest(end); } catch (_) {}
        try {
          link.click();
          const ready = await waitFor(() => {
            const box = activeStatsBox();
            const actual = cleanCode(tableText(box?.querySelector("#grdDers"), "Ders Kodu"));
            return findVisibleEl("#UtModal_close") && box && actual && (!code || actual === code) &&
              (ended || box !== before || box.innerHTML !== oldHtml);
          }, 10000);
          if (ready) {
            const parsed = parseOpenStats();
            if (parsed && (!code || parsed.dersKodu === code)) record = { ...parsed, donem: term || parsed.donem };
          }
        } finally { try { manager?.remove_endRequest(end); } catch (_) {} }
      }
      if (record) rows.push(record);
      else issues.push((term || "Liste") + " · " + ids[i] + " okunamadı.");
      say((i + 1) + "/" + ids.length + " ders kontrol edildi · " + rows.length + " okundu.");
    }
    await closeModal();
    return rows;
  };
  const scan = async () => {
    const c = selectors();
    const plan = c.combined ? c.combined.matches.map(o => termName(o.year, o.season))
      : c.year && c.season ? c.year.matches.flatMap(y => c.season.matches.map(t => termName(y.year, t.season))) : [];
    if (!selectedTerm()) { say("Seçili dönem doğrulanamadı. Not listesinde yıl ve dönem seçimini kontrol et."); return; }
    let progress = readProgress();
    if (!progress || !Array.isArray(progress.plan)) {
      progress = { plan: [...new Set(plan.length ? plan : [""])], done: [], rows: [], issues: [] };
      writeProgress(progress);
    }
    for (const term of progress.plan) {
      if (progress.done.includes(term)) continue;
      if (term && !await selectTerm(term)) {
        say("Dönem değiştirilemedi. İlerleme saklandı; tekrar tara düğmesine basabilirsin.");
        return;
      }
      if (selectedTerm() !== term) { say("Dönem doğrulanamadı; tarama durduruldu."); return; }
      const rows = await scanVisible(term, progress.issues);
      if (selectedTerm() !== term) { say("Tarama sırasında dönem değişti. Bu dönemin kayıtları eklenmedi."); return; }
      progress.rows.push(...rows);
      progress.done.push(term);
      writeProgress(progress);
    }
    const all = load(), known = new Set(all.map(signature));
    pending = [];
    let duplicate = 0, conflicts = 0;
    const byIdentity = new Set(all.map(identity));
    for (const r of progress.rows) {
      if (known.has(signature(r))) duplicate++;
      else {
        if (byIdentity.has(identity(r))) conflicts++;
        pending.push(r); known.add(signature(r)); byIdentity.add(identity(r));
      }
    }
    const approve = panel.querySelector("[data-approve]");
    approve.disabled = !pending.length;
    summary.textContent = "Önizleme: " + progress.rows.length + " ders okundu; " + pending.length +
      " yeni kayıt, " + duplicate + " tekrar. " + conflicts + " farklı dağılımlı eşleşme. " + progress.issues.length + " okunamayan ders." +
      (progress.issues.length ? "\n" + progress.issues.join("\n") : "");
    say(pending.length ? "Önizlemeyi kaydet düğmesine bas." : "Yeni kayıt bulunamadı.");
    rootWindow.sessionStorage.removeItem(SESSION);
  };
  const download = () => { const data = load(); if (!data.length) return say("İndirilecek kayıt yok."); const a = rootDoc.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" })); a.download = "obs-harf-notlari.json"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); };
  panel.addEventListener("click", async (e) => {
    if (e.target.closest("[data-x]")) { rootDoc.removeEventListener("visibilitychange", showTabWarning); panel.remove(); }
    if (e.target.closest("[data-scan]")) { e.target.disabled = true; try { await scan(); } catch (err) { say(`Tarama durdu: ${err.message}`); } finally { const b = panel.querySelector("[data-scan]"); if (b) b.disabled = false; } }
    if (e.target.closest("[data-approve]")) { const all = load(), known = new Set(all.map(signature)); const fresh = pending.filter((r) => !known.has(signature(r))); save([...all, ...fresh]); pending = []; panel.querySelector("[data-approve]").disabled = true; summary.textContent = `Onaylandı: ${fresh.length} kayıt yerel olarak kaydedildi. Toplam ${all.length + fresh.length}. JSON indirip kendin paylaşabilirsin.`; say("Kaydedildi; istersen şimdi JSON indir."); }
    if (e.target.closest("[data-export]")) download();
    if (e.target.closest("[data-copy]")) { try { await rootWindow.navigator.clipboard.writeText(JSON.stringify(load(), null, 2)); say("JSON panoya kopyalandı."); } catch (_) { say("Pano izni yok; JSON indir düğmesini kullan."); } }
  });
  summary.textContent = `Yerel kayıt: ${load().length}`;
})();
