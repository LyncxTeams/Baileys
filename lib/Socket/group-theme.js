/* LYNCX Baileys group theme helper. */
import crypto from 'node:crypto'
import { proto } from '../../WAProto/index.js'
import { prepareWAMessageMedia } from '../Utils/messages.js'
import logger from '../Utils/logger.js'

const COLOR_PRESETS = {
  pink: { hex: 'ff69b4', theme: 'Pink@Minimal' },
  merah: { hex: 'e74c3c', theme: 'Red@Minimal' },
  marun: { hex: '800000', theme: 'Persian-Plum@Minimal' },
  merahmuda: { hex: 'ffb6c1', theme: 'Pink@Tonal' },
  crimson: { hex: 'dc143c', theme: 'Red@Minimal' },
  biru: { hex: '1e90ff', theme: 'Royal-Blue@Minimal' },
  birutua: { hex: '00008b', theme: 'Dark-Cerulean@Minimal' },
  birumuda: { hex: '87ceeb', theme: 'Sky-Blue@Tonal' },
  navy: { hex: '000080', theme: 'Dark-Cerulean@Minimal' },
  cyan: { hex: '00ffff', theme: 'Merino-Teal@Minimal' },
  toska: { hex: '1abc9c', theme: 'Merino-Teal@Minimal' },
  teal: { hex: '008080', theme: 'Merino-Teal@Minimal' },
  hijau: { hex: '2ecc71', theme: 'Emerald@Minimal' },
  hijautua: { hex: '27ae60', theme: 'Charcoal-Green@Minimal' },
  hijaumuda: { hex: '90ee90', theme: 'Emerald@Tonal' },
  lime: { hex: '00ff00', theme: 'Lime@Minimal' },
  olive: { hex: '808000', theme: 'Charcoal-Green@Tonal' },
  kuning: { hex: 'f1c40f', theme: 'Lemon@Minimal' },
  emas: { hex: 'ffd700', theme: 'Warm-Yellow@Minimal' },
  oren: { hex: 'e67e22', theme: 'Sunset-Orange@Minimal' },
  oranye: { hex: 'e67e22', theme: 'Sunrise-Orange@Minimal' },
  jingga: { hex: 'ff7f50', theme: 'Sunset-Orange@Tonal' },
  ungu: { hex: '9b59b6', theme: 'Tyrian-Purple@Minimal' },
  violet: { hex: '8a2be2', theme: 'Pearl-Indigo@Minimal' },
  lavender: { hex: 'e6e6fa', theme: 'Pearl-Indigo@Tonal' },
  magenta: { hex: 'ff00ff', theme: 'Tyrian-Purple@Tonal' },
  putih: { hex: 'f5f6fa', theme: 'Cream@Minimal' },
  hitam: { hex: '121212', theme: 'Default-Mono@Minimal' },
  gelap: { hex: '1a1a1a', theme: 'Default-Mono@Tonal' },
  abu: { hex: '7f8c8d', theme: 'Dune-Mono@Minimal' },
  abugelap: { hex: '34495e', theme: 'Default-Mono@Minimal' },
  abumuda: { hex: 'bdc3c7', theme: 'Dune-Mono@Tonal' },
  cokelat: { hex: '795548', theme: 'Brown@Minimal' },
  kopi: { hex: '4e342e', theme: 'Dune-Mono@Minimal' },
  beige: { hex: 'f5f5dc', theme: 'Cream@Tonal' }
}

const toArgb = hex => (0xff000000 | Number.parseInt(hex, 16)) >>> 0

const makePadding = buffer => {
  const length = (crypto.randomBytes(1)[0] & 0x0f) + 1
  return Buffer.concat([buffer, Buffer.alloc(length, length)])
}

const parseColor = value => {
  const key = String(value || '').replace(/^#/, '').toLowerCase()
  if (COLOR_PRESETS[key]) return COLOR_PRESETS[key]
  if (/^[0-9a-f]{6}$/i.test(key)) return { hex: key, theme: null }
  throw new Error(`Warna tidak dikenali: ${value}`)
}

export const makeGroupTheme = conn => async (groupJid, options = {}) => {
  if (!groupJid || typeof groupJid !== 'string') {
    throw new Error('groupJid harus berupa JID grup yang valid.')
  }
  if (!options || typeof options !== 'object' || Array.isArray(options)) {
    throw new TypeError('Opsi tema harus berupa object.')
  }
  if (!proto?.Message?.encode) throw new Error('Proto WhatsApp tidak ditemukan.')
  if (typeof conn.sendNode !== 'function') throw new Error('Baileys tidak menyediakan sendNode.')
  if (typeof conn.groupMetadata !== 'function') throw new Error('Metadata grup tidak tersedia.')
  if (!conn.signalRepository?.encryptGroupMessage) {
    throw new Error('Enkripsi sender key grup tidak tersedia.')
  }

  const { type = 'color', color, dark, bubble, noDoodle = false, id, image, dimLevel = 0 } = options
  const themeSetting = { settingTimestampMs: Date.now() }
  let description

  if (bubble) {
    const bubbleKey = String(bubble).replace(/^#/, '').toLowerCase()
    if (COLOR_PRESETS[bubbleKey]) {
      themeSetting.colorSchemeId = COLOR_PRESETS[bubbleKey].theme
    } else if (/@(Minimal|Tonal)$/i.test(String(bubble))) {
      themeSetting.colorSchemeId = String(bubble)
    } else {
      throw new Error('bubble harus berupa preset warna atau ID tema seperti Royal-Blue@Minimal.')
    }
  }

  if (type === 'reset') {
    themeSetting.clearTheme = true
    description = 'Tema dikembalikan ke bawaan WhatsApp'
  } else if (type === 'image') {
    if (!image || typeof image !== 'string' || !/^https?:\/\//i.test(image)) {
      throw new Error('image harus berupa URL gambar HTTP(S) yang valid.')
    }
    if (typeof conn.waUploadToServer !== 'function') {
      throw new Error('Uploader media Baileys tidak tersedia pada socket ini.')
    }
    if (!Number.isFinite(dimLevel) || dimLevel < 0 || dimLevel > 1) {
      throw new Error('dimLevel harus berupa angka antara 0 sampai 1.')
    }

    const prepared = await prepareWAMessageMedia(
      { image: { url: image } },
      {
        logger: conn.logger || logger,
        userJid: conn.user?.id,
        upload: conn.waUploadToServer,
        options: {}
      }
    )
    const uploaded = prepared?.imageMessage
    if (!uploaded?.directPath || !uploaded?.mediaKey || !uploaded?.fileEncSha256 || !uploaded?.fileSha256) {
      throw new Error('Upload wallpaper gagal: metadata media tidak lengkap.')
    }
    themeSetting.customImage = {
      directPath: uploaded.directPath,
      mediaKey: uploaded.mediaKey,
      fileEncSha256: uploaded.fileEncSha256,
      fileSha256: uploaded.fileSha256,
      dimLevel
    }
    description = 'Wallpaper gambar custom'
  } else if (type === 'stock' || type === 'live') {
    if (!id || typeof id !== 'string') {
      throw new Error(`ID wallpaper ${type === 'live' ? 'animasi' : 'bawaan'} wajib diisi.`)
    }
    if (!Number.isFinite(dimLevel) || dimLevel < 0 || dimLevel > 1) {
      throw new Error('dimLevel harus berupa angka antara 0 sampai 1.')
    }
    if (type === 'live') {
      themeSetting.animatedWallpaper = {
        animatedWallpaperId: id,
        dimLevel
      }
      description = `Wallpaper animasi ID: ${id}`
    } else {
      themeSetting.stockImage = {
        stockImageId: id,
        dimLevel
      }
      description = `Wallpaper bawaan ID: ${id}`
    }
  } else if (type === 'color') {
    if (!color) throw new Error('Warna wajib diisi. Contoh: { color: \'pink\' }.')
    const light = parseColor(color)
    const darkColor = parseColor(dark || color)

    themeSetting.colorSchemeId = bubble
      ? themeSetting.colorSchemeId
      : (light.theme || 'Pink@Minimal')
    themeSetting.solidColor = {
      backgroundLightArgb: toArgb(light.hex),
      backgroundDarkArgb: toArgb(darkColor.hex),
      colorLight: `#${light.hex}`,
      colorDark: `#${darkColor.hex}`,
      isDoodleEnabled: !noDoodle
    }

    description = dark
      ? `Warna terang #${light.hex} dan gelap #${darkColor.hex}`
      : `Warna #${light.hex}`
    if (noDoodle) description += ' tanpa doodle'
  } else {
    throw new Error('type harus salah satu dari: color, image, stock, live, reset.')
  }

  const metadata = await conn.groupMetadata(groupJid)
  const user = conn.user || conn.authState?.creds?.me || {}
  const addressingMode = metadata?.addressingMode || 'lid'
  const meId = addressingMode === 'lid' && user.lid ? user.lid : user.id
  if (!meId) throw new Error('Identitas akun bot tidak ditemukan.')

  const messageBytes = proto.Message.encode({
    protocolMessage: {
      type: proto.Message.ProtocolMessage.Type.CHAT_THEME_SETTING,
      chatThemeSetting: themeSetting
    }
  }).finish()

  const encrypted = await conn.signalRepository.encryptGroupMessage({
    group: groupJid,
    data: makePadding(Buffer.from(messageBytes)),
    meId
  })

  const stanzaId = `3EB0${crypto.randomBytes(8).toString('hex').toUpperCase()}`
  await conn.sendNode({
    tag: 'message',
    attrs: {
      id: stanzaId,
      to: groupJid,
      type: 'media',
      addressing_mode: addressingMode
    },
    content: [{
      tag: 'enc',
      attrs: { v: '2', type: 'skmsg', mediatype: 'chat_theme' },
      content: encrypted.ciphertext
    }]
  })

  return { success: true, description }
}

export { COLOR_PRESETS }
