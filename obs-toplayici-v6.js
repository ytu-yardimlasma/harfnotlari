/*
 * OBS Harf Notu Toplayıcı v6
 * OBS'de ders notlarının listesi açıkken F12 > Console'a yapıştırın.
 * Yalnızca sayfada görünen ders istatistiği tablosunu okur. Veriler bu
 * tarayıcıda saklanır; herhangi bir sunucuya gönderilmez.
 */
(() => {
  "use strict";
  const KEY_PREFIX = "obs_istatistik_arsiv_v5::";
  const LEGACY_KEY = "obs_istatistik_arsiv_v4";
  const PANEL_ID = "obs-toplayici-v6";
  const LETTERS = new Set(["AA", "BA", "BB", "CB", "CC", "DC", "DD", "FD", "FF", "F0", "VF", "NA"]);
  let pending = [];
  let currentScan = [];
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
  const num = (s) => { const t = norm(s).replace(/\./g, "").replace(",", "."); return /^\d+(?:\.\d+)?$/.test(t) ? Number(t) : null; };
  const readArray = (key) => { try { const x = JSON.parse(localStorage.getItem(key) || "[]"); return Array.isArray(x) ? x : []; } catch (_) { return []; } };
  const termKey = (term) => KEY_PREFIX + encodeURIComponent(term);
  const loadTerm = (term) => {
    const rows = [...readArray(termKey(term)), ...readArray(LEGACY_KEY).filter((r) => norm(r.donem) === term)];
    return [...new Map(rows.map((r) => [signature(r), r])).values()];
  };
  const allTerms = () => {
    const found = new Set(readArray(LEGACY_KEY).map((r) => norm(r.donem)).filter(Boolean));
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key?.startsWith(KEY_PREFIX)) {
        try { found.add(decodeURIComponent(key.slice(KEY_PREFIX.length))); } catch (_) {}
      }
    }
    return [...found];
  };
  const allRecords = () => allTerms().flatMap((term) => loadTerm(term));
  const saveTerm = (term, rows) => localStorage.setItem(termKey(term), JSON.stringify(rows));
  rootDoc.getElementById(PANEL_ID)?.remove();
  rootDoc.getElementById("obs-toplayici-v5")?.remove();
  rootDoc.getElementById("obs-toplayici-v4")?.remove();

  const panel = rootDoc.createElement("section"); panel.id = PANEL_ID;
  panel.style.cssText = "position:fixed;right:10px;bottom:10px;z-index:2147483647;width:min(310px,calc(100vw - 20px));max-height:45vh;overflow:auto;background:#fff;color:#14202b;border:1px solid #cbd5e1;border-radius:10px;box-shadow:0 6px 24px #0004;padding:8px;font:12px/1.4 system-ui,sans-serif";
  panel.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center"><b>OBS veri toplayıcı · dönemlere göre kayıt</b><button data-x style="padding:3px 8px">×</button></div><div data-main><p data-status style="margin:7px 0;color:#475569">OBS’de bir dönem seç, dersleri tara ve her dönemi ayrı dosya indir. Genel toplam bu tarayıcıda tutulur.</p><div style="display:flex;flex-wrap:wrap;gap:5px"><button data-scan>Bu dönemdeki dersleri oku</button><button data-approve disabled>Bu dönemi kaydet</button><select data-term aria-label="Dönem seç" style="padding:6px;border:1px solid #cbd5e1;border-radius:6px"></select><button data-export>Dönem JSON indir</button></div><p data-summary style="white-space:pre-line;margin:7px 0;color:#475569"></p><small>Her dönem ayrı tutulur. Yerel kayıt siteye otomatik gönderilmez.</small></div>`;
  rootDoc.body.appendChild(panel);
  const status = panel.querySelector("[data-status]"), summary = panel.querySelector("[data-summary]");
  panel.querySelectorAll("button").forEach((b) => { b.style.cssText += ";border:0;border-radius:6px;background:#e7edf2;color:#172b3a;padding:7px 9px;font-weight:600;cursor:pointer"; });
  const say = (s) => { status.textContent = s; };
  const mergedTermRecords = (term) => [...new Map([...loadTerm(term), ...currentScan.filter((r) => norm(r.donem) === term)].map((r) => [signature(r), r])).values()];
  const renderTerms = (prefer = "") => {
    const select = panel.querySelector("[data-term]"), previous = prefer || select.value;
    const terms = [...new Set([...allTerms(), ...currentScan.map((r) => norm(r.donem)).filter(Boolean)])].sort((a, b) => b.localeCompare(a, "tr"));
    select.replaceChildren(...terms.map((term) => {
      const option = rootDoc.createElement("option");
      option.value = term;
      const hasSemester = /\b(?:Güz|Bahar|Yaz)\b/i.test(term);
      option.textContent = `${term}${hasSemester ? "" : " · yarıyıl bilgisi eksik"} · ${mergedTermRecords(term).length} kayıt`;
      return option;
    }));
    if (terms.includes(previous)) select.value = previous;
    panel.querySelector("[data-export]").disabled = !terms.length;
  };
  const recordsForSelectedTerm = () => {
    const term = panel.querySelector("[data-term]").value;
    return term ? mergedTermRecords(term) : [];
  };
  const termParts = (text) => {
    const value = norm(text);
    const match = value.match(/\b((?:19|20)\d{2})\s*[-–/]\s*((?:(?:19|20)\d{2})|\d{2})\b/);
    if (!match) return { year: "", semester: "" };
    const start = match[1];
    let end = match[2];
    if (end.length === 2) end = start.slice(0, 2) + end;
    const semester = value.match(/\b(güz|bahar|yaz)\b/i)?.[1] || "";
    const normalizedSemester = semester ? semester[0].toLocaleUpperCase("tr-TR") + semester.slice(1).toLocaleLowerCase("tr-TR") : "";
    return { year: `${start}-${end}`, semester: normalizedSemester };
  };
  const currentTerm = () => {
    const selections = getDocs().flatMap((d) => [...d.querySelectorAll("select")].map((s) => ({
      text: norm(s.options[s.selectedIndex]?.text || s.value),
      label: norm(`${s.getAttribute("aria-label") || ""} ${s.getAttribute("title") || ""} ${s.name || ""} ${s.id || ""}`)
    }))).filter((x) => x.text);
    for (const item of selections) {
      const parts = termParts(item.text);
      if (parts.year && parts.semester) return `${parts.year} ${parts.semester}`;
    }
    const yearItem = selections.find((x) => termParts(x.text).year);
    const semesterItem = selections.find((x) => /\b(güz|bahar|yaz)\b/i.test(x.text));
    if (yearItem && semesterItem) {
      const year = termParts(yearItem.text).year;
      const semester = semesterItem.text.match(/\b(güz|bahar|yaz)\b/i)?.[1];
      return `${year} ${semester[0].toLocaleUpperCase("tr-TR") + semester.slice(1).toLocaleLowerCase("tr-TR")}`;
    }
    return "";
  };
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
    const term = currentTerm();
    const final = readRanges(box.querySelector("#grdNotlar"));
    const but = readRanges(box.querySelector("#grdNotlarBut"));
    if (!code || !name || !final.length) return null;
    return { dersKodu: code, altKod: "", program, dersAdi: name, fakulte: tableText(meta, "Fakülte Program"), kategori: program, donem: term, hoca: teacher, subeNotu: "", degerlendirme: "", degistirildi: false, sonucTarihi: "", ortalama: null, stdSapma: null, katilan: null, ortKatilan: null, duzey: "", hasTScore: false, butTarihi: "", butKatilan: null, final: [{ value: final, Count: final.length }], but: but.length ? [{ value: but, Count: but.length }] : [{ value: [], Count: 0 }], sinavlar: [{ value: [], Count: 0 }] };
  };
  const signature = (r) => JSON.stringify([r.dersKodu, r.donem, r.program, norm(r.hoca).toLocaleLowerCase("tr"), r.final, r.but]);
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
  const scan = async () => {
    const selectedTerm = currentTerm();
    if (!selectedTerm) return say("OBS’de akademik dönem seçimini kontrol et. Dönem okunamadığı için kayıt karışmasın diye tarama başlatılmadı.");
    const ids = getDocs().flatMap((d) => [...d.querySelectorAll('a[id^="rptNotListesi_"][id$="_btnIstatistik"]')].map((a) => ({ id: a.id, doc: d })));
    if (!ids.length) return say("Ders kartı düğmeleri bulunamadı. Ders notu listesi açık mı?");
    say(`${ids.length} ders bulundu; sırayla okunuyor. Bu sırada sekmeyi kapatma.`);
    const collected = [];
    const issues = [];
    for (let i = 0; i < ids.length; i++) {
      await closeModal();
      if (findVisibleEl("#UtModal_close")) {
        issues.push(`${i + 1}/${ids.length}: istatistik penceresi kapanmadı; tarama güvenli biçimde durduruldu.`);
        break;
      }
      const link = ids[i].doc.getElementById(ids[i].id);
      if (!link) { issues.push(`${ids[i].id}: ders düğmesi yenilendi, atlandı.`); continue; }
      const cardText = norm(link.closest(".mb-1")?.innerText || link.parentElement?.innerText || "");
      const expectedCode = cleanCode(cardText);
      const beforeBox = activeStatsBox();
      const beforeCode = beforeBox ? cleanCode(tableText(beforeBox.querySelector("#grdDers"), "Ders Kodu")) : "";
      link.click();
      const opened = await waitFor(() => {
        const close = findVisibleEl("#UtModal_close"), box = activeStatsBox();
        if (!close || !box) return false;
        const currentCode = cleanCode(tableText(box.querySelector("#grdDers"), "Ders Kodu"));
        return expectedCode ? currentCode === expectedCode : !!currentCode && currentCode !== beforeCode;
      }, 7000);
      if (!opened) { issues.push(`${i + 1}/${ids.length}: ${expectedCode || ids[i].id} için istatistik açılmadı ya da ders kodu eşleşmedi; atlandı.`); continue; }
      const record = parseOpenStats();
      if (record && record.donem !== selectedTerm) issues.push(`${i + 1}/${ids.length}: OBS dönemi ile kayıt dönemi eşleşmedi; ${expectedCode || "ders"} atlandı.`);
      else if (record && (!expectedCode || record.dersKodu === expectedCode)) collected.push(record); else issues.push(`${i + 1}/${ids.length}: istatistik açıldı ama kartla eşleşmedi veya harf dağılımı yok; atlandı.`);
      say(`${i + 1}/${ids.length} ders kontrol edildi…`);
    }
    await closeModal();
    currentScan = [...new Map(collected.map((r) => [signature(r), r])).values()];
    renderTerms(currentScan[0]?.donem || "");
    const savedForTerm = loadTerm(selectedTerm);
    const known = new Set(savedForTerm.map(signature));
    let added = 0, duplicate = 0;
    pending = [];
    for (const r of collected) { const key = signature(r); if (known.has(key)) duplicate++; else { pending.push(r); known.add(key); added++; } }
    const approve = panel.querySelector("[data-approve]"); approve.disabled = !pending.length;
    const lines = pending.slice(0, 18).map((r) => `• ${r.dersKodu} · ${r.dersAdi} · ${r.hoca || "hoca bilgisi yok"} · ${r.donem || "dönem bilgisi yok"}`);
    renderTerms(selectedTerm);
    const periodTotal = mergedTermRecords(selectedTerm).length;
    summary.textContent = `Bu dönem: ${selectedTerm}\nBu taramada ${collected.length} kayıt okundu · dönem toplamı ${periodTotal} · tüm dönemlerde ${allRecords().length} kayıt\nYeni: ${added} · aynı kayıt: ${duplicate} · okunamayan/uyumsuz: ${issues.length}${lines.length ? `\n${lines.join("\n")}` : ""}${pending.length > 18 ? `\n… ve ${pending.length - 18} kayıt daha` : ""}${issues.length ? `\nKontrol etmen gerekenler:\n${issues.join("\n")}` : ""}\nHer dönem ayrı tutulur. Siteye gönderim yapılmadı.`;
    say(added ? "Bu dönemi kontrol et; uygunsa ‘Bu dönemi kaydet’e bas." : "Yeni kayıt yok. Seçili dönemin JSON dosyasını yine indirebilirsin.");
  };
  const download = () => { const data = recordsForSelectedTerm(); if (!data.length) return say("Bu dönem için indirilecek kayıt yok."); const a = rootDoc.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" })); a.download = `obs-harf-notlari-${panel.querySelector("[data-term]").value.replace(/[^\w-]+/g, "-")}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); say(`${data.length} kayıt seçili dönem dosyasına indirildi; diğer dönemler ayrı kalır.`); };
  panel.addEventListener("click", async (e) => {
    if (e.target.closest("[data-x]")) panel.remove();
    if (e.target.closest("[data-scan]")) { e.target.disabled = true; try { await scan(); } catch (err) { say(`Tarama durdu: ${err.message}`); } finally { const b = panel.querySelector("[data-scan]"); if (b) b.disabled = false; } }
    if (e.target.closest("[data-approve]")) {
      const groups = new Map();
      for (const row of pending) { const term = norm(row.donem); if (!groups.has(term)) groups.set(term, []); groups.get(term).push(row); }
      let savedCount = 0;
      for (const [term, rows] of groups) {
        const merged = new Map([...loadTerm(term), ...rows].map((r) => [signature(r), r]));
        savedCount += rows.length;
        saveTerm(term, [...merged.values()]);
      }
      pending = []; panel.querySelector("[data-approve]").disabled = true; renderTerms(panel.querySelector("[data-term]").value);
      summary.textContent = `Bu döneme ${savedCount} yeni kayıt kaydedildi.\nBu dönemin toplamı: ${recordsForSelectedTerm().length} · tüm dönemlerde: ${allRecords().length}.\nHer dönem kendi yerel kaydında tutulur. JSON indirme yalnızca seçili dönemi alır.`;
      say("Dönem kaydedildi; seçili dönemin JSON dosyasını indirebilirsin.");
    }
    if (e.target.closest("[data-export]")) download();
  });
  renderTerms();
  summary.textContent = `Yerel kayıt toplamı: ${allRecords().length} · dönem sayısı: ${allTerms().length}.\nÖnce OBS’de bir dönem seçip ‘Bu dönemdeki dersleri oku’ düğmesine bas.`;
})();

