import fs from 'fs'
import path from 'path'
import { jidNormalizedUser } from 'baileys'

const DB_DIR = path.resolve('./dbstore')
const PRODUK_PATH = path.join(DB_DIR, 'produk.json')
const ORDERS_PATH = path.join(DB_DIR, 'orders.json')
const RANKS_PATH = path.join(DB_DIR, 'ranks.json')


// Isi dengan JID grup resmi (@g.us) jika ingin membatasi grup tertentu
const ALLOWED_GROUPS = []

if (!fs.existsSync(DB_DIR)) {
  fs.mkdirSync(DB_DIR, { recursive: true })
}

const initFile = (filePath, defaultContent) => {
  if (!fs.existsSync(filePath)) {
    fs.writeFileSync(filePath, JSON.stringify(defaultContent, null, 2))
  }
}

initFile(PRODUK_PATH, {})
initFile(ORDERS_PATH, { counter: 100, items: {} })
initFile(RANKS_PATH, [])

const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf-8'))
const writeJson = (p, data) => fs.writeFileSync(p, JSON.stringify(data, null, 2))

const loadProduk = () => readJson(PRODUK_PATH)
const saveProduk = (d) => writeJson(PRODUK_PATH, d)
const loadOrders = () => readJson(ORDERS_PATH)
const saveOrders = (d) => writeJson(ORDERS_PATH, d)
const loadRanks = () => readJson(RANKS_PATH)
const saveRanks = (d) => writeJson(RANKS_PATH, d)

const formatRupiah = (angka) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  }).format(angka)

const formatStatusLabel = (status) => {
  const map = {
    MENUNGGU_PEMBAYARAN: 'Menunggu Pembayaran',
    DIPROSES: 'Sedang Diproses',
    SELESAI: 'Selesai',
    DIBATALKAN: 'Dibatalkan',
  }
  return map[status] || status
}

const formatStars = (stars) => {
  const clamped = Math.max(1, Math.min(5, Number(stars) || 1))
  return '★'.repeat(clamped) + '☆'.repeat(5 - clamped)
}

const formatFullDateTime = (isoOrMs) => {
  const date = new Date(isoOrMs)
  if (isNaN(date.getTime())) return '-'

  const hariList = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu']
  const bulanList = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
  ]

  const wib = new Date(date.toLocaleString('en-US', { timeZone: 'Asia/Jakarta' }))
  const hari = hariList[wib.getDay()]
  const tanggal = String(wib.getDate()).padStart(2, '0')
  const bulan = bulanList[wib.getMonth()]
  const tahun = wib.getFullYear()
  const jam = String(wib.getHours()).padStart(2, '0')
  const menit = String(wib.getMinutes()).padStart(2, '0')
  const detik = String(wib.getSeconds()).padStart(2, '0')

  return `${hari}, ${tanggal} ${bulan} ${tahun} — ${jam}:${menit}:${detik} WIB`
}

function getStoreMenuCaption(storeName) {
  return `✨ *${storeName} — MENU* ✨

*🛒 TOKO (PEMBELI)*
• *.p* — Daftar produk, harga & sisa stok.
• *.r <kode> <qty>* — Buat order baru & potong stok otomatis.
• *.c <ID>* — Cek status order (pending/proses/done/batal).
• *.pay* — Info rekening, e-wallet, atau QRIS.
• *.snk* — Aturan pakai & garansi akun.

*⭐ RATING / RANK*
• *.addr <1-5> [pesan]* — Isi rank bintang 1-5 & pesan tambahan.
• *.rank* — Lihat semua rank, statistik bintang & rata-rata.

*📦 TOKO (ADMIN)*
• *.v <ID>* — Tandai order diproses; kirim akun manual ke pembeli.
• *.d <ID>* — Selesaikan order & kirim kartu DONE ke grup.
• *.x <ID>* — Batalkan order & kembalikan stok produk.
• *.addp <kode> <qty>* — Tambah stok atau buat produk baru (\`| nama | harga\`).
• *.seth <kode> <harga>* — Ubah harga satuan produk.
• *.delp <kode>* — Hapus produk dari katalog.`
}

function getProdukText() {
  const produkList = loadProduk()
  const entries = Object.entries(produkList)
  if (entries.length === 0) return `🛍️ *DAFTAR PRODUK*\n\nBelum ada produk tersedia.`

  let teks = `🛍️ *DAFTAR PRODUK TERSEDIA*\n\n`
  for (const [kode, item] of entries) {
    teks += `• Kode: *${kode}*\n`
    teks += `  ${item.nama} — *${formatRupiah(item.harga)}* (Stok: ${item.stok})\n\n`
  }
  teks += `Format pesan: *.r <kode> <jumlah>*\nContoh: *.r canva-pro 1*`
  return teks.trim()
}

function buildGroupDoneText(order) {
  return `╔════════════════════════════╗
   ✦ *TRANSAKSI RPANZSTR DONE* ✦
╚════════════════════════════╝

▸ *Pembeli*   : @${order.buyer.split('@')[0]}
▸ *Produk*    : ${order.namaProduk}
▸ *ID Order*  : \`${order.id}\`
▸ *Jumlah*    : ${order.qty}x
▸ *Harga*     : *${formatRupiah(order.total)}*

──────────────────────────────
ㅤ
ㅤㅤ ㅤㅤ₊˚⊹ ʚ 🧸 ɞ ₊˚⊹

୨ৎ˚⋆ pesanan sudah siap yaa!
mohon dicek lagi, pastikan semuanya sudah sesuai. kalau ada yang kurang jelas, admin siap bantu 🤍

⌇ isi RNK di sini : *.addr <1-5> [pesan]* untuk memberi rank
⌇ kirim bukti login/done maks. 24 jam

🧸 note kecil:
⊹ tanpa RNK, garansi tidak berlaku
⊹ keluar grup / hapus chat = garansi hangus`
}

function buildRanksSummaryText(ranks, storeName) {
  const totalRank = ranks.length
  const totalStars = ranks.reduce((acc, r) => acc + (Number(r.stars) || 0), 0)
  const avgStars = totalRank > 0 ? (totalStars / totalRank).toFixed(2) : '0.00'

  let teks = `⭐ *DAFTAR RANK & ULASAN — ${storeName}* ⭐\n\n`
  teks += `• *Jumlah Rank*     : ${totalRank}\n`
  teks += `• *Jumlah Bintang*  : ${totalStars} ★\n`
  teks += `• *Rata-rata Bintang* : *${avgStars} / 5.00*\n`
  teks += `──────────────────────────────\n\n`

  if (totalRank === 0) {
    teks += `_Belum ada rank yang diisi. Ketik *.addr <1-5> [pesan]* untuk memberi rank._`
    return teks
  }

  ranks.forEach((item, idx) => {
    const userNum = (item.userJid || '').split('@')[0] || 'user'
    teks += `*${idx + 1}. @${userNum}*\n`
    teks += `   Bintang : *${item.stars}/5* (${formatStars(item.stars)})\n`
    if (item.message) {
      teks += `   Pesan   : "${item.message}"\n`
    }
    teks += `   Waktu   : ${formatFullDateTime(item.createdAt)}\n\n`
  })

  return teks.trim()
}

let handler = async (m, { conn, usedPrefix, command, text, isAdmin, isOwner }) => {
  const cmd = (command || '').toLowerCase()
  const senderJid = jidNormalizedUser(m.sender)
  const args = (text || '').trim().split(/\s+/).filter(Boolean)
  const storeName = global.namebot || conn.user?.name || 'ʀᴘᴀɴᴢ - ᴍᴅ'
  const canManage = Boolean(isAdmin || isOwner)

  const sendReply = (payload) =>
    conn.sendMessage(m.chat, payload, { quoted: m })
    
  if (!m.isGroup || !ALLOWED_GROUPS.includes(m.chat)) {
  if (cmd === 'smenu') {
    await sendReply({
      text: 'Fitur store hanya tersedia di grup resmi.',
    })
  }
  return
}

  if (cmd === 'smenu') {
    const caption = getStoreMenuCaption(storeName)
    if (fs.existsSync('./media/ryo.jpg')) {
      try {
        await sendReply({ image: fs.readFileSync('./media/ryo.jpg'), caption })
        return
      } catch {}
    }
    await sendReply({ text: caption })
  } else if (cmd === 'p') {
    await sendReply({ text: getProdukText() })
  } else if (cmd === 'pay') {
    await sendReply({ text: global.paymentText || 'Info pembayaran belum diatur.' })
  } else if (cmd === 'snk') {
    await sendReply({ text: global.snkText || 'Syarat & ketentuan belum diatur.' })
  } else if (cmd === 'c') {
    const orderId = (args[0] || '').toUpperCase()
    if (!orderId) {
      await sendReply({ text: `Contoh: *${usedPrefix}c ORD101*` })
      return
    }
    const order = loadOrders().items[orderId]
    if (!order) {
      await sendReply({ text: `Order *${orderId}* tidak ditemukan.` })
      return
    }
    if (!canManage && jidNormalizedUser(order.buyer) !== senderJid) {
      await sendReply({ text: `Order *${orderId}* bukan milik kamu.` })
      return
    }
    await sendReply({
      text: `🔎 *STATUS PESANAN — ${order.id}*\n\n• Pembeli: @${order.buyer.split('@')[0]}\n• Produk: ${order.namaProduk}\n• Jumlah: ${order.qty}x\n• Total: *${formatRupiah(order.total)}*\n• Status: *${formatStatusLabel(order.status)}*`,
      mentions: [order.buyer],
    })
  } else if (cmd === 'r') {
    const kode = (args[0] || '').toLowerCase()
    const qty = parseInt(args[1] || '1', 10)
    const produkList = loadProduk()
    const item = produkList[kode]

    if (!item) {
      await sendReply({ text: `Kode produk *${kode || '-'}* tidak ditemukan. Ketik *${usedPrefix}p*.` })
      return
    }
    if (isNaN(qty) || qty < 1) {
      await sendReply({ text: `Jumlah pesanan tidak valid.` })
      return
    }
    if (item.stok < qty) {
      await sendReply({ text: `Stok *${item.nama}* tidak mencukupi (sisa ${item.stok}).` })
      return
    }

    item.stok -= qty
    saveProduk(produkList)

    const orderDb = loadOrders()
    orderDb.counter += 1
    const orderId = `ORD${orderDb.counter}`
    const total = item.harga * qty

    orderDb.items[orderId] = {
      id: orderId,
      buyer: senderJid,
      buyerPhone: senderJid.endsWith('@s.whatsapp.net') ? senderJid.split('@')[0] : null,
      kode,
      namaProduk: item.nama,
      qty,
      total,
      status: 'MENUNGGU_PEMBAYARAN',
      createdAt: new Date().toISOString(),
    }
    saveOrders(orderDb)

    await sendReply({
      text: `🧾 *PESANAN DIBUAT*\n\n• ID Order: *${orderId}*\n• Pembeli: @${senderJid.split('@')[0]}\n• Produk: ${item.nama}\n• Jumlah: ${qty}\n• Total: *${formatRupiah(total)}*\n• Status: Menunggu Pembayaran\n\nKetik *${usedPrefix}pay* untuk info pembayaran.`,
      mentions: [senderJid],
    })
  } else if (cmd === 'addr') {
    const stars = parseInt(args[0] || '', 10)
    if (isNaN(stars) || stars < 1 || stars > 5) {
      await sendReply({
        text: `Masukkan bintang *1 sampai 5*.\nContoh: *${usedPrefix}addr 5 Mantap, proses cepat!* atau *${usedPrefix}addr 4*`,
      })
      return
    }

    const extraMessage = args.slice(1).join(' ').trim()
    const nowIso = new Date().toISOString()
    const ranksDb = loadRanks()

    ranksDb.push({
      userJid: senderJid,
      stars,
      message: extraMessage || null,
      createdAt: nowIso,
    })
    saveRanks(ranksDb)

    const totalRank = ranksDb.length
    const totalStars = ranksDb.reduce((acc, r) => acc + (Number(r.stars) || 0), 0)
    const avgStars = (totalStars / totalRank).toFixed(2)

    let balasan = `⭐ *RANK BERHASIL DISIMPAN* ⭐\n\n`
    balasan += `• Pengguna : @${senderJid.split('@')[0]}\n`
    balasan += `• Bintang  : *${stars}/5* (${formatStars(stars)})\n`
    if (extraMessage) {
      balasan += `• Pesan    : "${extraMessage}"\n`
    }
    balasan += `• Waktu    : ${formatFullDateTime(nowIso)}\n`
    balasan += `• Rata-rata: *${avgStars} / 5.00* (${totalRank} rank)`

    await sendReply({ text: balasan, mentions: [senderJid] })
  } else if (cmd === 'rank') {
    const ranksDb = loadRanks()
    const teks = buildRanksSummaryText(ranksDb, storeName)
    const mentions = ranksDb.map((r) => r.userJid).filter(Boolean)
    await sendReply({ text: teks, mentions })
  } else if (cmd === 'v') {
    if (!canManage) return
    const orderId = (args[0] || '').toUpperCase()
    const orderDb = loadOrders()
    const order = orderDb.items[orderId]
    if (!order) {
      await sendReply({ text: `Order *${orderId}* tidak ditemukan.` })
      return
    }
    order.status = 'DIPROSES'
    saveOrders(orderDb)

    await sendReply({
      text: `*૮₍ ｡•‌ᴥ•‌｡ ₎ა* ⌕ Pembayaran sudah kami terima! Pesanan kamu sedang masuk ke daftar antrian rpanz ♡ Tolong kirim email ke rc admin yang handle agar pesanan bisa segera kami proses, ya!

﹒Proses bisa memakan waktu 1–10 menit  
﹒Maksimal hingga 1 jam kalau si rpanz sempat tertidur 🐾  

— terima kasih telah percaya pada sentuhan lembut kami! ღ
──────────────────────────────
⚙️ Order *${orderId}* ditandai *DIPROSES*.\nSilakan kirimkan data akun kepada @${order.buyer.split('@')[0]} secara manual, lalu ketik *${usedPrefix}d ${orderId}*.`,
      mentions: [order.buyer],
    })
  } else if (cmd === 'd') {
    if (!canManage) return
    const orderId = (args[0] || '').toUpperCase()
    const orderDb = loadOrders()
    const order = orderDb.items[orderId]
    if (!order) {
      await sendReply({ text: `Order *${orderId}* tidak ditemukan.` })
      return
    }
    order.status = 'SELESAI'
    order.completedAt = new Date().toISOString()
    saveOrders(orderDb)

    await sendReply({ text: buildGroupDoneText(order), mentions: [order.buyer] })
  } else if (cmd === 'x') {
    if (!canManage) return
    const orderId = (args[0] || '').toUpperCase()
    const orderDb = loadOrders()
    const order = orderDb.items[orderId]
    if (!order) {
      await sendReply({ text: `Order *${orderId}* tidak ditemukan.` })
      return
    }
    if (order.status === 'SELESAI' || order.status === 'DIBATALKAN') {
      await sendReply({
        text: `Order *${orderId}* berstatus *${order.status}* dan tidak dapat diubah.`,
      })
      return
    }

    const produkList = loadProduk()
    if (produkList[order.kode]) {
      produkList[order.kode].stok += order.qty
      saveProduk(produkList)
    }

    order.status = 'DIBATALKAN'
    order.cancelledAt = new Date().toISOString()
    saveOrders(orderDb)

    await sendReply({
      text: `❌ Order *${orderId}* milik @${order.buyer.split('@')[0]} *DIBATALKAN*. Stok *${order.namaProduk}* (+${order.qty}) dikembalikan.`,
      mentions: [order.buyer],
    })
  } else if (cmd === 'addp') {
    if (!canManage) return
    const rawAfterCmd = (text || '').trim()
    const [leftPart, customNama, customHarga] = rawAfterCmd.split('|').map((s) => s?.trim())
    const leftParts = (leftPart || '').split(/\s+/)
    const kode = (leftParts[0] || '').toLowerCase()
    const tambahQty = parseInt(leftParts[1] || '', 10)

    if (!kode || isNaN(tambahQty) || tambahQty < 1) {
      await sendReply({
        text: `Contoh: *${usedPrefix}addp canva-pro 10* atau *${usedPrefix}addp capcut-1b 12 | CapCut Pro 1B | 20000*`,
      })
      return
    }

    const produkList = loadProduk()
    if (produkList[kode]) {
      produkList[kode].stok += tambahQty
      if (customNama) produkList[kode].nama = customNama
      if (customHarga && !isNaN(parseInt(customHarga, 10))) {
        produkList[kode].harga = parseInt(customHarga, 10)
      }
      saveProduk(produkList)
      await sendReply({
        text: `📦 Stok *${produkList[kode].nama}* (\`${kode}\`) +${tambahQty} (Total: *${produkList[kode].stok}*).`,
      })
    } else {
      const hargaAngka = parseInt(customHarga || '0', 10)
      if (!customNama || isNaN(hargaAngka) || hargaAngka < 0) {
        await sendReply({
          text: `Produk baru butuh nama & harga:\n*${usedPrefix}addp ${kode} ${tambahQty} | Nama Produk | 15000*`,
        })
        return
      }
      produkList[kode] = { nama: customNama, harga: hargaAngka, stok: tambahQty }
      saveProduk(produkList)
      await sendReply({
        text: `🆕 Produk *${customNama}* (\`${kode}\`) ditambahkan (Stok: *${tambahQty}*, Harga: *${formatRupiah(hargaAngka)}*).`,
      })
    }
  } else if (cmd === 'seth') {
    if (!canManage) return
    const kode = (args[0] || '').toLowerCase()
    const hargaBaru = parseInt((args[1] || '').replace(/[^0-9]/g, ''), 10)
    const produkList = loadProduk()
    if (!kode || isNaN(hargaBaru) || !produkList[kode]) {
      await sendReply({ text: `Contoh: *${usedPrefix}seth canva-pro 18000*` })
      return
    }
    produkList[kode].harga = hargaBaru
    saveProduk(produkList)
    await sendReply({
      text: `💰 Harga *${produkList[kode].nama}* (\`${kode}\`) diubah menjadi *${formatRupiah(hargaBaru)}*.`,
    })
  } else if (cmd === 'delp') {
    if (!canManage) return
    const kode = (args[0] || '').toLowerCase()
    const produkList = loadProduk()
    if (!kode || !produkList[kode]) {
      await sendReply({ text: `Produk *${kode}* tidak ditemukan.` })
      return
    }
    const nama = produkList[kode].nama
    delete produkList[kode]
    saveProduk(produkList)
    await sendReply({ text: `🗑️ Produk *${nama}* (\`${kode}\`) dihapus.` })
  }
}

handler.command = /^(smenu|p|pay|snk|c|r|addr|rank|v|d|x|addp|seth|delp)$/i
handler.tags = ['store']
handler.help = ['smenu', 'p', 'pay', 'snk', 'c', 'r', 'addr', 'rank', 'v', 'd', 'x', 'addp', 'seth', 'delp']
handler.limit = false
handler.register = false
handler.group = false

export default handler
