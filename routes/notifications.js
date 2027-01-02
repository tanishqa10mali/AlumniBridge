const express = require('express');
const mongoose = require('mongoose');
const { AlumniUser } = require('../models');
const { Post, addBirthdayPosts } = require('./posts');

const Seen = mongoose.model('NotificationSeen', new mongoose.Schema({ user_id: { type: String, unique: true }, at: Date }), 'notification_seen');

// Alumni are told about posts and birthdays from their own batch
async function list(user) {
    if (user.role !== 'Alumni') return [];
    await addBirthdayPosts().catch((err) => console.error('Birthday posts:', err.message));
    const me = await AlumniUser.findById(user.id).select('batch_year').lean();
    if (!me) return [];
    const mates = await AlumniUser.find({ batch_year: me.batch_year, _id: { $ne: user.id } }).select('_id').lean();
    const posts = await Post.find({ author_id: { $in: mates.map((m) => String(m._id)) }, hidden: { $ne: true } })
        .sort({ createdAt: -1 }).limit(30).select('author key createdAt');
    const seen = await Seen.findOne({ user_id: user.id });
    return posts.map((p) => ({
        id: String(p._id),
        text: p.key ? `It is ${p.author}'s birthday. Send your wishes.` : `${p.author} from your batch made a new post.`,
        read: Boolean(seen && p.createdAt <= seen.at),
    }));
}

module.exports = (auth) => {
    const r = express.Router();
    r.use(auth);
    r.get('/', async (req, res) => res.json(await list(req.user)));
    r.get('/unread-count', async (req, res) => res.json({ count: (await list(req.user)).filter((n) => !n.read).length }));
    r.post('/read', async (req, res) => {
        await Seen.updateOne({ user_id: req.user.id }, { at: new Date() }, { upsert: true });
        res.json({ ok: true });
    });
    return r;
};
