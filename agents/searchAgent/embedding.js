let extractorPromise = null;

async function getExtractor() {
    if (!extractorPromise) {
        console.log("Loading semantic AI model...");

        extractorPromise = import("@huggingface/transformers").then(
            ({ pipeline }) =>
                pipeline(
                    "feature-extraction",
                    "Xenova/all-MiniLM-L6-v2"
                )
        );
    }

    return extractorPromise;
}

async function generateEmbedding(text) {
    const model = await getExtractor();

    const output = await model(String(text || ""), {
        pooling: "mean",
        normalize: true
    });

    return Array.from(output.data);
}

function cosineSimilarity(a, b) {
    let dot = 0;

    for (let i = 0; i < a.length; i++) {
        dot += a[i] * b[i];
    }

    return dot;
}

module.exports = {
    generateEmbedding,
    cosineSimilarity
};