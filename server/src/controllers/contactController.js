import ContactMessage from '../models/ContactMessage.js';
import { asyncHandler } from '../utils/ApiError.js';
import { ApiError } from '../utils/ApiError.js';
import { queueEmail } from '../services/emailService.js';
import { buildMeta, parsePagination, sendSuccess } from '../utils/response.js';

export const createContactMessage = asyncHandler(async (req, res) => {
  const { name, email, phone, subject, message } = req.body;
  const doc = await ContactMessage.create({
    name,
    email,
    phone,
    subject,
    message,
    user: req.user?._id,
  });
  await queueEmail({ dedupeKey: `contact:${doc._id}`, to: doc.email, template: 'contactReceived' });
  sendSuccess(
    res,
    { id: doc._id },
    "Thank you for reaching out. We'll get back to you via WhatsApp or email shortly.",
    201
  );
});

export const listContactMessagesAdmin = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query);
  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  if (req.query.q) {
    const regex = new RegExp(req.query.q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ name: regex }, { email: regex }, { subject: regex }, { message: regex }];
  }
  const [items, total] = await Promise.all([
    ContactMessage.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    ContactMessage.countDocuments(filter),
  ]);
  sendSuccess(res, items, 'Messages loaded.', 200, buildMeta({ page, limit, total }));
});

export const updateContactMessageAdmin = asyncHandler(async (req, res) => {
  const doc = await ContactMessage.findById(req.params.id);
  if (!doc) throw new ApiError(404, 'Message not found.');
  if (req.body.status) doc.status = req.body.status;
  await doc.save();
  sendSuccess(res, doc, 'Message updated.');
});

export const deleteContactMessageAdmin = asyncHandler(async (req, res) => {
  const doc = await ContactMessage.findById(req.params.id);
  if (!doc) throw new ApiError(404, 'Message not found.');
  await doc.deleteOne();
  sendSuccess(res, null, 'Message deleted.');
});
