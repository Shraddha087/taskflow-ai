const ai = require('../services/aiService');
const asyncHandler = require('../utils/asyncHandler');

exports.describe = asyncHandler(async (req, res) => res.json(await ai.describeTask(req.body)));
exports.breakdown = asyncHandler(async (req, res) => res.json(await ai.breakDownTask(req.body)));
