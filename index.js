const http = require('http');
http.createServer((req,res)=>{res.end('Bot is running')}).listen(process.env.PORT || 3000);
const { default: makeWASocket, useMultiFileAuthState, DisconnectReason } = require('@whiskeysockets/baileys')
const pino = require('pino')

const EMPEROR = '249993216361@s.whatsapp.net'
const PREFIX = 'بوت👑'
let botOn = true
let warnings = {}
let banned = []

async function start() {
    const { state, saveCreds } = await useMultiFileAuthState('session')
    const sock = makeWASocket({ auth: state, logger: pino({ level: 'silent' }), printQRInTerminal: true })
    if (!state.creds.registered) {
const code = await sock.requestPairingCode('249907772669')
console.log('PAIRING CODE:', code)
    }
    sock.ev.on('creds.update', saveCreds)

    sock.ev.on('connection.update', (u) => {*
        if (u.connection === 'close') *{*
            console.log('Closed, retry in 30s...')
setTimeout(() => start(), 30000)
    }
        if (u.connection === 'open') console.log('✅ البوت اشتغل!')
    })

    sock.ev.on('messages.upsert', async ({ messages }) => {
        const msg = messages[0]
        if (!msg.message || msg.key.fromMe) return
        const jid = msg.key.remoteJid
        const isGroup = jid.endsWith('@g.us')
        if (!isGroup) return
        const sender = msg.key.participant || msg.key.remoteJid
        const text = msg.message.conversation || msg.message.extendedTextMessage?.text || ''

        // اوامر الامبراطور بس
        if (text === '!ايقاف_البوت' && sender === EMPEROR) { botOn = false; await sock.sendMessage(jid, { text: 'البوت متوقف ⏸️ بأمر من الامبراطور 👑' }); return }
        if (text === '!تشغيل_البوت' && sender === EMPEROR) { botOn = true; await sock.sendMessage(jid, { text: 'البوت اشتغل تاني ✅ 👑' }); return }
        if (text.includes('حالة_البوت')) { await sock.sendMessage(jid, { text: botOn ? '🤖 حالة البوت: شغال ✅' : '🤖 حالة البوت: واقف ⏸️' }); return }
        if (!botOn) return
        if (banned.includes(sender)) { await sock.groupParticipantsUpdate(jid, [sender], 'remove'); return }

        // حماية
        const meta = await sock.groupMetadata(jid)
        const isAdmin = meta.participants.find(p => p.id === sender)?.admin
        if (isAdmin || sender === EMPEROR) return

        let reason = ''
        if (text.includes('http') || text.includes('chat.whatsapp')) reason = 'ارسال روابط'
        if (text.includes('تعال خاص')) reason = 'كلام ممنوع'
        if (reason) {
            await sock.sendMessage(jid, { delete: msg.key })
            warnings[sender] = (warnings[sender] || 0) + 1
            if (warnings[sender] >= 3) {
                await sock.sendMessage(jid, { text: `🚫 @${sender.split('@')[0]} اتطرد! وصل 3 تحذيرات`, mentions: [sender] })
                await sock.groupParticipantsUpdate(jid, [sender], 'remove')
                banned.push(sender); warnings[sender] = 0
            } else {
                await sock.sendMessage(jid, { text: `⚠️ @${sender.split('@')[0]} تحذير ${warnings[sender]}/3 - السبب: ${reason}`, mentions: [sender] })
            }
        }
    })
}
start()
