const express = require('express');
const { protect } = require('../middleware/authMiddleware');
const { exec } = require('child_process');
const router = express.Router();

// Run ingestion job manually
router.post('/opentripmap', protect, (req, res) => {
  exec('node server/ingestion/openTripMapWorker.js', (err, stdout, stderr) => {
    if (err) return res.status(500).json({ msg: 'Failed to run sync job' });
    res.json({ msg: 'Sync started', output: stdout });
  });
});

module.exports = router;
