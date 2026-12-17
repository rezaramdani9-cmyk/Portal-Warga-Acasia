/* GUARD MASA BERLAKU - jangan dihapus.
   Membaca status.json di GitHub. Aturannya:
   1. Kontrak 12 bulan  : lewat tanggal "berakhir"  -> layar "Masa Berlaku Berakhir".
   2. Langganan bulanan : lewat "bayar_sampai" + "toleransi" hari -> layar terkunci.
      (Hapus baris "bayar_sampai" kalau tidak mau kunci bulanan.)
   3. status "suspend"  -> terkunci paksa.
   Pita kecil di bawah layar: kuning = hampir habis, merah = sudah lewat tapi masih toleransi.
   Nomor WA admin diambil dari "wa_admin" di status.json, jadi cukup edit di sana. */
(function () {
  var ID = "acasia";
  var NAMA = "Perumahan Acasia";
  var URL = "https://raw.githubusercontent.com/rezaramdani9-cmyk/Portal-Warga-Acasia/main/status.json";
  var WA_CADANGAN = "6281234567890"; // dipakai kalau wa_admin di status.json kosong
  var WARN_KONTRAK = 30;             // hari sebelum akhir kontrak mulai tampil pita
  var WARN_BAYAR = 5;                // hari sebelum akhir bulan berjalan mulai tampil pita
  var TOLERANSI_DEFAULT = 3;         // hari toleransi setelah bayar_sampai
  var FAIL_OPEN = true;              // true = kalau status gagal dimuat, aplikasi tetap dibuka
  var TIMEOUT = 4000;                // ms
  var HARI = 864e5;

  function akhirHari(s) { return new Date(s + "T23:59:59+07:00").getTime(); }
  // selisih hari kalender (WIB) dari hari ini ke tanggal "YYYY-MM-DD": 0 = hari ini
  function selisih(tgl, now) {
    var p = String(tgl).split("-");
    return Math.round(Date.UTC(+p[0], +p[1] - 1, +p[2]) / HARI) - Math.floor((now + 7 * 3600e3) / HARI);
  }
  function hr(n) { return n <= 0 ? "hari ini" : n + " hari lagi"; }

  /* Logika murni: tanpa DOM, bisa diuji. Mengembalikan
     {kunci, alasan, tgl}  atau  {kunci:false, banner, merah}  atau  {error:true} */
  function evaluasi(d, now) {
    if (!d) return { kunci: true, alasan: "Website ini tidak terdaftar." };
    if (d.status && d.status !== "aktif") return { kunci: true, alasan: "Website ini dinonaktifkan sementara.", tgl: d.berakhir };
    var kontrak = akhirHari(d.berakhir);
    if (isNaN(kontrak)) return { error: true };
    if (now > kontrak) return { kunci: true, alasan: "Masa berlaku website telah berakhir.", tgl: d.berakhir };
    var sisaK = selisih(d.berakhir, now);

    if (d.bayar_sampai && String(d.bayar_sampai) < String(d.berakhir)) {
      var bayar = akhirHari(d.bayar_sampai);
      if (isNaN(bayar)) return { error: true };
      var tol = (typeof d.toleransi === "number" && d.toleransi >= 0) ? d.toleransi : TOLERANSI_DEFAULT;
      var batas = bayar + tol * HARI;
      if (now > batas) return { kunci: true, alasan: "Masa aktif website bulan ini telah berakhir.", tgl: d.bayar_sampai };
      if (now > bayar) {
        var n = selisih(d.bayar_sampai, now) + tol + 1;
        return { kunci: false, merah: true, banner: "Masa aktif website sudah lewat. Website akan terkunci dalam " + n + " hari. Hubungi admin." };
      }
      var sisaB = selisih(d.bayar_sampai, now);
      if (sisaB <= WARN_BAYAR) return { kunci: false, banner: "Masa aktif website berakhir " + hr(sisaB) + ". Hubungi admin untuk perpanjangan." };
    }
    if (sisaK <= WARN_KONTRAK) return { kunci: false, banner: "Masa berlaku website berakhir " + hr(sisaK) + ". Hubungi admin untuk perpanjangan." };
    return { kunci: false };
  }

  if (typeof module !== "undefined" && module.exports) { module.exports = { evaluasi: evaluasi }; return; }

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
    if (FAIL_OPEN) show(); else expired("Status website tidak dapat diverifikasi.", null, null);
  }, TIMEOUT);

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]; }); }
  function tgl(s) { return new Date(s + "T00:00:00+07:00").toLocaleDateString("id-ID", {day: "numeric", month: "long", year: "numeric"}); }
  function nomorWA(d) { return (d && /^\d{8,15}$/.test(String(d.wa_admin || ""))) ? String(d.wa_admin) : WA_CADANGAN; }

  function expired(alasan, tanggal, d) {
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
      '<p>' + alasan + (tanggal ? ' Berakhir pada <b>' + tgl(tanggal) + '</b>.' : '') +
      '<br>Silakan hubungi administrator untuk perpanjangan masa berlaku.</p>' +
      '<a href="https://wa.me/' + nomorWA(d) + '?text=' + pesan + '">Hubungi Admin via WhatsApp</a>' +
      '<div class="m">Data tetap aman dan aktif kembali setelah diperpanjang.</div></main></body></html>';
    document.open(); document.write(html); document.close();
  }

  function banner(teks, merah) {
    try { if (sessionStorage.getItem("gd-x") === teks) return; } catch (e) {}
    function pasang() {
      var b = document.createElement("div");
      b.style.cssText = "position:fixed;left:50%;bottom:12px;transform:translateX(-50%);z-index:9998;max-width:92vw;" +
        "background:" + (merah ? "#e74c3c" : "#f5a623") + ";color:" + (merah ? "#fff" : "#222") +
        ";padding:8px 14px;border-radius:999px;font:600 12px system-ui,Arial;box-shadow:0 2px 10px #0004;text-align:center";
      b.appendChild(document.createTextNode(teks + " "));
      var x = document.createElement("span");
      x.textContent = "\u2715";
      x.style.cssText = "cursor:pointer;margin-left:6px;opacity:.7";
      x.onclick = function () {
        try { sessionStorage.setItem("gd-x", teks); } catch (e) {}
        if (b.parentNode) b.parentNode.removeChild(b);
      };
      b.appendChild(x);
      document.body.appendChild(b);
    }
    if (document.body) pasang(); else document.addEventListener("DOMContentLoaded", pasang);
  }

  function gagal() {
    clearTimeout(timer);
    if (FAIL_OPEN) show(); else expired("Status website tidak dapat diverifikasi.", null, null);
  }

  fetch(URL + "?t=" + Date.now(), {cache: "no-store"})
    .then(function (r) { if (!r.ok) throw 0; return r.json(); })
    .then(function (j) {
      var d = j[ID];
      var h = evaluasi(d, Date.now());
      if (h.error) return gagal();
      if (h.kunci) return expired(h.alasan, h.tgl, d);
      clearTimeout(timer); show();
      if (h.banner) banner(h.banner, h.merah);
    })
    .catch(gagal);
})();
