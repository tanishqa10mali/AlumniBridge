
const {
    generateEmbedding,
    cosineSimilarity
} = require("./embedding");

const cache = new Map();

function normalize(value) {
    return String(value || "")
        .toLowerCase()
        .replace(/[^a-z0-9.+#\s]/g, " ")
        .replace(/\s+/g, " ")
        .trim();
}

const stopWords = new Set([
    "find", "show", "me", "i", "want", "the", "a", "an",
    "who", "has", "have", "with", "in", "at", "and",
    "for", "alumni", "person", "people", "works", "work",
    "working", "professional", "professionals", "experience",
    "experienced", "built", "builds", "build", "developed",
    "develops", "created", "create", "projects", "project"
]);

const aliases = {
    cloud: [
        "cloud", "cloud computing", "cloud professional",
        "cloud engineer", "cloud developer", "aws",
        "amazon web services", "cloud infrastructure",
        "devops"
    ],
    ml: [
        "ml", "machine learning", "machine learning projects",
        "artificial intelligence", "ai", "aiml"
    ],
    aws: [
        "aws", "amazon web services", "cloud computing"
    ],
    python: ["python", "python programming"],
    java: ["java", "java programming"],
    react: ["react", "reactjs", "react.js"]
};

function getQueryTerms(query) {
    const text = normalize(query);
    const terms = text.split(" ").filter(
        word => word.length > 1 && !stopWords.has(word)
    );

    const expanded = new Set(terms);

    for (const term of terms) {
        if (aliases[term]) {
            aliases[term].forEach(alias => expanded.add(normalize(alias)));
        }
    }

    if (text.includes("machine learning") ||
        text.includes("aiml") ||
        /\bml\b/.test(text)) {
        expanded.add("machine learning");
        expanded.add("ml");
        expanded.add("ai");
    }

    return [...expanded];
}

function profileText(person) {
    return [
        person.name,
        person.company,
        person.jobRole,
        person.department,
        person.skills,
        person.projects,
        person.bio,
        person.experience,
        person.achievements,
        person.technologies,
        person.searchAliases,
        person.certifications
    ].flat(Infinity).filter(Boolean).join(" ");
}

function postText(post) {
    return [
        post.caption,
        post.authorName,
        post.keywords,
        post.project,
        post.description,
        post.technologies,
        post.searchAliases
    ].flat(Infinity).filter(Boolean).join(" ");
}

async function getEmbedding(text) {
    const key = normalize(text);

    if (!cache.has(key)) {
        const promise = generateEmbedding(text);
        cache.set(key, promise);

        try {
            return await promise;
        } catch (error) {
            cache.delete(key);
            throw error;
        }
    }

    return cache.get(key);
}

async function similarity(queryEmbedding, content) {
    return cosineSimilarity(
        queryEmbedding,
        await getEmbedding(content)
    );
}

function detectCompany(query, alumni) {
    const text = normalize(query);

    return alumni.find(person =>
        person.company &&
        text.includes(normalize(person.company))
    )?.company || null;
}

function keywordScore(query, content) {
    const text = normalize(content);
    const terms = getQueryTerms(query);

    if (!terms.length) return 0;

    const matched = terms.filter(term =>
        text.includes(term)
    );

    return matched.length / terms.length;
}

async function searchData(query, alumni, posts) {
    const queryEmbedding = await getEmbedding(query);
    const company = detectCompany(query, alumni);

    const alumniResults = [];

    for (const person of alumni) {
        if (
            company &&
            normalize(person.company) !== normalize(company)
        ) continue;

        const ownPosts = posts.filter(post =>
            String(post.authorId) === String(person.id)
        );

        const content = [
            profileText(person),
            ...ownPosts.map(postText)
        ].join(" ");

        const semanticScore = await similarity(
            queryEmbedding,
            content
        );

        const directScore = keywordScore(query, content);

        const finalScore =
            semanticScore * 0.7 + directScore * 0.3;

        console.log(
            `[ALUMNI] ${person.name}: semantic=${semanticScore.toFixed(3)}, keyword=${directScore.toFixed(3)}, final=${finalScore.toFixed(3)}`
        );

        // Direct evidence OR semantic relevance
        if (
            directScore > 0 ||
            semanticScore >= 0.40
        ) {
            alumniResults.push({
                ...person,
                similarity: Number(finalScore.toFixed(3))
            });
        }
    }

    const postResults = [];

    for (const post of posts) {
        const content = postText(post);

        const semanticScore = await similarity(
            queryEmbedding,
            content
        );

        const directScore = keywordScore(query, content);

        const finalScore =
            semanticScore * 0.7 + directScore * 0.3;

        if (
            directScore > 0 ||
            semanticScore >= 0.40
        ) {
            postResults.push({
                ...post,
                similarity: Number(finalScore.toFixed(3))
            });
        }
    }

    alumniResults.sort(
        (a, b) => b.similarity - a.similarity
    );

    postResults.sort(
        (a, b) => b.similarity - a.similarity
    );

    return {
        intent: {
            originalQuery: query,
            company
        },
        alumni: alumniResults,
        posts: postResults
    };
}

module.exports = {
    searchData
};
