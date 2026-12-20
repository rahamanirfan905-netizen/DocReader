const multer = require("multer");

// Keep the PDF in memory, then forward it to the RAG service
const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 10 * 1024 * 1024, files: 1 },
    fileFilter: (req, file, cb) => {
        if (file.mimetype === "application/pdf") {
            cb(null, true);
        } else {
            const error = new Error("Only PDF files are allowed");
            error.status = 400;
            cb(error);
        }
    }
});

// Wraps multer so that upload errors come back as clean JSON responses
const pdfUpload = (req, res, next) => {
    upload.single("file")(req, res, (error) => {
        if (!error) return next();

        if (error instanceof multer.MulterError) {
            const message = error.code === "LIMIT_FILE_SIZE"
                ? "PDF must be smaller than 10 MB."
                : "Could not read the uploaded file.";
            return res.status(400).json({ message });
        }
        return res.status(error.status || 500).json({ message: error.message || "Upload failed." });
    });
};

module.exports = pdfUpload;
