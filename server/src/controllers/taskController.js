const mongoose = require('mongoose');
const Task = require('../models/Task');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

const SORT_FIELDS = { createdAt: 'createdAt', deadline: 'deadline', priority: 'priorityRank', title: 'title' };
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Every query is scoped by `user: req.user._id`, so users can never read or change each other's tasks.
const findOwned = async (req) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw new AppError(400, 'Invalid task id');
  const task = await Task.findOne({ _id: req.params.id, user: req.user._id });
  if (!task) throw new AppError(404, 'Task not found');
  return task;
};

exports.list = asyncHandler(async (req, res) => {
  const q = req.query;
  const filter = { user: req.user._id };
  if (q.status) filter.status = q.status;
  if (q.priority) filter.priority = q.priority;
  if (q.category) filter.category = q.category;
  if (q.overdue === 'true') Object.assign(filter, { deadline: { $lt: new Date() }, status: { $ne: 'done' } });
  if (q.search) {
    const rx = new RegExp(escapeRegex(q.search), 'i');
    filter.$or = [{ title: rx }, { description: rx }];
  }

  const dir = q.order === 'asc' ? 1 : -1;
  const [tasks, total] = await Promise.all([
    Task.find(filter)
      .sort({ [SORT_FIELDS[q.sortBy]]: dir, _id: -1 })
      .skip((q.page - 1) * q.limit)
      .limit(q.limit),
    Task.countDocuments(filter),
  ]);
  res.json({ tasks, total, page: q.page, pages: Math.max(1, Math.ceil(total / q.limit)) });
});

exports.stats = asyncHandler(async (req, res) => {
  const [agg] = await Task.aggregate([
    { $match: { user: req.user._id } },
    {
      $facet: {
        status: [{ $group: { _id: '$status', count: { $sum: 1 } } }],
        priority: [{ $group: { _id: '$priority', count: { $sum: 1 } } }],
        categories: [{ $group: { _id: '$category', count: { $sum: 1 } } }, { $sort: { count: -1, _id: 1 } }],
        overdue: [{ $match: { deadline: { $lt: new Date() }, status: { $ne: 'done' } } }, { $count: 'count' }],
      },
    },
  ]);

  const pick = (rows, keys) => Object.fromEntries(keys.map((k) => [k, rows.find((r) => r._id === k)?.count || 0]));
  const byStatus = pick(agg.status, ['todo', 'in-progress', 'done']);
  const byPriority = pick(agg.priority, ['low', 'medium', 'high']);
  const total = Object.values(byStatus).reduce((a, b) => a + b, 0);

  res.json({
    total,
    byStatus,
    byPriority,
    overdue: agg.overdue[0]?.count || 0,
    completionRate: total ? Math.round((byStatus.done / total) * 100) : 0,
    categories: agg.categories.map((c) => ({ name: c._id, count: c.count })),
  });
});

exports.get = asyncHandler(async (req, res) => res.json({ task: await findOwned(req) }));

exports.create = asyncHandler(async (req, res) => {
  const task = await Task.create({ ...req.body, user: req.user._id });
  res.status(201).json({ task });
});

exports.update = asyncHandler(async (req, res) => {
  const task = await findOwned(req);
  task.set(req.body); // `user` is never taken from the body
  await task.save(); // save() runs the hook that keeps completedAt / priorityRank in sync
  res.json({ task });
});

exports.remove = asyncHandler(async (req, res) => {
  const task = await findOwned(req);
  await task.deleteOne();
  res.status(204).end();
});
