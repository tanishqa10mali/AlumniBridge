const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');
const mongoose = require('mongoose');
const { Message } = require('./models');

const DIR = path.join(__dirname, 'private_uploads'); // not publicly served
fs.mkdirSync(DIR, { recursive: true });

const TYPES = {
    'image/jpeg': '.jpg',
    'image/png': '.png',
    'application/pdf': '.pdf',
    'application/msword': '.doc',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document': '.docx',
};

const upload = multer({
    storage: multer.diskStorage({
        destination: DIR,
        filename: (req, file, cb) => cb(null, crypto.randomUUID() + TYPES[file.mimetype]),
    }),
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: (req, file, cb) => cb(null, Boolean(TYPES[file.mimetype])),
}).single('file');

module.exports = (app, auth) => {
    app.post('/api/messages/attach', auth, (req, res) => {
        upload(req, res, async (err) => {
            if (err || !req.file)
                return res.status(400).json({ error: 'Send a JPG, PNG, PDF or Word file under 5 MB.' });

            const sender_email = String(req.user.email || '').toLowerCase();
            const receiver_email = String(req.body.receiver_email || '').toLowerCase();
            if (!sender_email || !receiver_email || sender_email === receiver_email) {
                fs.unlink(req.file.path, () => {});
                return res.status(400).json({ error: 'Invalid receiver.' });
            }
            try {
                await Message.create({
                    sender_email,
                    receiver_email,
                    message_text: req.body.message_text || `📎 ${req.file.originalname}`,
                    attachment: {
                        stored_name: req.file.filename,
                        original_name: req.file.originalname,
                        mime_type: req.file.mimetype,
                    },
                });
                res.status(201).json({ message: 'File sent.' });
            } catch (error) {
                console.error(error);
                fs.unlink(req.file.path, () => {});
                res.status(500).json({ error: 'Could not send the file.' });
            }
        });
    });

    app.get('/api/messages/file/:id', auth, async (req, res) => {
        try {
            const me = String(req.user.email || '').toLowerCase();
            const msg = mongoose.isValidObjectId(req.params.id)
                && await Message.findById(req.params.id).lean();
            if (!msg?.attachment?.stored_name || ![msg.sender_email, msg.receiver_email].includes(me))
                return res.status(404).json({ error: 'File not found.' });
            res.download(path.join(DIR, msg.attachment.stored_name), msg.attachment.original_name);
        } catch (error) {
            console.error(error);
            res.status(500).json({ error: 'Could not open the file.' });
        }
    });
};