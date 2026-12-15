// gausah hapus credit mending tambahin aja nama lu di list

import fs from 'fs'
import { prepareWAMessageMedia } from 'baileys'

let handler = async (m, { conn }) => {
    const urlB = 'https://github.com/AboutRpanz'

    const thumb = fs.readFileSync('./media/thumbnail.jpg')

    const { imageMessage: image } = await prepareWAMessageMedia({
        image: thumb
    }, {
        upload: conn.waUploadToServer,
        mediaTypeOverride: 'thumbnail-link'
    })

    image.width = 1280
    image.height = 720

    const teks = `
❏ Rpanzstr (Creator Rpanz - MD)

❏ ShirokamiRyzen (Penyedia Base Rpanz MD)

❏ Penyedia Layanan API
❏ Penyedia Server/VPS

❏ Contributor
❏ Tester

❏ Semua Supporter
❏ Semua User Rpanz MD
`.trim()

    await conn.sendMessage(m.chat, {
        text: `${urlB}\n\n${teks}`,
        linkPreview: {
            'matched-text': urlB,
            title: 'Rpanz MD',
            description: 'Rpanz - MD',
            previewType: 0,
            jpegThumbnail: thumb,
            highQualityThumbnail: image,
            linkPreviewMetadata: {
                linkMediaDuration: 0,
                socialMediaPostType: 4
            }
        }
    }, { quoted: m })
}

handler.help = ['tqto']
handler.tags = ['info']
handler.command = /^(tqto|thanks|credit|credits)$/i

export default handler