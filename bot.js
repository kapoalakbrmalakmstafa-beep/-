const { default: makeWASocket, useMultiFileAuthState, disconnectReason } = require('@whiskeysockets/baileys');
const { Boom } = require('@hapi/boom');
const qrcode = require('qrcode-terminal');

let settings = {
    emoji: '🔥', 
    autoReply: true, 
    replyText: 'أهلاً بك، أنا بوت كابو. سيتم الرد عليك قريباً! 🤖'
};

async function startKapoBot() {
    const { state, saveCreds } = await useMultiFileAuthState('auth_info');
    const sock = makeWASocket({
        auth: state,
        printQRInTerminal: true, 
        logger: require('pino')({ level: 'silent' })
    });

    sock.ev.on('creds.update', saveCreds);

    sock.ev.on('connection.update', (update) => {
        const { connection, lastDisconnect } = update;
        if (connection === 'close') {
            let shouldReconnect = (lastDisconnect.error instanceof Boom)?.output?.statusCode !== disconnectReason.loggedOut;
            if (shouldReconnect) startKapoBot();
        } else if (connection === 'open') {
            console.log('✅ مبروك يا كابو.. البوت اتصل بالواتساب وشغال دلوقتي!');
        }
    });

    sock.ev.on('messages.upsert', async m => {
        const msg = m.messages[0];
        if (!msg.message || msg.key.fromMe) return;

        const sender = msg.key.remoteJid;
        const body = msg.message.conversation || msg.message.extendedTextMessage?.text || "";

        if (sender === 'status@broadcast') {
            await sock.sendMessage(sender, { react: { text: settings.emoji, key: msg.key } }, { statusJidList: [msg.key.participant] });
        }

        if (body.startsWith('.ايموجي ')) {
            settings.emoji = body.split(' ')[1];
            await sock.sendMessage(sender, { text: `✅ تم تحديث إيموجي التفاعل لـ: ${settings.emoji}` });
        }

        if (settings.autoReply && sender.endsWith('@s.whatsapp.net')) {
            setTimeout(async () => {
                await sock.sendMessage(sender, { text: settings.replyText });
            }, 2000);
        }
    });
}

startKapoBot();
