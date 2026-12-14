/* LYNCX Baileys album helper. */
import { randomBytes } from 'node:crypto'
import { proto } from '../../WAProto/index.js'
import { generateWAMessage, generateWAMessageFromContent } from '../Utils/messages.js'

const toMedia = async (item) => {
  // string URL -> image, Buffer -> image, atau object { image | video, caption }
  if (typeof item === 'string' || Buffer.isBuffer(item)) item = { image: item }
  const type = item.video ? 'video' : 'image'
  let data = item[type]
  if (typeof data === 'string' || data?.url) {
    const url = typeof data === 'string' ? data : data.url
    const res = await fetch(url)
    if (!res.ok) throw new Error(`Download failed ${url}: ${res.status}`)
    data = Buffer.from(await res.arrayBuffer())
  }
  return { type, content: { ...item, [type]: data } }
}

const makeAlbumSender = (conn) => async (jid, items, options = {}) => {
  const { viewOnce = true, delayMs = 0 } = options
  if (!Array.isArray(items) || !items.length) throw new Error('sendAlbum: items kosong')

  const medias = await Promise.all(items.map(toMedia))
  const userJid = conn.user.id
  const { MEDIA_ALBUM } = proto.MessageAssociation.AssociationType

  const album = generateWAMessageFromContent(
    jid,
    {
      albumMessage: {
        expectedImageCount: medias.filter(m => m.type === 'image').length,
        expectedVideoCount: medias.filter(m => m.type === 'video').length
      },
      messageContextInfo: { messageSecret: randomBytes(32) }
    },
    { userJid, quoted: options.quoted }
  )
  await conn.relayMessage(jid, album.message, { messageId: album.key.id })

  const ids = []
  for (const [index, { type, content }] of medias.entries()) {
    const msg = await generateWAMessage(jid, content, {
      userJid,
      upload: conn.waUploadToServer
    })
    if (viewOnce) msg.message[`${type}Message`].viewOnce = true
    msg.message.messageContextInfo = {
      messageAssociation: {
        associationType: MEDIA_ALBUM,
        parentMessageKey: { remoteJid: jid, fromMe: true, id: album.key.id },
        messageIndex: index
      }
    }
    await conn.relayMessage(jid, msg.message, { messageId: msg.key.id })
    ids.push(msg.key.id)
    if (delayMs && index < medias.length - 1) await new Promise(r => setTimeout(r, delayMs))
  }

  return { album: album.key.id, items: ids }
}

export { makeAlbumSender }
