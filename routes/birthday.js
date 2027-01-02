const express = require('express');
const mongoose = require('mongoose');

// Separate collection, so no profile or directory API can leak the date
const Birthday = mongoose.model('Birthday', new mongoose.Schema({
    alumni_id: { type: String, required: true, unique: true },
    dob: { type: String, required: true }, // YYYY-MM-DD
    show_post: { type: Boolean, default: true },
}), 'birthdays');

const router = (auth) => {
    const r = express.Router();
    r.use(auth, (req, res, next) => (req.user.role === 'Alumni' ? next() : res.status(403).json({ error: 'Alumni only.' })));
    r.get('/', async (req, res) => {
        const b = await Birthday.findOne({ alumni_id: req.user.id });
        res.json({ dob: b?.dob || '', show_post: b?.show_post ?? true });
    });
    r.put('/', async (req, res) => {
        const { dob, show_post } = req.body;
        if (!/^\d{4}-\d{2}-\d{2}$/.test(dob) || isNaN(Date.parse(dob))) return res.status(400).json({ error: 'Enter a valid date.' });
        await Birthday.updateOne({ alumni_id: req.user.id }, { dob, show_post: Boolean(show_post) }, { upsert: true });
        res.json({ ok: true });
    });
    return r;
};

module.exports = { router, Birthday };
