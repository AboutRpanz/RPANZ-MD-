let handler = async (m, { conn }) => {
  const rich = new AIRich(conn)
    .addText(
      `Hai kak!

❏ *Rpanz MD* kini tersedia di channel resmi.

Silakan klik tombol *Channel* untuk mengakses script.`,
      { id: 'intro' }
    )
    .addReels({
      profile: 'https://files.catbox.moe/ttukw2.jpg',
      username: 'rpanzstr',
      thumbnail: 'https://files.catbox.moe/ttukw2.jpg',
      url: 'https://whatsapp.com/channel/0029Vb8pvNiDuMRiFXLhM91E',
      verified: true
    })
    .addFooterAction(
      {
        text: 'Channel',
        url: 'https://whatsapp.com/channel/0029Vb8pvNiDuMRiFXLhM91E'
      },
      {
        id: 'footer1'
      }
    )
    .setFooter('Rpanz MD')

  await rich.send(m.chat, { quoted: m })
}

handler.help = ['sc', 'script']
handler.tags = ['info']
handler.command = /^(sc|script)$/i

export default handler