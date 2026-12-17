// Jalan tiap hari lewat GitHub Actions. Kirim WA lewat Fonnte (https://fonnte.com).
// Secret yang dibutuhkan: FONNTE_TOKEN, ADMIN_WA, KONTAK (JSON: {"id-klien":"6281234567890"})
const fs = require("fs");
const status = JSON.parse(fs.readFileSync("status.json", "utf8"));
const kontak = JSON.parse(process.env.KONTAK || "{}");
const TOKEN = process.env.FONNTE_TOKEN;
const ADMIN = process.env.ADMIN_WA;
const HARI_KIRIM = [30, 14, 7, 3, 1, 0, -1]; // H-30, H-14, ... hari habis, H+1
const WA_KAMU = ADMIN || "";

const hariIni = new Date(Date.now() + 7 * 3600e3); // WIB
const t0 = Date.UTC(hariIni.getUTCFullYear(), hariIni.getUTCMonth(), hariIni.getUTCDate());

async function kirim(target, pesan) {
  if (!TOKEN || !target) return console.log("Lewati (token/nomor kosong):", target);
  const r = await fetch("https://api.fonnte.com/send", {
    method: "POST",
    headers: { Authorization: TOKEN },
    body: new URLSearchParams({ target, message: pesan }),
  });
  console.log(target, (await r.text()).slice(0, 120));
}

(async () => {
  for (const [id, d] of Object.entries(status)) {
    const [y, m, dd] = d.berakhir.split("-").map(Number);
    const sisa = Math.round((Date.UTC(y, m - 1, dd) - t0) / 864e5);
    if (!HARI_KIRIM.includes(sisa)) continue;

    let pesan;
    if (sisa > 0) pesan = `Halo, masa berlaku website *${d.nama}* akan berakhir ${sisa} hari lagi (${d.berakhir}). Hubungi admin untuk perpanjangan: wa.me/${WA_KAMU}`;
    else if (sisa === 0) pesan = `Masa berlaku website *${d.nama}* berakhir HARI INI (${d.berakhir}). Website akan terkunci besok. Hubungi admin: wa.me/${WA_KAMU}`;
    else pesan = `Masa berlaku website *${d.nama}* sudah berakhir dan website terkunci. Hubungi admin untuk perpanjangan: wa.me/${WA_KAMU}`;

    await kirim(kontak[id], pesan);                         // ke klien
    await kirim(ADMIN, `[Ringkasan] ${d.nama}: sisa ${sisa} hari (${d.berakhir})`); // ke kamu
  }
})();
