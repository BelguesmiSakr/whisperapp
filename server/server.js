require("dotenv").config();
const express = require("express");
const cors = require("cors");
const multer = require("multer");
const fs = require("fs");
const OpenAI = require("openai");

const app = express();
app.use(cors());

const upload = multer({ dest: "uploads/" });

const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

app.post("/api/project-info", upload.single("audio"), async (req, res) => {
  try {
    const tempPath = req.file.path;
    const finalPath = tempPath + ".webm";
    fs.renameSync(tempPath, finalPath);

    // Step 1: Transcribe audio
    const transcription = await client.audio.transcriptions.create({
      file: fs.createReadStream(finalPath),
      model: "whisper-1",
    });

    fs.unlinkSync(finalPath);

    const rawText = transcription.text;

    // Step 2: Extract structured project info
    const prompt = `
        You are a project assistant. 
        Extract the following info from this text and return JSON:
        - idée générale
        - durée
        - deadline
        - équipe
        - budget
        - marché cible
        - stack technique
        - méthode de suivi
        - contraintes
        - défis
        
        Text: """${rawText}"""
        Return JSON only.
    `;

    const gptResponse = await client.chat.completions.create({
      model: "gpt-4",
      messages: [{ role: "user", content: prompt }],
      temperature: 0,
    });

    const projectInfo = gptResponse.choices[0].message.content;

    console.log(projectInfo);
    res.json({ projectInfo });
  } catch (err) {
    console.error("Error:", err);
    res
      .status(500)
      .json({ error: "Failed to extract project info", details: err });
  }
});

app.listen(4000, () => console.log("Server running on http://localhost:4000"));
