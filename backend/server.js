const express = require("express");
const multer = require("multer");
const crypto = require("crypto");
const path = require("path");
const fs = require("fs");
const cors = require("cors");
const QRCode = require("qrcode");
require("dotenv").config();

const app = express();
const PORT = process.env.PORT || 3001;
const FRONTEND_BASE_URL =
  process.env.FRONTEND_BASE_URL || "http://localhost:5173";
const IPFS_API_URL =
  process.env.IPFS_API_URL || "http://127.0.0.1:5001";
const IPFS_GATEWAY_URL =
  process.env.IPFS_GATEWAY_URL || "http://127.0.0.1:8080/ipfs";
const uploadsDir = path.join(__dirname, "..", "uploads");
const metadataPath = path.join(uploadsDir, "metadata.json");

if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

if (!fs.existsSync(metadataPath)) {
  fs.writeFileSync(metadataPath, JSON.stringify([], null, 2));
}

const storage = multer.diskStorage({
  destination: (_, __, cb) => cb(null, uploadsDir),
  filename: (_, file, cb) => {
    const cleanName = file.originalname.replace(/\s+/g, "-");
    cb(null, `${Date.now()}-${cleanName}`);
  },
});

const upload = multer({ storage });

app.use(cors());
app.use(express.json());
app.use("/files", express.static(uploadsDir));

function sha256File(filePath) {
  const fileBuffer = fs.readFileSync(filePath);
  return crypto.createHash("sha256").update(fileBuffer).digest("hex");
}

function loadMetadata() {
  return JSON.parse(fs.readFileSync(metadataPath, "utf-8"));
}

function saveMetadata(records) {
  fs.writeFileSync(metadataPath, JSON.stringify(records, null, 2));
}

let createIpfsClient = null;

async function initIpfsModule() {
  try {
    const kuboModule = await import("kubo-rpc-client");
    createIpfsClient = kuboModule.create;
    console.log("IPFS module loaded successfully");
  } catch (error) {
    console.warn("Could not load IPFS module:", error.message);
    createIpfsClient = null;
  }
}

async function uploadFileToIpfs(filePath, originalName) {
  if (!createIpfsClient) {
    throw new Error("IPFS client is not available");
  }

  const client = createIpfsClient({ url: IPFS_API_URL });
  const fileBuffer = fs.readFileSync(filePath);

  const result = await client.add(
    { path: originalName, content: fileBuffer },
    { pin: true }
  );

  return {
    cid: result.cid.toString(),
    gatewayUrl: `${IPFS_GATEWAY_URL}/${result.cid.toString()}`,
  };
}

app.get("/health", async (_, res) => {
  let ipfs = { available: false, api: IPFS_API_URL };

  try {
    if (!createIpfsClient) {
      throw new Error("IPFS module not loaded");
    }

    const client = createIpfsClient({ url: IPFS_API_URL });
    const version = await client.version();

    ipfs = {
      available: true,
      api: IPFS_API_URL,
      version: version.version,
    };
  } catch (error) {
    ipfs = {
      available: false,
      api: IPFS_API_URL,
      error: error.message,
    };
  }

  res.json({
    ok: true,
    message: "Certificate backend is running",
    ipfs,
  });
});

app.post("/upload", upload.single("certificate"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "No file uploaded" });
    }

    const filePath = req.file.path;
    const fileHash = sha256File(filePath);
    const localFileUrl = `http://localhost:${PORT}/files/${req.file.filename}`;

    let fileCid = "";
    let fileUrl = localFileUrl;
    let storageMode = "local";
    let ipfsError = null;

    try {
      const ipfsUpload = await uploadFileToIpfs(
        filePath,
        req.file.originalname
      );
      fileCid = ipfsUpload.cid;
      fileUrl = ipfsUpload.gatewayUrl;
      storageMode = "ipfs";
    } catch (error) {
      ipfsError = error.message;
      console.warn("IPFS upload failed, using local storage:", error.message);
    }

    const verifyUrl = `${FRONTEND_BASE_URL}/?hash=${fileHash}`;
    const qrCodeDataUrl = await QRCode.toDataURL(verifyUrl);

    const records = loadMetadata();
    const record = {
      originalName: req.file.originalname,
      storedName: req.file.filename,
      fileHash,
      fileCid,
      fileUrl,
      localFileUrl,
      verifyUrl,
      qrCodeDataUrl,
      storageMode,
      ipfsError,
      uploadedAt: new Date().toISOString(),
    };

    records.push(record);
    saveMetadata(records);

    res.json(record);
  } catch (error) {
    console.error(error);
    res.status(500).json({
      error: "Upload failed",
      details: error.message,
    });
  }
});

app.get("/metadata/:hash", async (req, res) => {
  try {
    const { hash } = req.params;
    const records = loadMetadata();
    const record = records.find((item) => item.fileHash === hash);

    if (!record) {
      return res.status(404).json({ error: "File metadata not found" });
    }

    res.json(record);
  } catch (error) {
    console.error(error);
    res.status(500).json({
      error: "Could not fetch metadata",
      details: error.message,
    });
  }
});

(async () => {
  await initIpfsModule();

  app.listen(PORT, () => {
    console.log(`Backend server running at http://localhost:${PORT}`);
  });
})();