const express = require('express');
const cors = require('cors');
const crypto = require('crypto');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.static('public'));

const generateRandomData = (size) => {
    return crypto.randomBytes(size);
};

app.get('/api/ping', (req, res) => {
    res.json({ timestamp: Date.now() });
});

app.get('/api/download', (req, res) => {
    const size = parseInt(req.query.size) || 10 * 1024 * 1024;
    const chunkSize = 64 * 1024;

    res.setHeader('Content-Type', 'application/octet-stream');
    res.setHeader('Content-Length', size);
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');

    let sent = 0;

    const sendChunk = () => {
        if (sent >= size) {
            res.end();
            return;
        }

        const remainingSize = size - sent;
        const currentChunkSize = Math.min(chunkSize, remainingSize);
        const chunk = generateRandomData(currentChunkSize);

        const canContinue = res.write(chunk);
        sent += currentChunkSize;

        if (canContinue) {
            setImmediate(sendChunk);
        } else {
            res.once('drain', sendChunk);
        }
    };

    sendChunk();
});

app.post('/api/upload', (req, res) => {
    let receivedBytes = 0;
    const chunks = [];
    const startTime = Date.now();

    req.on('data', (chunk) => {
        receivedBytes += chunk.length;
        chunks.push(chunk);
    });

    req.on('end', () => {
        res.setHeader('Content-Type', 'application/json');
        res.json({
            received: receivedBytes,
            timestamp: Date.now()
        });
    });

    req.on('error', (error) => {
        if (!res.headersSent) {
            res.status(500).json({ error: 'Upload failed' });
        }
    });
});

app.get('/api/config', (req, res) => {
    res.json({
        downloadSize: 10 * 1024 * 1024,
        uploadSize: 5 * 1024 * 1024,
        threads: 10,
        pingCount: 10
    });
});

app.listen(PORT, () => {
    console.log(`🚀 Speed Test Server running on http://localhost:${PORT}`);
    console.log(`📊 Multi-threaded endpoints ready for testing`);
});
