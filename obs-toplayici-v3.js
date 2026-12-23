/*
 * OBS Harf Notu Toplayıcı v3
 * Kullanım: OBS ders istatistiği açıkken geliştirici konsoluna bu dosyanın
 * içeriğini yapıştırıp çalıştırın. Veriler yalnızca tarayıcının localStorage
 * alanında tutulur; hiçbir sunucuya gönderilmez.
 */
(() => {
  "use strict";
  const KEY = "obs_istatistik_arsiv_v3";
  const PANEL_ID = "obs-toplayici-v3";
  const GRADES = new Set(["AA", "BA", "BB", "CB", "CC", "DC", "DD", "FD", "FF", "F0", "VF", "NA"]);

  let rootWindow = window;
  try { if (window.top?.document) rootWindow = window.top; } catch (_) {}
  const rootDoc = rootWindow.document;
  rootDoc.getElementById(PANEL_ID)?.remove();
  const store = rootWindow.localStorage;
  const load = () => { try { const v = JSON.parse(store.getItem(KEY) || "[]"); return Array.isArray(v) ? v : []; } catch (_) { return []; } };
  const save = (v) => store.setItem(KEY, JSON.stringify(v));

  const documents = (doc, out = [], seen = new Set()) => {
    if (!doc || seen.has(doc)) return out;
    seen.add(doc);
    for (const frame of doc.querySelectorAll("iframe,frame")) {
      try { if (frame.contentDocument) documents(frame.contentDocument, out, seen); } catch (_) {}
    }
    out.push(doc);
    return out;
  };
  const docs = () => documents(rootDoc);
  const norm = (s) => (s || "").replace(/\u00a0/g, " ").replace(/[ \t]+/g, " ").trim();
  const bodyText = (doc) => norm(doc.body?.innerText || "");
  const findStatsDoc = (all) => all.find((d) => /Harf Aralıkları|Harf Araliklari|Harf Notu Dağılımı/i.test(bodyText(d))) || null;
  const fieldAfter = (text, labels) => {
    for (const label of labels) {
      const re = new RegExp("(?:^|\\n)\\s*" + label + "\\s*:?\\s*([^\\n]+)", "i");
      const m = text.match(re);
      if (m?.[1]) return norm(m[1]);
    }
    return "";
  };
  const parseDistribution = (text, heading, ending) => {
    const start = text.search(heading);
    if (start < 0) return [];
    const from = start + text.slice(start).match(heading)[0].length;
    const tail = text.slice(from);
    const stop = tail.search(ending);
    const block = stop < 0 ? tail : tail.slice(0, stop);
    const rows = [];
    for (const line of block.split(/\r?\n/)) {
      const cells = line.split("\t").map((x) => norm(x));
      const grade = cells.find((x) => GRADES.has(x.toUpperCase()));
      if (!grade) continue;
      const nums = cells.filter((x) => /^\d+(?:[.,]\d+)?$/.test(x)).map((x) => Number(x.replace(",", ".")));
      if (!nums.length) continue;
      // Bazı OBS tablolarında iki ek HBN aralığı bulunur. Öğrenci sayısı son sütundadır.
      rows.push({ harf: grade.toUpperCase(), min: nums.length >= 3 ? nums[0] : null, max: nums.length >= 3 ? nums[1] : null, sayi: nums[nums.length - 1] });
    }
    return rows;
  };
  const pickTerm = (all, text) => {
    for (const d of all) for (const s of d.querySelectorAll("select")) {
      const option = s.options?.[s.selectedIndex];
      const val = norm(option?.text || s.value);
      if (/20\d{2}\s*[-–]\s*20\d{2}.*(Güz|Bahar|Yaz)/i.test(val)) return val;
    }
    return text.match(/20\d{2}\s*[-–]\s*20\d{2}\s*(?:Güz|Bahar|Yaz)(?:\s*Dönemi)?/i)?.[0] || "";
  };
  const cleanCode = (s) => (s || "").match(/\b[A-ZÇĞİÖŞÜ]{2,8}\s*\d{3,5}\b/i)?.[0]?.replace(/\s+/g, "").toUpperCase() || "";

  const style = (el, css) => { el.style.cssText = css; };
  const panel = rootDoc.createElement("section"); panel.id = PANEL_ID;
  style(panel, "position:fixed;right:8px;bottom:8px;z-index:2147483647;width:min(320px,calc(100vw - 16px));max-height:55vh;overflow:auto;background:#fff;color:#17202a;border:1px solid #cbd5e1;border-radius:9px;box-shadow:0 5px 18px #0004;padding:7px;font:12px/1.35 system-ui,sans-serif");
  panel.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;gap:6px"><strong>OBS toplayıcı</strong><div><button data-a="toggle" style="padding:4px 7px">Aç</button> <button data-a="close" title="Paneli kapat" style="padding:4px 7px">×</button></div></div><div data-body hidden><p data-status style="margin:6px 0;color:#475569">Hazır · kayıtlar bu tarayıcıda saklanır.</p><div style="display:flex;flex-wrap:wrap;gap:5px"><button data-a="capture">Dersi oku</button><button data-a="export">JSON indir</button><button data-a="copy">JSON kopyala</button><button data-a="csv">CSV indir</button><button data-a="clear" style="color:#b91c1c">Sil</button></div><div data-review style="display:none;border-top:1px solid #e2e8f0;margin-top:8px;padding-top:8px"></div><details style="margin-top:7px"><summary>Kayıt özeti</summary><div data-list style="font-size:11px;color:#475569"></div></details><small style="display:block;margin-top:7px;color:#64748b">Veri yalnızca bu tarayıcıda saklanır.</small></div>`;
  rootDoc.body.appendChild(panel);
  const body = panel.querySelector("[data-body]"), toggle = panel.querySelector('[data-a="toggle"]');
  const status = panel.querySelector("[data-status]"), review = panel.querySelector("[data-review]"), list = panel.querySelector("[data-list]");
  toggle.onclick = () => { body.hidden = !body.hidden; toggle.textContent = body.hidden ? "Aç" : "Daralt"; };
  const say = (m) => { status.textContent = m; };
  const buttonStyle = "border:0;border-radius:7px;background:#e2e8f0;color:#0f172a;padding:8px 9px;font-weight:600;cursor:pointer";
  panel.querySelectorAll("button").forEach((b) => { if (!b.style.color) style(b, buttonStyle); });
  const renderList = () => { const data = load(); list.textContent = data.length ? data.map((r, i) => `${i + 1}. ${r.dersKodu || "KOD EKSİK"} · ${r.dersAdi || "ad eksik"} · ${r.donem || "dönem eksik"} · ${r.program || "program?"}`).join("\n") : "Henüz kayıt yok."; list.style.whiteSpace = "pre-line"; };
  const download = (name, content, type) => { const a = rootDoc.createElement("a"); a.href = URL.createObjectURL(new Blob([content], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); };
  const escCsv = (x) => '"' + String(x ?? "").replace(/"/g, '""') + '"';

  const capture = () => {
    body.hidden = false; toggle.textContent = "Daralt";
    const all = docs(), d = findStatsDoc(all);
    if (!d) { say("İstatistik ekranını açıp yeniden deneyin; görünür harf dağılımı bulunamadı."); return; }
    const text = d.body?.innerText || "";
    const code = cleanCode(fieldAfter(text, ["Ders Kodu"])) || cleanCode(text);
    const name = fieldAfter(text, ["Ders Adı", "Ders Adi"]);
    const teacher = fieldAfter(text, ["Öğretim Elemanı", "Ogretim Elemani"]);
    const term = pickTerm(all, text);
    const program = /Metalurji ve Malzeme Mühendisliği[^\n]*(?:İngilizce|English)/i.test(text) ? "en" : /Metalurji ve Malzeme Mühendisliği Sınav Müfredatı/i.test(text) ? "tr" : /Yabancı Diller|Modern Diller Sınav Müfredatı|\bMDR\b/i.test(text) ? "uss" : "";
    const finalDagilimi = parseDistribution(text, /Harf Aralıkları Dağılımı/i, /\n\s*Final\s*\n/i);
    const butDagilimi = parseDistribution(text, /Bütünleme Harf Aralıkları Dağılımı/i, /\n\s*Bütünleme\s*\n/i);
    const record = { id: crypto.randomUUID?.() || String(Date.now()), capturedAt: new Date().toISOString(), dersKodu: code, dersAdi: name, hoca: teacher, donem: term, program, finalDagilimi, butDagilimi, hamMetin: text };
    review.style.display = "block";
    review.innerHTML = `<strong>Önizleme · dışa aktarmadan önce doğrula</strong><div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin:8px 0"></div><p data-rows style="font-size:12px;color:#475569"></p><div style="display:flex;gap:7px"><button data-save>Kaydet</button><button data-cancel>Vazgeç</button></div>`;
    const grid = review.querySelector("div");
    const inputs = {};
    [["dersKodu","Ders kodu"],["dersAdi","Ders adı"],["hoca","Öğretim elemanı"],["donem","Dönem"],["program","Program/kategori (tr, en, uss)"]].forEach(([key,label]) => {
      const wrap = rootDoc.createElement("label"); wrap.textContent = label; wrap.style.cssText = "display:flex;flex-direction:column;gap:3px;font-size:11px;color:#475569";
      const input = rootDoc.createElement("input"); input.value = record[key] || ""; input.style.cssText = "box-sizing:border-box;width:100%;padding:7px;border:1px solid #cbd5e1;border-radius:6px;color:#111"; inputs[key] = input; wrap.appendChild(input); grid.appendChild(wrap);
    });
    review.querySelector("[data-rows]").textContent = finalDagilimi.length || butDagilimi.length ? `Final: ${finalDagilimi.length} satır · Bütünleme: ${butDagilimi.length} satır. Öğrenci sayısı her satırdaki son sütundan alınıyor.` : "Harf satırları otomatik ayrıştırılamadı. Ham metin kaydedilecek; dağılımı sonradan kontrol et.";
    review.querySelector("[data-cancel]").onclick = () => { review.style.display = "none"; };
    review.querySelector("[data-save]").onclick = () => {
      Object.keys(inputs).forEach((k) => record[k] = norm(inputs[k].value));
      if (!record.dersKodu || !record.dersAdi || !record.donem || !record.program) { say("Ders kodu, ders adı, dönem ve program/kategoriyi doldurun."); return; }
      const data = load();
      const same = data.some((x) => x.dersKodu === record.dersKodu && x.donem === record.donem && x.program === record.program);
      if (same && !rootWindow.confirm("Aynı kod, dönem ve programla kayıt var. Yine de ayrı kayıt olarak ekleyeyim mi?")) return;
      data.push(record); save(data); review.style.display = "none"; renderList(); say(`${record.dersKodu} önizleme onayıyla kaydedildi.`);
    };
    say("Bulunan alanları kontrol edip gerekirse düzenleyin.");
  };
  panel.addEventListener("click", async (event) => {
    const action = event.target?.dataset?.a;
    if (action === "close") panel.remove();
    if (action === "capture") capture();
    if (action === "export") { const data = load(); if (!data.length) return say("Dışa aktarılacak kayıt yok."); download("obs-harf-notlari.json", JSON.stringify(data, null, 2), "application/json;charset=utf-8"); say(`${data.length} kayıt JSON olarak indirildi.`); }
    if (action === "copy") { const data = load(); if (!data.length) return say("Kopyalanacak kayıt yok."); try { await rootWindow.navigator.clipboard.writeText(JSON.stringify(data, null, 2)); say(`${data.length} kayıt JSON olarak kopyalandı.`); } catch (_) { say("Pano izni yok; JSON indir düğmesini kullanın."); } }
    if (action === "csv") { const data = load(); if (!data.length) return say("Dışa aktarılacak kayıt yok."); const lines = [["dersKodu","dersAdi","hoca","donem","program","finalDagilimi","butDagilimi","hamMetin"].join(",")]; data.forEach((r) => lines.push([r.dersKodu,r.dersAdi,r.hoca,r.donem,r.program,JSON.stringify(r.finalDagilimi || r.dagilimSatirlari || []),JSON.stringify(r.butDagilimi || []),r.hamMetin].map(escCsv).join(","))); download("obs-harf-notlari.csv", "\ufeff" + lines.join("\r\n"), "text/csv;charset=utf-8"); say(`${data.length} kayıt CSV olarak indirildi.`); }
    if (action === "clear" && rootWindow.confirm("Bu tarayıcıdaki v3 kayıtlarının tümü silinsin mi?")) { store.removeItem(KEY); renderList(); say("v3 kayıtları silindi."); }
  });
  renderList();
})();

