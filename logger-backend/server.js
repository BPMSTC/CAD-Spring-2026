const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
app.use(cors());
app.use(express.json());

// Ensure logs directory exists
const logsDir = path.join(__dirname, 'logs');
if (!fs.existsSync(logsDir)) {
    fs.mkdirSync(logsDir);
}

// Endpoint to receive errors from the frontend
app.post('/api/logs', (req, res) => {
    try {
        const logEntry = {
            timestamp: new Date().toISOString(),
            ...req.body
        };
        
        const logString = JSON.stringify(logEntry) + '\n';
        
        // Write to a flat file logs/error.log
        fs.appendFile(path.join(logsDir, 'error.log'), logString, (err) => {
            if (err) {
                console.error('Failed to write to log file', err);
                return res.status(500).json({ error: 'Failed to write to log file' });
            }
            console.log('Log saved:', logEntry);
            res.status(200).json({ message: 'Log saved successfully' });
        });
    } catch (e) {
        console.error('Unexpected error processing log:', e);
        res.status(500).json({ error: 'Internal server error while processing log' });
    }
});

const logFilePath = path.join(logsDir, 'error.log');

// Endpoint to retrieve all log entries
app.get('/api/logs', (req, res) => {
    fs.readFile(logFilePath, 'utf8', (err, data) => {
        if (err) {
            if (err.code === 'ENOENT') {
                return res.status(200).json([]);
            }
            console.error('Failed to read log file', err);
            return res.status(500).json({ error: 'Failed to read log file' });
        }

        const entries = data
            .trim()
            .split('\n')
            .filter(line => line.length > 0)
            .map(line => {
                try { return JSON.parse(line); }
                catch { return null; }
            })
            .filter(entry => entry !== null);

        res.status(200).json(entries);
    });
});

// Endpoint to clear all log entries
app.delete('/api/logs', (req, res) => {
    fs.writeFile(logFilePath, '', (err) => {
        if (err) {
            console.error('Failed to clear log file', err);
            return res.status(500).json({ error: 'Failed to clear log file' });
        }
        console.log('Log file cleared');
        res.status(200).json({ message: 'Logs cleared successfully' });
    });
});

const PORT = 3000;
app.listen(PORT, () => {
    console.log(`Logger backend running at http://localhost:${PORT}`);
    console.log(`Errors will be saved in: ${path.join(logsDir, 'error.log')}`);
});
