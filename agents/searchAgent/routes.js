const express = require('express');
const { AlumniUser, Event } = require('../../models');
const { searchData } = require('./searchAgent');

const router = express.Router();

function normalizeSuggestion(value) {
    return String(value || '').toLowerCase().replace(/[^a-z0-9]/g, '');
}

router.get('/suggestions', async (req, res) => {
    const query = String(req.query.q || '').trim().toLowerCase();
    if (query.length < 2) return res.status(200).json({ suggestions: [] });

    try {
        const [alumniRows, eventRows] = await Promise.all([
            AlumniUser.find({
                is_active: true,
                $or: [{ registration_status: 'Completed' }, { registration_status: null }],
            }).select('full_name department current_company job_title expertise').lean(),
            Event.find({
                target_role: 'All',
                target_department: null,
                target_year: null,
                target_location: null,
                target_job_field: null,
            }).select('title event_type location').lean(),
        ]);

        const candidates = [
            ...alumniRows.flatMap((person) => [
                person.full_name,
                person.current_company,
                person.job_title,
                person.department,
                ...(person.expertise ? String(person.expertise).split(/[,;|]/) : []),
            ]),
            ...eventRows.flatMap((event) => [event.title, event.event_type, event.location]),
        ].filter(Boolean);

        const normalizedQuery = normalizeSuggestion(query);
        const words = (value) => String(value).toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
        const suggestions = [...new Set(candidates)]
            .filter((value) => {
                const normalized = normalizeSuggestion(value);
                return normalized.includes(normalizedQuery) ||
                    words(value).some((word) => word.startsWith(query)) ||
                    words(value).map((word) => word[0]).join('').startsWith(normalizedQuery);
            })
            .slice(0, 8);

        return res.status(200).json({ suggestions });
    } catch (error) {
        console.error('Search Suggestions Error:', error);
        return res.status(500).json({ error: 'Suggestions are temporarily unavailable.' });
    }
});

router.get('/', async (req, res) => {
    const query = String(req.query.q || '').trim();
    if (!query) return res.status(200).json({ intent: { originalQuery: '', company: null }, alumni: [], posts: [] });
    if (query.length > 200) return res.status(400).json({ error: 'Search query must be 200 characters or fewer.' });

    try {
        const [alumniRows, eventRows] = await Promise.all([
            AlumniUser.find({
                is_active: true,
                $or: [{ registration_status: 'Completed' }, { registration_status: null }],
            }).select('full_name department batch_year current_company job_title job_field experience_years expertise location profile_picture_url').lean(),
            // Only broadly visible events are included in public search results.
            Event.find({
                target_role: 'All',
                target_department: null,
                target_year: null,
                target_location: null,
                target_job_field: null,
            }).select('title description event_date location event_type posted_by_role').lean(),
        ]);

        const alumni = alumniRows.map((person) => ({
            id: String(person._id),
            name: person.full_name,
            department: person.department,
            batch: person.batch_year,
            company: person.current_company,
            jobRole: person.job_title,
            jobField: person.job_field,
            experience: person.experience_years,
            skills: person.expertise,
            location: person.location,
            profilePictureUrl: person.profile_picture_url,
        }));
        const posts = eventRows.map((event) => ({
            id: String(event._id),
            caption: event.title,
            description: event.description,
            eventDate: event.event_date,
            location: event.location,
            eventType: event.event_type,
            authorName: event.posted_by_role === 'Alumni' ? 'Alumni' : 'AlumniBridge',
        }));

        return res.status(200).json(await searchData(query, alumni, posts));
    } catch (error) {
        console.error('Search Agent Error:', error);
        return res.status(500).json({ error: 'Search is temporarily unavailable.' });
    }
});

module.exports = router;
