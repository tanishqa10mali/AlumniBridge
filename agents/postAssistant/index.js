const { createAgentResult } = require('../types');

const ROLE_SECTIONS = {
    'Main Admin': {
        section: 'admin',
        allowedTypes: ['Event', 'Achievement'],
        defaultType: 'Event',
        defaultTargetRole: 'All',
        defaultLocation: 'RIT Campus',
    },
    'Department Admin': {
        section: 'admin',
        allowedTypes: ['Event', 'Achievement'],
        defaultType: 'Event',
        defaultTargetRole: 'All',
        defaultLocation: 'RIT Campus',
    },
    Alumni: {
        section: 'alumni',
        allowedTypes: ['Job', 'Internship', 'Achievement'],
        defaultType: 'Job',
        defaultTargetRole: 'Student',
        defaultLocation: 'Remote / Hybrid',
    },
    Student: {
        section: 'member',
        allowedTypes: ['Achievement'],
        defaultType: 'Achievement',
        defaultTargetRole: 'All',
        defaultLocation: 'RIT Campus',
    },
    Faculty: {
        section: 'member',
        allowedTypes: ['Achievement'],
        defaultType: 'Achievement',
        defaultTargetRole: 'All',
        defaultLocation: 'RIT Campus',
    },
};

const ALLOWED_IMAGE_MIMES = new Set([
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/gif',
]);

// ~4MB base64 payload guard
const MAX_BASE64_LENGTH = 5_600_000;

function getRoleConfig(role) {
    return ROLE_SECTIONS[role] || null;
}

function isValidHttpUrl(value) {
    if (!value) return true;
    try {
        const parsed = new URL(String(value).trim());
        return parsed.protocol === 'http:' || parsed.protocol === 'https:';
    } catch {
        return false;
    }
}

function sanitizeDraftText(text) {
    return String(text || '')
        .replace(/\b[\w.+-]+@[\w-]+\.[\w.-]+\b/g, '[email hidden]')
        .replace(/\b(?:\+?\d{1,3}[-.\s]?)?\d{10}\b/g, '[phone hidden]')
        .trim();
}

function parseImageInput(input) {
    const rawBase64 = input?.image_base64;
    if (!rawBase64) return { image: null, error: null };

    let mimeType = String(input?.image_mime_type || '').trim().toLowerCase();
    let base64Data = String(rawBase64).trim();

    const dataUrlMatch = base64Data.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
    if (dataUrlMatch) {
        mimeType = mimeType || dataUrlMatch[1].toLowerCase();
        base64Data = dataUrlMatch[2];
    }

    if (!ALLOWED_IMAGE_MIMES.has(mimeType)) {
        return { image: null, error: 'Unsupported image format. Use JPEG, PNG, WEBP, or GIF.' };
    }
    if (base64Data.length > MAX_BASE64_LENGTH) {
        return { image: null, error: 'Uploaded image is too large for drafting.' };
    }

    return { image: { mimeType, data: base64Data }, error: null };
}

function resolvePostType(roleConfig, requestedType, notes) {
    if (requestedType && roleConfig.allowedTypes.includes(requestedType)) {
        return requestedType;
    }

    const text = String(notes || '').toLowerCase();
    if (roleConfig.section === 'alumni') {
        if (text.includes('intern')) return 'Internship';
        if (
            text.includes('achieve') ||
            text.includes('award') ||
            text.includes('selected') ||
            text.includes('won')
        ) {
            return 'Achievement';
        }
        return 'Job';
    }

    if (roleConfig.section === 'admin') {
        if (
            text.includes('achieve') ||
            text.includes('award') ||
            text.includes('winner') ||
            text.includes('rank')
        ) {
            return 'Achievement';
        }
        return 'Event';
    }

    return 'Achievement';
}

function buildSectionPrompt({ actor, roleConfig, postType, title, eventDate, location, notes, hasImage }) {
    const guidanceByType = {
        Event: 'Frame as an official RIT institute announcement (events, webinars, workshops, drives, reunions) with clear date, venue, and call to action.',
        Job: 'Frame as an alumni job referral/opening with role, eligibility/batch notes if present, location, and application guidance.',
        Internship: 'Frame as an alumni internship opportunity with domain, duration/mode if present, and application guidance.',
        Achievement: 'Frame as a celebratory milestone post (hackathon win, publication, promotion, certification, fellowship) crediting the achiever.',
    };

    return [
        'You are the Post Assistant for AlumniBridge (RIT).',
        `Actor Role: ${actor.role} (Section: ${roleConfig.section}).`,
        `Allowed post types for this login: ${roleConfig.allowedTypes.join(', ')}.`,
        `Selected Post Type: ${postType}.`,
        guidanceByType[postType],
        'Rules: Ground facts in the provided image and notes. Do NOT invent salaries, dates, venues, links, or contact info.',
        'Keep the caption crisp, mobile-readable, and finish with 3-5 relevant hashtags.',
        hasImage ? 'Read any visible poster/certificate/flyer text accurately.' : 'No image attached; use notes only.',
        `Draft Title Hint: ${title}`,
        `Date Hint: ${eventDate}`,
        `Location Hint: ${location}`,
        `User Notes: ${notes || '(none)'}`,
    ].join('\n');
}

async function generateWithGemini({ prompt, image }) {
    // Uses Groq. The old function name is kept so the rest of the file does not change.
    const apiKey = (process.env.GROQ_API_KEY || '').trim();
    if (!apiKey) return null;

    const content = [{ type: 'text', text: prompt }];
    if (image) {
        content.push({ type: 'image_url', image_url: { url: `data:${image.mimeType};base64,${image.data}` } });
    }

    const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
        body: JSON.stringify({
            model: process.env.GROQ_VISION_MODEL || 'qwen/qwen3.8-27b',
            messages: [{ role: 'user', content }],
        }),
    });

    if (!res.ok) {
        const body = await res.json().catch(() => null);
        throw new Error(`Groq request failed with status ${res.status}: ${body?.error?.message || 'no details'}`);
    }

    const json = await res.json();
    const text = json?.choices?.[0]?.message?.content || '';
    // Some models include their reasoning; keep only the answer
    return text.replace(/<think>[\s\S]*?(<\/think>|$)/g, '').trim() || null;
}

function buildFallbackCaption({ postType, title, eventDate, location, applyLink, notes, hasImage }) {
    const prefix =
        postType === 'Achievement'
            ? `Proud to share this milestone: ${title}`
            : postType === 'Internship'
            ? `Internship opportunity: ${title}`
            : postType === 'Job'
            ? `Job opening: ${title}`
            : `Announcement: ${title}`;

    const tag =
        postType === 'Achievement'
            ? '#RITAchievements #AlumniBridge'
            : postType === 'Job' || postType === 'Internship'
            ? '#RITCareers #AlumniBridge'
            : '#RITCampus #AlumniBridge';

    return [
        prefix,
        notes || (hasImage ? 'Details extracted from uploaded poster/image — please verify before posting.' : ''),
        `Date: ${eventDate}`,
        `Location: ${location}`,
        applyLink ? `Apply: ${applyLink}` : null,
        tag,
    ]
        .filter(Boolean)
        .join('\n');
}

async function runPostAssistant({ actor, input }) {
    const startedAt = Date.now();
    const roleConfig = getRoleConfig(actor?.role);

    if (!roleConfig) {
        return createAgentResult({
            status: 'blocked',
            reasons: ['Your login role is not permitted to use Post Assistant.'],
            requiresApproval: true,
            auditMeta: { latencyMs: Date.now() - startedAt, provider: 'role-guard' },
        });
    }

    const { image, error: imageError } = parseImageInput(input);
    if (imageError) {
        return createAgentResult({
            status: 'blocked',
            reasons: [imageError],
            requiresApproval: true,
            auditMeta: { latencyMs: Date.now() - startedAt, provider: 'image-guard' },
        });
    }

    const applyLink = input?.apply_link ? String(input.apply_link).trim() : null;
    if (applyLink && !isValidHttpUrl(applyLink)) {
        return createAgentResult({
            status: 'blocked',
            reasons: ['Apply link must start with http:// or https://.'],
            requiresApproval: true,
            auditMeta: { latencyMs: Date.now() - startedAt, provider: 'url-guard' },
        });
    }

    const notes = sanitizeDraftText(input?.notes || '');
    if (input?.caption_only) {
        let caption = notes || 'Sharing a moment with the AlumniBridge community.\n#AlumniBridge #RIT';
        let provider = 'template-fallback';
        const reasons = ['Sample caption. Please edit it before posting.'];
        if (process.env.GROQ_API_KEY) {
            try {
                const prompt = `You write captions for a college alumni network. The person posting is a ${actor?.role || 'member'}. Write in first person, as that person. First read the photo carefully, including printed and handwritten text, and use specific details such as event, institute and date. For certificates, claim a prize only if it is clearly marked; otherwise say "took part in". Do not guess unclear facts. Trust the user's notes over the photo. 2 to 4 sentences, at most 2 emojis, then 3 to 4 hashtags. Return only the caption. Notes: ${notes || '(none)'}`;
                const text = await generateWithGemini({ prompt, image });
                if (text) {
                    caption = sanitizeDraftText(text);
                    provider = 'groq';
                    reasons[0] = 'AI caption. Please edit it before posting.';
                }
            } catch (err) {
                reasons.push(`AI unavailable (${err.message}).`);
            }
        }
        return createAgentResult({
            data: { draft: { description: caption } },
            reasons,
            auditMeta: { latencyMs: Date.now() - startedAt, provider, usedImage: Boolean(image) },
        });
    }

    if (!notes && !image && !input?.title) {
        return createAgentResult({
            status: 'blocked',
            reasons: ['Upload an image/poster or add short notes to generate a draft.'],
            requiresApproval: true,
            auditMeta: { latencyMs: Date.now() - startedAt, provider: 'input-guard' },
        });
    }

    const reasons = ['Draft only — review and publish manually; auto-posting is disabled.'];
    if (input?.event_type && !roleConfig.allowedTypes.includes(input.event_type)) {
        reasons.push(
            `Requested type "${input.event_type}" is not allowed for ${actor.role}; restricted to ${roleConfig.allowedTypes.join(', ')}.`
        );
    }

    const postType = resolvePostType(roleConfig, input?.event_type, notes || input?.title);
    const title =
        sanitizeDraftText(input?.title) ||
        (notes ? notes.slice(0, 90) : `${postType} Update — ${actor.department || 'RIT'}`);
    const location = sanitizeDraftText(input?.location) || roleConfig.defaultLocation;
    const eventDate = input?.event_date || new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);

    let description = buildFallbackCaption({
        postType,
        title,
        eventDate,
        location,
        applyLink,
        notes,
        hasImage: Boolean(image),
    });
    let provider = 'template-fallback';

    if (input?.use_ai !== false && process.env.GROQ_API_KEY) {
        try {
            const prompt = buildSectionPrompt({
                actor,
                roleConfig,
                postType,
                title,
                eventDate,
                location,
                notes,
                hasImage: Boolean(image),
            });
            const aiText = await generateWithGemini({ prompt, image });
            if (aiText) {
                description = sanitizeDraftText(aiText);
                provider = process.env.GROQ_VISION_MODEL || 'qwen/qwen3.8-27b';
                reasons.push(image ? 'Generated from image + notes via Groq.' : 'Generated from notes via Groq.');
            }
        } catch (err) {
            reasons.push(`Fallback template used (${err.message}).`);
        }
    }

    const draft = {
        title,
        description,
        event_date: eventDate,
        location,
        event_type: postType,
        apply_link: applyLink,
        target_role: input?.target_role || roleConfig.defaultTargetRole,
        target_department: input?.target_department || actor.department || null,
        target_year: input?.target_year ? Number(input.target_year) : null,
        target_location: input?.target_location || null,
        target_job_field: input?.target_job_field || null,
    };

    return createAgentResult({
        status: 'ok',
        data: {
            draft,
            role_section: roleConfig.section,
            allowed_post_types: roleConfig.allowedTypes,
        },
        reasons,
        requiresApproval: true,
        auditMeta: {
            latencyMs: Date.now() - startedAt,
            provider,
            section: roleConfig.section,
            usedImage: Boolean(image),
            autoPublish: false,
        },
    });
}

module.exports = { runPostAssistant, ROLE_SECTIONS };