// Jalan tiap hari lewat GitHub Actions. Kirim WA lewat Fonnte (https://fonnte.com).
// Secret: FONNTE_TOKEN, ADMIN_WA (nomor kamu), KONTAK (JSON: {"acasia":"6281111111111"} = nomor klien)
// Dua jenis pengingat per klien:
//   1. Langganan bulanan -> berdasarkan "bayar_sampai" (H-3, H-1, hari H, lalu tiap hari masa toleransi)
//   2. Kontrak 12 bulan  -> berdasarkan "berakhir"    (H-30, 14, 7, 3, 1, hari H, H+1)
// Mode uji: isi HARI_INI=YYYY-MM-DD, pesan hanya dicetak, tidak dikirim.
const fs = require("fs");
const status = JSON.parse(fs.readFileSync("status.json", "utf8"));
const kontak = JSON.parse(process.env.KONTAK || "{}");
const TOKEN = process.env.FONNTE_TOKEN;
const ADMIN = process.env.ADMIN_WA || "";
const UJI = /^\d{4}-\d{2}-\d{2}$/.test(process.env.HARI_INI || "");
const HARI_KONTRAK = [30, 14, 7, 3, 1, 0, -1];

const hariIni = UJI ? new Date(process.env.HARI_INI + "T00:00:00Z") : new Date(Date.now() + 7 * 3600e3); // WIB
const t0 = Date.UTC(hariIni.getUTCFullYear(), hariIni.getUTCMonth(), hariIni.getUTCDate());
let gagal = false;

function sisaHari(tgl) {
  const [y, m, d] = tgl.split("-").map(Number);
  return Math.round((Date.UTC(y, m - 1, d) - t0) / 864e5);
}
function tglIndo(tgl) {
  return new Date(tgl + "T00:00:00Z").toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
}

async function kirim(target, pesan) {
  if (UJI) return console.log("[UJI] ke", target || "(kosong)", "\n" + pesan + "\n");
  if (!TOKEN || !target) return console.log("Lewati (token/nomor kosong):", target || "(kosong)");
  try {
    const r = await fetch("https://api.fonnte.com/send", {
      method: "POST",
      headers: { Authorization: TOKEN },
      body: new URLSearchParams({ target, message: pesan }),
    });
    const t = await r.text();
    console.log(target, t.slice(0, 120));
    let ok = r.ok;
    try { if (JSON.parse(t).status === false) ok = false; } catch (e) {}
    if (!ok) gagal = true;
  } catch (e) {
    console.log("Gagal kirim ke", target, String(e).slice(0, 100));
    gagal = true;
  }
}

(async () => {
  for (const [id, d] of Object.entries(status)) {
    if (d.status && d.status !== "aktif") { console.log(id, "tidak aktif, dilewati"); continue; }
    const wa = /^\d{8,15}$/.test(String(d.wa_admin || "")) ? d.wa_admin : ADMIN;
    const hub = wa ? ` Hubungi admin: wa.me/${wa}` : "";
    const sisaK = sisaHari(d.berakhir);
    const pesanKlien = [];

    // 1. Langganan bulanan (hanya kalau belum bulan terakhir kontrak)
    if (d.bayar_sampai && d.bayar_sampai < d.berakhir) {
      const tol = typeof d.toleransi === "number" && d.toleransi >= 0 ? d.toleransi : 3;
      const s = sisaHari(d.bayar_sampai);
      const tg = tglIndo(d.bayar_sampai);
      if (s === 3 || s === 1) pesanKlien.push(`Halo, masa aktif website *${d.nama}* berakhir ${s} hari lagi (${tg}). Mohon lakukan pembayaran perpanjangan bulan berikutnya.${hub}`);
      else if (s === 0) pesanKlien.push(`Masa aktif website *${d.nama}* berakhir HARI INI (${tg}). Mohon lakukan pembayaran perpanjangan agar website tidak terkunci.${hub}`);
      else if (s < 0 && s >= -tol) pesanKlien.push(`Masa aktif website *${d.nama}* sudah lewat (${tg}). Website akan terkunci dalam ${s + tol + 1} hari jika belum diperpanjang.${hub}`);
      else if (s === -(tol + 1)) pesanKlien.push(`Website *${d.nama}* sekarang terkunci karena masa aktif (${tg}) belum diperpanjang. Akan aktif kembali setelah pembayaran.${hub}`);
    }

    // 2. Kontrak 12 bulan
    if (HARI_KONTRAK.includes(sisaK)) {
      const tg = tglIndo(d.berakhir);
      if (sisaK > 0) pesanKlien.push(`Halo, kontrak website *${d.nama}* akan berakhir ${sisaK} hari lagi (${tg}). Mohon perpanjang kontrak.${hub}`);
      else if (sisaK === 0) pesanKlien.push(`Kontrak website *${d.nama}* berakhir HARI INI (${tg}). Website akan terkunci besok.${hub}`);
      else pesanKlien.push(`Kontrak website *${d.nama}* sudah berakhir dan website terkunci. Mohon perpanjang kontrak.${hub}`);
    }

    for (const p of pesanKlien) {
      await kirim(kontak[id], p);                                                  // ke klien
      await kirim(ADMIN, `[Ringkasan] ${d.nama}: bayar_sampai ${d.bayar_sampai || "-"}, kontrak sisa ${sisaK} hari (${d.berakhir})`); // ke kamu
    }
  }
  if (gagal) process.exitCode = 1; // supaya Actions merah kalau WA gagal terkirim
})();
