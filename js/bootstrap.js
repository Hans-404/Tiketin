const components = [
  "header", "beranda-hero", "daftar-konser", "panduan", "footer",
  "pemesanan", "keranjang-dan-tiket", "cek-pesanan", "notifikasi",
  "pembayaran", "login-register", "admin"
];

async function loadComponents() {
  for (const name of components) {
    const response = await fetch(`components/${name}.html`);
    if (!response.ok) throw new Error(`Gagal memuat komponen ${name}: ${response.status}`);
    document.querySelector(`[data-component="${name}"]`).innerHTML = await response.text();
  }
}

function loadClassicScript(src) {
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = src;
    script.onload = resolve;
    script.onerror = () => reject(new Error(`Gagal memuat ${src}`));
    document.body.appendChild(script);
  });
}

try {
  await loadComponents();
  await loadClassicScript("js/data-dan-tampilan.js");
  await loadClassicScript("js/transaksi-akun-admin.js");
} catch (error) {
  console.error(error);
  document.body.insertAdjacentHTML("beforeend", `<p style="padding:16px;color:#b42318">Tiketin gagal dimuat. Jalankan melalui server lokal dan periksa koneksi internet.</p>`);
}
