const { z } = require('zod');

const dateString = z
  .union([z.string().regex(/^\d{4}-\d{2}-\d{2}/, 'Use YYYY-MM-DD'), z.literal(''), z.null()])
  .transform((v) => (v ? v : null));

const subtask = z.object({
  title: z.string().trim().min(1).max(200),
  done: z.boolean().optional().default(false),
});

const taskBase = z.object({
  title: z.string().trim().min(1, 'Title is required').max(120),
  description: z.string().trim().max(2000).optional(),
  status: z.enum(['todo', 'in-progress', 'done']).optional(),
  priority: z.enum(['low', 'medium', 'high']).optional(),
  category: z.string().trim().min(1).max(40).optional(),
  deadline: dateString.optional(),
  subtasks: z.array(subtask).max(20).optional(),
});

exports.registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(60),
  email: z.string().trim().toLowerCase().email('Enter a valid email'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(72)
    .regex(/[A-Za-z]/, 'Password needs a letter')
    .regex(/\d/, 'Password needs a number'),
});

exports.loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email'),
  password: z.string().min(1, 'Password is required'),
});

exports.createTaskSchema = taskBase;
exports.updateTaskSchema = taskBase.partial().refine((v) => Object.keys(v).length > 0, 'Nothing to update');

exports.listQuerySchema = z.object({
  search: z.string().trim().max(100).optional(),
  status: z.enum(['todo', 'in-progress', 'done']).optional(),
  priority: z.enum(['low', 'medium', 'high']).optional(),
  category: z.string().trim().max(40).optional(),
  overdue: z.enum(['true', 'false']).optional(),
  sortBy: z.enum(['createdAt', 'deadline', 'priority', 'title']).default('createdAt'),
  order: z.enum(['asc', 'desc']).default('desc'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

exports.describeSchema = z.object({
  title: z.string().trim().min(3, 'Add a title with at least 3 characters first').max(120),
  category: z.string().trim().max(40).optional(),
});

exports.breakdownSchema = z.object({
  title: z.string().trim().min(3, 'Add a title with at least 3 characters first').max(120),
  description: z.string().trim().max(2000).optional(),
});
