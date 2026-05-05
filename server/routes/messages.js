import express from 'express';
import { authenticateToken } from '../middleware/auth.js';
import { Message } from '../models/Message.js';
import { User } from '../models/User.js';

const router = express.Router();

// Get all messages for current user
router.get('/', authenticateToken, async (req, res) => {
  try {
    const messages = await Message.find({
      $or: [
        { senderId: req.user._id },
        { receiverId: req.user._id }
      ]
    })
    .populate('senderId', 'name email role avatar')
    .populate('receiverId', 'name email role avatar')
    .populate('studentId', 'name email studentCode')
    .populate('replies.senderId', 'name email role avatar')
    .sort({ createdAt: -1 });

    res.json(messages);
  } catch (error) {
    console.error('Get messages error:', error);
    res.status(500).json({ error: 'Failed to fetch messages' });
  }
});

// Send a new message
router.post('/', authenticateToken, async (req, res) => {
  try {
    const { receiverId, subject, content, studentId } = req.body;

    if (!receiverId || !subject || !content) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const receiver = await User.findById(receiverId);
    if (!receiver) {
      return res.status(404).json({ error: 'Receiver not found' });
    }

    const message = new Message({
      senderId: req.user._id,
      receiverId,
      subject,
      content,
      studentId: studentId || null
    });

    await message.save();
    
    const populatedMessage = await Message.findById(message._id)
      .populate('senderId', 'name email role avatar')
      .populate('receiverId', 'name email role avatar')
      .populate('studentId', 'name email studentCode');

    res.json({ message: 'Message sent successfully', data: populatedMessage });
  } catch (error) {
    console.error('Send message error:', error);
    res.status(500).json({ error: 'Failed to send message' });
  }
});

// Reply to a message
router.post('/:id/reply', authenticateToken, async (req, res) => {
  try {
    const { content } = req.body;
    const messageId = req.params.id;

    if (!content) {
      return res.status(400).json({ error: 'Reply content is required' });
    }

    const message = await Message.findById(messageId);
    if (!message) {
      return res.status(404).json({ error: 'Message not found' });
    }

    // Check if user is part of the conversation
    if (message.senderId.toString() !== req.user._id.toString() && 
        message.receiverId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    message.replies.push({
      senderId: req.user._id,
      content,
      createdAt: new Date()
    });

    await message.save();

    const populatedMessage = await Message.findById(message._id)
      .populate('senderId', 'name email role avatar')
      .populate('receiverId', 'name email role avatar')
      .populate('studentId', 'name email studentCode')
      .populate('replies.senderId', 'name email role avatar');

    res.json({ message: 'Reply sent successfully', data: populatedMessage });
  } catch (error) {
    console.error('Reply message error:', error);
    res.status(500).json({ error: 'Failed to send reply' });
  }
});

// Mark message as read
router.put('/:id/read', authenticateToken, async (req, res) => {
  try {
    const message = await Message.findById(req.params.id);
    if (!message) {
      return res.status(404).json({ error: 'Message not found' });
    }

    if (message.receiverId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    message.read = true;
    await message.save();

    res.json({ message: 'Message marked as read' });
  } catch (error) {
    console.error('Mark read error:', error);
    res.status(500).json({ error: 'Failed to mark message as read' });
  }
});

export default router;
