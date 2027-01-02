const multer = require("multer");
const parseResume = require("./agents/resumeParser");

const upload = multer({
    storage: multer.memoryStorage(),           // resume is not saved to disk
    limits: { fileSize: 2 * 1024 * 1024 },     // 2 MB
    fileFilter: (req, file, cb) => cb(null, file.mimetype === "application/pdf")
}).single("resume");

module.exports = (app, auth) => {
    app.post("/api/parse-resume", auth, (req, res) => {
        upload(req, res, async err => {
            if (err || !req.file)
                return res.status(400).json({ message: "Upload a PDF under 2 MB." });
            try {
                res.json(await parseResume(req.file.buffer));
            } catch (error) {
                console.error(error.message);
                res.status(422).json({ message: "Could not read this resume." });
            }
        });
    });
};