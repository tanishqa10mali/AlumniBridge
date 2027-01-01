const express = require('express');
const mongoose = require('mongoose');
const { AlumniUser, StudentUser, FacultyUser, AdminUser } = require('../models');
const { Birthday } = require('./birthday');

const Post = mongoose.model('Post', new mongoose.Schema({
    author_id: String,
    author: String,
    department: String,
    text: { type: String, default: '', maxlength: 3000 },
    photo: { type: String, default: '' },
    liked_by: [String],
    reposts: { type: Number, default: 0 },
    reposted_by: [String],
    comments: [{ author: String, text: String }],
    hidden: { type: Boolean, default: false },
    key: { type: String, unique: true, sparse: true }, // one birthday post per person per year
    contact_email: String,
}, { timestamps: true }), 'posts');

async function findAuthor(user) {
    const Model = { Alumni: AlumniUser, Student: StudentUser, Faculty: FacultyUser }[user.role] || AdminUser;
    const doc = await Model.findById(user.id).lean();
    return {
        name: doc?.full_name || doc?.admin_username || user.email,
        department: doc?.department || user.department || '',
    };
}

// Creates today's birthday posts (India time). Safe to run on every feed load.
async function addBirthdayPosts() {
    const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
    const year = Number(today.slice(0, 4));
    const days = [today.slice(5)];
    const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
    if (days[0] === '02-28' && !leap) days.push('02-29');

    const list = await Birthday.find({ show_post: true, dob: new RegExp(`(${days.join('|')})$`) });
    for (const b of list) {
        const a = await AlumniUser.findById(b.alumni_id).lean();
        if (!a || a.is_active === false) continue;
        const key = `birthday-${b.alumni_id}-${year}`;
        await Post.updateOne({ key }, { $setOnInsert: {
            author_id: b.alumni_id, author: a.full_name, department: a.department, contact_email: a.email,
            text: `🎂 Happy birthday, ${a.full_name}!\nWishing you a wonderful year ahead. Leave your wishes below.`,
        } }, { upsert: true });
    }
}

const canRemove = (p, user) => p.author_id === user.id
    || (user.role === 'Department Admin' && p.department === user.department);

// The shape the Feed screen reads
const view = (p, user) => ({
    id: String(p._id), author: p.author, department: p.department, text: p.text,
    hasPhoto: p.hasPhoto, mine: p.author_id === user.id, removable: canRemove(p, user),
    email: p.author_id === user.id ? undefined : p.contact_email,
    likes: p.liked_by.length, liked: p.liked_by.includes(user.id), reposts: p.reposts, reposted: (p.reposted_by || []).includes(user.id),
    comments: p.comments.map((c) => ({ author: c.author, text: c.text })),
});

module.exports = (auth) => {
    const router = express.Router();
    router.use(auth);

    router.get('/', async (req, res) => {
        await addBirthdayPosts().catch((err) => console.error('Birthday posts:', err.message));
        const rows = await Post.aggregate([
            { $match: { hidden: { $ne: true } } },
            { $sort: { createdAt: -1 } },
            { $limit: 30 },
            { $addFields: { hasPhoto: { $gt: [{ $strLenBytes: { $ifNull: ['$photo', ''] } }, 0] } } },
            { $project: { photo: 0 } }, // photos load separately so the text appears first
        ]);
        res.json(rows.map((p) => view(p, req.user)));
    });

    router.get('/:id/photo', async (req, res) => {
        const post = mongoose.isValidObjectId(req.params.id) && await Post.findOne({ _id: req.params.id, hidden: { $ne: true } }).select('photo');
        res.json({ photo: post?.photo || '' });
    });

    router.post('/', async (req, res) => {
        const text = String(req.body.text || '').trim();
        const photo = String(req.body.photo || '');
        if (!text && !photo) return res.status(400).json({ error: 'Add a photo or a caption.' });
        if (photo && !/^data:image\/(jpeg|png|webp|gif);base64,/.test(photo)) {
            return res.status(400).json({ error: 'Use a JPEG, PNG, WEBP or GIF photo.' });
        }
        const { name, department } = await findAuthor(req.user);
        const post = await Post.create({ author_id: req.user.id, author: name, department, text, photo });
        res.status(201).json({ id: String(post._id) });
    });

    const change = (path, apply) => router.post(path, async (req, res) => {
        const post = mongoose.isValidObjectId(req.params.id) && await Post.findById(req.params.id);
        if (!post) return res.status(404).json({ error: 'Post not found.' });
        await apply(post, req);
        await post.save();
        res.json(view(post, req.user));
    });

    change('/:id/like', (post, req) => {
        if (post.liked_by.includes(req.user.id)) post.liked_by.pull(req.user.id);
        else post.liked_by.push(req.user.id);
    });
    // Tap again to undo
    change('/:id/repost', (post, req) => {
        if (post.reposted_by.includes(req.user.id)) {
            post.reposted_by.pull(req.user.id);
            post.reposts = Math.max(0, post.reposts - 1);
        } else {
            post.reposted_by.push(req.user.id);
            post.reposts += 1;
        }
    });
    change('/:id/comments', async (post, req) => {
        const text = String(req.body.text || '').trim().slice(0, 1000);
        if (text) post.comments.push({ author: (await findAuthor(req.user)).name, text });
    });

    // Delete only hides the post, so it can be undone
    const setHidden = (hidden) => async (req, res) => {
        const post = mongoose.isValidObjectId(req.params.id) && await Post.findById(req.params.id);
        if (!post) return res.status(404).json({ error: 'Post not found.' });
        if (!canRemove(post, req.user)) return res.status(403).json({ error: 'You cannot change this post.' });
        post.hidden = hidden;
        await post.save();
        res.json({ ok: true });
    };
    router.delete('/:id', setHidden(true));
    router.post('/:id/restore', setHidden(false));

    return router;
};

module.exports.Post = Post;
module.exports.addBirthdayPosts = addBirthdayPosts;
