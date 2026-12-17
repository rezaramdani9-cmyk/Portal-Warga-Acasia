/* GUARD MASA BERLAKU - jangan dihapus.
   Cek status.json. Kalau habis, seluruh halaman diganti layar "Masa Berlaku Berakhir".
   Kalau sisa <= 30 hari, muncul pita kuning kecil di bawah layar. */
(function () {
  var ID = "acasia";
  var NAMA = "Perumahan Acasia";
  var URL = "https://raw.githubusercontent.com/rezaramdani9-cmyk/Portal-Warga-Acasia/main/status.json";
  var WA = "6285920763604";          // GANTI: nomor WA kamu (format 62, tanpa +)
  var WARN = 30;                     // hari sebelum habis mulai tampil pita
  var FAIL_OPEN = true;              // true = kalau status gagal dimuat, aplikasi tetap dibuka
  var TIMEOUT = 4000;                // ms

  var st = document.createElement("style");
  st.id = "gd-hide";
  st.textContent = "html{visibility:hidden}";
  document.head.appendChild(st);

  var done = false;
  function show() {
    if (done) return;
    done = true;
    var s = document.getElementById("gd-hide");
    if (s) s.parentNode.removeChild(s);
  }
  var timer = setTimeout(function () {
    if (FAIL_OPEN) show(); else expired("Status website tidak dapat diverifikasi.");
  }, TIMEOUT);

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]; }); }
  function tgl(s) { return new Date(s + "T00:00:00+07:00").toLocaleDateString("id-ID", {day: "numeric", month: "long", year: "numeric"}); }

  function expired(alasan, berakhir) {
    clearTimeout(timer); done = true;
    var pesan = encodeURIComponent("Halo admin, saya ingin memperpanjang masa berlaku website " + NAMA + ".");
    var html = '<!DOCTYPE html><html lang="id"><head><meta charset="utf-8">' +
      '<meta name="viewport" content="width=device-width,initial-scale=1"><title>' + esc(NAMA) + '</title>' +
      '<link rel="icon" href="favicon.png"><style>' +
      ':root{--bg:#eef5f6;--fg:#2b2f33;--card:#fff;--ac:#1a8f8a;--bad:#c0392b;color-scheme:light dark}' +
      '@media (prefers-color-scheme:dark){:root{--bg:#0f1b26;--fg:#e6edf3;--card:#16283a;--ac:#2bb3ad;--bad:#ff6b5b}}' +
      '*{box-sizing:border-box}body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;padding:20px;font-family:system-ui,Arial,sans-serif;background:var(--bg);color:var(--fg)}' +
      'main{max-width:460px;width:100%;background:var(--card);border-radius:16px;padding:32px 24px;text-align:center;box-shadow:0 4px 24px #0002}' +
      'img{width:80px;height:80px;object-fit:contain;margin-bottom:8px}h1{margin:0 0 8px;font-size:22px;color:var(--bad)}' +
      '.n{font-weight:700;font-size:18px;margin-bottom:14px}p{line-height:1.55;font-size:14px;margin:0 0 18px}' +
      'a{display:inline-block;background:var(--ac);color:#fff;text-decoration:none;font-weight:700;padding:12px 26px;border-radius:10px}' +
      '.m{opacity:.7;font-size:12px;margin-top:18px}</style></head><body><main>' +
      '<img src="favicon.png" alt="Logo ' + esc(NAMA) + '"><h1>Masa Berlaku Website Berakhir</h1>' +
      '<div class="n">' + esc(NAMA) + '</div>' +
      '<p>' + alasan + (berakhir ? ' Berakhir pada <b>' + tgl(berakhir) + '</b>.' : '') +
      '<br>Silakan hubungi administrator untuk perpanjangan masa berlaku.</p>' +
      '<a href="https://wa.me/' + WA + '?text=' + pesan + '">Hubungi Admin via WhatsApp</a>' +
      '<div class="m">Data tetap aman dan aktif kembali setelah diperpanjang.</div></main></body></html>';
    document.open(); document.write(html); document.close();
  }

  function banner(sisa) {
    function pasang() {
      var b = document.createElement("div");
      b.style.cssText = "position:fixed;left:50%;bottom:12px;transform:translateX(-50%);z-index:9998;max-width:92vw;background:#f5a623;color:#222;padding:8px 14px;border-radius:999px;font:600 12px system-ui,Arial;box-shadow:0 2px 10px #0004;text-align:center";
      b.textContent = "Masa berlaku website berakhir dalam " + sisa + " hari. Hubungi admin untuk perpanjangan.";
      document.body.appendChild(b);
    }
    if (document.body) pasang(); else document.addEventListener("DOMContentLoaded", pasang);
  }

  fetch(URL + "?t=" + Date.now(), {cache: "no-store"})
    .then(function (r) { if (!r.ok) throw 0; return r.json(); })
    .then(function (j) {
      var d = j[ID];
      if (!d) return expired("Website ini tidak terdaftar.");
      if (d.status && d.status !== "aktif") return expired("Website ini dinonaktifkan sementara.", d.berakhir);
      var akhir = new Date(d.berakhir + "T23:59:59+07:00").getTime();
      if (Date.now() > akhir) return expired("Masa berlaku website telah berakhir.", d.berakhir);
      clearTimeout(timer); show();
      var sisa = Math.ceil((akhir - Date.now()) / 864e5);
      if (sisa <= WARN) banner(sisa);
    })
    .catch(function () {
      clearTimeout(timer);
      if (FAIL_OPEN) show(); else expired("Status website tidak dapat diverifikasi.");
    });
})();
