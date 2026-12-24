/*
 * OBS Harf Notu Toplayıcı v4
 * OBS'de ders notlarının listesi açıkken F12 > Console'a yapıştırın.
 * Yalnızca sayfada görünen ders istatistiği tablosunu okur. Veriler bu
 * tarayıcıda saklanır; herhangi bir sunucuya gönderilmez.
 */
(() => {
  "use strict";
  const KEY = "obs_istatistik_arsiv_v4";
  const PANEL_ID = "obs-toplayici-v4";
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
  const load = () => { try { const x = JSON.parse(localStorage.getItem(KEY) || "[]"); return Array.isArray(x) ? x : []; } catch (_) { return []; } };
  const save = (x) => localStorage.setItem(KEY, JSON.stringify(x));
  rootDoc.getElementById(PANEL_ID)?.remove();

  const panel = rootDoc.createElement("section"); panel.id = PANEL_ID;
  panel.style.cssText = "position:fixed;right:10px;bottom:10px;z-index:2147483647;width:min(310px,calc(100vw - 20px));max-height:45vh;overflow:auto;background:#fff;color:#14202b;border:1px solid #cbd5e1;border-radius:10px;box-shadow:0 6px 24px #0004;padding:8px;font:12px/1.4 system-ui,sans-serif";
  panel.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center"><b>OBS veri toplayıcı</b><button data-x style="padding:3px 8px">×</button></div><div data-main><p data-status style="margin:7px 0;color:#475569">Dönemleri ayrı JSON olarak indirebilirsin. Yerel kayıt siteye gönderilmez.</p><div style="display:flex;flex-wrap:wrap;gap:5px"><button data-scan>Tüm görünen dersleri oku</button><button data-approve disabled>Yerelde kaydet</button><select data-term aria-label="Dönem seç" style="padding:6px;border:1px solid #cbd5e1;border-radius:6px"></select><button data-export>Dönemi JSON indir</button><button data-copy>Dönemi JSON kopyala</button></div><p data-summary style="white-space:pre-line;margin:7px 0;color:#475569"></p><small>Bu araç OBS parolası istemez. Kaydetme yalnızca bu tarayıcıya yazar; siteye göndermez.</small></div>`;
  rootDoc.body.appendChild(panel);
  const status = panel.querySelector("[data-status]"), summary = panel.querySelector("[data-summary]");
  panel.querySelectorAll("button").forEach((b) => { b.style.cssText += ";border:0;border-radius:6px;background:#e7edf2;color:#172b3a;padding:7px 9px;font-weight:600;cursor:pointer"; });
  const say = (s) => { status.textContent = s; };
  const renderTerms = (prefer = "") => {
    const select = panel.querySelector("[data-term]"), previous = prefer || select.value;
    const terms = [...new Set([...load(), ...currentScan].map((r) => norm(r.donem)).filter(Boolean))].sort((a, b) => b.localeCompare(a, "tr"));
    select.replaceChildren(...terms.map((term) => { const option = rootDoc.createElement("option"); option.value = term; option.textContent = term; return option; }));
    if (terms.includes(previous)) select.value = previous;
    panel.querySelector("[data-export]").disabled = !terms.length;
    panel.querySelector("[data-copy]").disabled = !terms.length;
  };
  const recordsForSelectedTerm = () => {
    const term = panel.querySelector("[data-term]").value;
    const unique = new Map();
    for (const record of [...load(), ...currentScan]) if (record.donem === term) unique.set(signature(record), record);
    return [...unique.values()];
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
    const term = getDocs().flatMap((d) => [...d.querySelectorAll("select")]).map((s) => norm(s.options[s.selectedIndex]?.text)).find((x) => /20\d{2}\s*[-–]\s*20\d{2}.*(?:Güz|Bahar|Yaz)/i.test(x)) || "";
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
      if (record && (!expectedCode || record.dersKodu === expectedCode)) collected.push(record); else issues.push(`${i + 1}/${ids.length}: istatistik açıldı ama kartla eşleşmedi veya harf dağılımı yok; atlandı.`);
      say(`${i + 1}/${ids.length} ders kontrol edildi…`);
    }
    await closeModal();
    currentScan = [...new Map(collected.map((r) => [signature(r), r])).values()];
    renderTerms(currentScan[0]?.donem || "");
    const all = load();
    const known = new Set(all.map(signature));
    let added = 0, duplicate = 0;
    pending = [];
    for (const r of collected) { const key = signature(r); if (known.has(key)) duplicate++; else { pending.push(r); known.add(key); added++; } }
    const approve = panel.querySelector("[data-approve]"); approve.disabled = !pending.length;
    const lines = pending.slice(0, 18).map((r) => `• ${r.dersKodu} · ${r.dersAdi} · ${r.hoca || "hoca bilgisi yok"} · ${r.donem || "dönem bilgisi yok"}`);
    summary.textContent = `Sonuç: ${ids.length} ders düğmesi bulundu, ${collected.length} istatistik okundu.\nYeni: ${added} · bu tarayıcıda zaten kayıtlı/tekrar: ${duplicate} · okunamayan/dağılımı olmayan: ${issues.length}\nBu taramadaki dönem: ${currentScan[0]?.donem || "dönem okunamadı"} · dönem dosyasında ${currentScan.length} benzersiz kayıt olacak.\n${lines.join("\n")}${pending.length > 18 ? `\n… ve ${pending.length - 18} kayıt daha` : ""}${issues.length ? `\nAtlananlar:\n${issues.join("\n")}` : ""}\nOnaylayınca yalnızca bu tarayıcıya kaydedilir; siteye gönderilmez.`;
    say(added ? "Dersleri kontrol et; uygunsa ‘Yerelde kaydet’e bas." : "Yeni kayıt yok. Var olanları JSON indirip paylaşabilirsin.");
  };
  const download = () => { const data = recordsForSelectedTerm(); if (!data.length) return say("Bu dönem için indirilecek kayıt yok."); const a = rootDoc.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" })); a.download = `obs-harf-notlari-${panel.querySelector("[data-term]").value.replace(/[^\w-]+/g, "-")}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); say(`${data.length} kayıt seçili dönem dosyasına indirildi; diğer dönemler ayrı kalır.`); };
  panel.addEventListener("click", async (e) => {
    if (e.target.closest("[data-x]")) panel.remove();
    if (e.target.closest("[data-scan]")) { e.target.disabled = true; try { await scan(); } catch (err) { say(`Tarama durdu: ${err.message}`); } finally { const b = panel.querySelector("[data-scan]"); if (b) b.disabled = false; } }
    if (e.target.closest("[data-approve]")) { const all = load(), known = new Set(all.map(signature)); const fresh = pending.filter((r) => !known.has(signature(r))); save([...all, ...fresh]); pending = []; panel.querySelector("[data-approve]").disabled = true; renderTerms(); summary.textContent = `Onaylandı: ${fresh.length} kayıt bu tarayıcıya kaydedildi. Toplam yerel kayıt: ${all.length + fresh.length}. Dönem dosyalarını seçip ayrı ayrı indirebilirsin; siteye gönderilmedi.`; say("Yerel kayıt tamamlandı; dönem dosyasını seçip indir."); }
    if (e.target.closest("[data-export]")) download();
    if (e.target.closest("[data-copy]")) { const data = recordsForSelectedTerm(); if (!data.length) return say("Bu dönem için kopyalanacak kayıt yok."); try { await rootWindow.navigator.clipboard.writeText(JSON.stringify(data, null, 2)); say(`${data.length} kayıt seçili dönemin JSON’u olarak kopyalandı.`); } catch (_) { say("Pano izni yok; Dönemi JSON indir düğmesini kullan."); } }
  });
  renderTerms();
  summary.textContent = `Yerel kayıt: ${load().length}. Dönemleri yukarıdaki listeden ayrı ayrı indir.`;
})();

