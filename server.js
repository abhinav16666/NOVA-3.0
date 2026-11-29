import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import multer from "multer";
import OpenAI, { toFile } from "openai";

const app = express();
const PORT = Number(process.env.PORT || 3000);
const allowedOrigins = (process.env.ALLOWED_ORIGINS || "")
  .split(",").map((value) => value.trim()).filter(Boolean);
const accessCode = process.env.NOVA_ACCESS_CODE;
const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

if (!process.env.OPENAI_API_KEY) {
  throw new Error("OPENAI_API_KEY is missing. Add it to the hosting provider's environment variables.");
}
if (!accessCode || accessCode.length < 12) {
  throw new Error("Set NOVA_ACCESS_CODE to a private code of at least 12 characters before starting the server.");
}

app.disable("x-powered-by");
app.use(helmet());
app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
    return callback(new Error("This website origin is not allowed."));
  },
  methods: ["GET", "POST"],
  allowedHeaders: ["Content-Type", "X-NOVA-ACCESS-CODE"]
}));

const editLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 4,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { error: "Too many edit requests. Please wait 15 minutes and try again." }
});

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024, files: 1 },
  fileFilter(_req, file, callback) {
    const accepted = ["image/jpeg", "image/png", "image/webp"];
    if (!accepted.includes(file.mimetype)) {
      return callback(new Error("Upload a JPG, PNG, or WEBP image."));
    }
    callback(null, true);
  }
});

function hasValidImageSignature(file) {
  const b = file.buffer;
  if (file.mimetype === "image/jpeg") return b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
  if (file.mimetype === "image/png") return b.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10]));
  if (file.mimetype === "image/webp") return b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WEBP";
  return false;
}

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, service: "NOVA image editor" });
});

function requireAccessCode(req, res, next) {
  if (req.get("X-NOVA-ACCESS-CODE") !== accessCode) {
    return res.status(401).json({ error: "Access code is missing or incorrect." });
  }
  next();
}

app.post("/api/edit", editLimiter, requireAccessCode, upload.single("image"), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: "Choose a photo before editing." });
    if (!hasValidImageSignature(req.file)) {
      return res.status(400).json({ error: "The uploaded file does not match its image type." });
    }

    const prompt = String(req.body.prompt || "").trim();
    const roomType = String(req.body.roomType || "interior").trim().toLowerCase();
    const style = String(req.body.style || "modern").trim();
    if (!prompt || prompt.length > 700) {
      return res.status(400).json({ error: "Describe the changes in 1–700 characters." });
    }
    if (!["interior", "exterior"].includes(roomType)) {
      return res.status(400).json({ error: "Choose interior or exterior." });
    }

    const instruction = [
      "Edit the supplied real property photo as a photorealistic architectural design visualization.",
      `Property view: ${roomType}.`,
      `Requested design style: ${style}.`,
      `User's requested changes: ${prompt}`,
      "Preserve the original camera angle, perspective, room or building layout, and recognizable structural features unless the user explicitly requests a change.",
      "Keep the result realistic, coherent, and suitable as a design concept. Do not add captions, labels, watermarks, or interface elements."
    ].join("\n");

    const result = await client.images.edit({
      model: process.env.OPENAI_IMAGE_MODEL || "gpt-image-2",
      image: await toFile(req.file.buffer, req.file.originalname, { type: req.file.mimetype }),
      prompt: instruction,
      quality: "medium"
    });

    const encoded = result.data?.[0]?.b64_json;
    if (!encoded) throw new Error("The image service returned no image.");

    res.set("Cache-Control", "no-store");
    return res.json({ image: `data:image/png;base64,${encoded}` });
  } catch (error) {
    console.error("NOVA edit failed:", error?.status || error?.message || "Unknown error");
    if (error?.status === 429) return res.status(429).json({ error: "The image service is busy or its usage limit has been reached. Try later." });
    if (error?.status === 401 || error?.status === 403) return res.status(502).json({ error: "The server's AI credentials or model access need to be checked by the site owner." });
    return res.status(500).json({ error: "The edit could not be completed. Check the server logs and try again." });
  }
});

app.use((error, _req, res, _next) => {
  if (error instanceof multer.MulterError) {
    const message = error.code === "LIMIT_FILE_SIZE" ? "Image must be 10 MB or smaller." : "The upload could not be processed.";
    return res.status(400).json({ error: message });
  }
  if (error) return res.status(400).json({ error: error.message || "Request could not be processed." });
  return res.status(500).json({ error: "Unexpected server error." });
});

app.listen(PORT, () => console.log(`NOVA API listening on port ${PORT}`));
