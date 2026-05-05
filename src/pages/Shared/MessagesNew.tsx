import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import Card from '../../components/UI/Card';
import Button from '../../components/UI/Button';
import * as API from '../../api/APICalls';
import { toast } from 'react-hot-toast';
import { useAuth } from '../../contexts/AuthContext';
import { 
  MessageCircle, 
  Send, 
  ArrowLeft,
  User,
  Clock
} from 'lucide-react';

export default function MessagesNew() {
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [messages, setMessages] = useState<any[]>([]);
  const [selectedMessage, setSelectedMessage] = useState<any>(null);
  const [replyContent, setReplyContent] = useState('');
  const [loading, setLoading] = useState(true);
  const [showNewMessage, setShowNewMessage] = useState(false);
  const [newMessageForm, setNewMessageForm] = useState({
    receiverId: '',
    subject: '',
    content: '',
    studentId: ''
  });
  const [teachers, setTeachers] = useState<any[]>([]);
  const [children, setChildren] = useState<any[]>([]);
  const [students, setStudents] = useState<any[]>([]);
  const [studentCourses, setStudentCourses] = useState<any[]>([]);

  useEffect(() => {
    loadMessages();
    if (user?.role === 'parent') {
      loadChildren();
    }
    if (user?.role === 'teacher') {
      loadStudents();
    }
    if (user?.role === 'student') {
      loadStudentCourses();
    }
    
    // Check if we need to open new message dialog
    const state = location.state as any;
    if (state?.newMessage) {
      setShowNewMessage(true);
      const studentId = state.studentId || '';
      setNewMessageForm(prev => ({
        ...prev,
        receiverId: state.receiverId || '',
        studentId: studentId
      }));
      
      // Load teachers if studentId is provided
      if (studentId) {
        loadTeachersForChild(studentId);
      }
    }
  }, [location]);

  const loadMessages = async () => {
    try {
      setLoading(true);
      const data = await API.getMessages();
      setMessages(data);
    } catch (error) {
      console.error('Failed to load messages:', error);
      toast.error('Failed to load messages');
    } finally {
      setLoading(false);
    }
  };

  const loadChildren = async () => {
    try {
      const childrenData = await API.getChildren();
      setChildren(childrenData);
    } catch (error) {
      console.error('Failed to load children:', error);
    }
  };

  const loadStudents = async () => {
    try {
      const studentsData = await API.getStudents();
      console.log('Loaded students for teacher:', studentsData);
      setStudents(studentsData);
    } catch (error) {
      console.error('Failed to load students:', error);
    }
  };

  const loadStudentCourses = async () => {
    try {
      const coursesData = await API.getCourses();
      console.log('Loaded courses for student:', coursesData);
      setStudentCourses(coursesData);
      
      // Extract unique teachers from courses
      const teachersMap = new Map();
      coursesData.forEach((course: any) => {
        if (course.teacherId) {
          const teacherId = course.teacherId._id || course.teacherId;
          const teacherName = course.teacherId.name || 'Teacher';
          if (!teachersMap.has(teacherId)) {
            teachersMap.set(teacherId, {
              _id: teacherId,
              name: teacherName,
              courses: []
            });
          }
          teachersMap.get(teacherId).courses.push({
            _id: course._id,
            title: course.title
          });
        }
      });
      setTeachers(Array.from(teachersMap.values()));
    } catch (error) {
      console.error('Failed to load student courses:', error);
    }
  };

  const loadTeachersForChild = async (childId: string) => {
    try {
      console.log('Loading teachers for child:', childId);
      const teachersData = await API.getChildTeachers(childId);
      console.log('Teachers loaded:', teachersData);
      setTeachers(teachersData);
      
      if (teachersData.length === 0) {
        toast.info('No teachers found for this child. Make sure the child is enrolled in courses.');
      }
    } catch (error: any) {
      console.error('Failed to load teachers:', error);
      toast.error(error?.response?.data?.error || 'Failed to load teachers');
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!newMessageForm.receiverId || !newMessageForm.subject || !newMessageForm.content) {
      toast.error('Please fill in all fields');
      return;
    }

    try {
      await API.sendMessage(newMessageForm);
      toast.success('Message sent successfully');
      setShowNewMessage(false);
      setNewMessageForm({ receiverId: '', subject: '', content: '', studentId: '' });
      loadMessages();
    } catch (error: any) {
      toast.error(error?.response?.data?.error || 'Failed to send message');
    }
  };

  const handleReply = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!replyContent.trim() || !selectedMessage) {
      return;
    }

    try {
      await API.replyToMessage(selectedMessage._id, replyContent);
      toast.success('Reply sent successfully');
      setReplyContent('');
      loadMessages();
      
      // Refresh selected message
      const updatedMessages = await API.getMessages();
      const updated = updatedMessages.find((m: any) => m._id === selectedMessage._id);
      if (updated) {
        setSelectedMessage(updated);
      }
    } catch (error: any) {
      toast.error(error?.response?.data?.error || 'Failed to send reply');
    }
  };

  const handleSelectMessage = async (message: any) => {
    setSelectedMessage(message);
    
    // Mark as read if user is receiver
    if (message.receiverId._id === user?._id && !message.read) {
      try {
        await API.markMessageAsRead(message._id);
        loadMessages();
      } catch (error) {
        console.error('Failed to mark as read:', error);
      }
    }
  };

  const formatDate = (date: string) => {
    const d = new Date(date);
    const now = new Date();
    const diff = now.getTime() - d.getTime();
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    
    if (days === 0) {
      return d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    } else if (days === 1) {
      return 'Yesterday';
    } else if (days < 7) {
      return `${days} days ago`;
    } else {
      return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    }
  };

  if (loading) {
    return (
      <div className="p-6">
        <div className="text-center">Loading messages...</div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Messages</h1>
          <p className="text-gray-600 dark:text-gray-400">
            {user?.role === 'parent' ? 'Communicate with teachers' : 'Your conversations'}
          </p>
        </div>
        <Button onClick={() => setShowNewMessage(true)}>
          <MessageCircle className="w-4 h-4 mr-2" />
          New Message
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Message List */}
        <Card className="lg:col-span-1 p-4">
          <h3 className="font-semibold text-gray-900 dark:text-white mb-4">
            Conversations
          </h3>
          <div className="space-y-2">
            {messages.length > 0 ? (
              messages.map((message) => {
                const isReceiver = message.receiverId._id === user?._id;
                const otherPerson = isReceiver ? message.senderId : message.receiverId;
                
                return (
                  <button
                    key={message._id}
                    onClick={() => handleSelectMessage(message)}
                    className={`w-full text-left p-3 rounded-lg transition-colors ${
                      selectedMessage?._id === message._id
                        ? 'bg-blue-100 dark:bg-blue-900'
                        : 'hover:bg-gray-100 dark:hover:bg-gray-700'
                    } ${!message.read && isReceiver ? 'font-semibold' : ''}`}
                  >
                    <div className="flex items-start space-x-3">
                      <div className="w-10 h-10 bg-gradient-to-br from-blue-400 to-purple-500 rounded-full flex items-center justify-center text-white font-bold flex-shrink-0">
                        {otherPerson.name.charAt(0)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                            {otherPerson.name}
                          </p>
                          <span className="text-xs text-gray-500 dark:text-gray-400">
                            {formatDate(message.createdAt)}
                          </span>
                        </div>
                        <p className="text-sm text-gray-600 dark:text-gray-400 truncate">
                          {message.subject}
                        </p>
                        {!message.read && isReceiver && (
                          <span className="inline-block mt-1 px-2 py-0.5 text-xs bg-blue-500 text-white rounded-full">
                            New
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })
            ) : (
              <p className="text-center text-gray-600 dark:text-gray-400 py-8">
                No messages yet
              </p>
            )}
          </div>
        </Card>

        {/* Message Detail */}
        <Card className="lg:col-span-2 p-6">
          {selectedMessage ? (
            <div className="space-y-6">
              <div className="flex items-center justify-between pb-4 border-b border-gray-200 dark:border-gray-700">
                <div className="flex items-center space-x-3">
                  <button
                    onClick={() => setSelectedMessage(null)}
                    className="lg:hidden p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg"
                  >
                    <ArrowLeft className="w-5 h-5" />
                  </button>
                  <div className="w-12 h-12 bg-gradient-to-br from-blue-400 to-purple-500 rounded-full flex items-center justify-center text-white font-bold">
                    {(selectedMessage.receiverId._id === user?._id 
                      ? selectedMessage.senderId.name 
                      : selectedMessage.receiverId.name).charAt(0)}
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900 dark:text-white">
                      {selectedMessage.receiverId._id === user?._id 
                        ? selectedMessage.senderId.name 
                        : selectedMessage.receiverId.name}
                    </h3>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      {selectedMessage.receiverId._id === user?._id 
                        ? selectedMessage.senderId.role 
                        : selectedMessage.receiverId.role}
                    </p>
                  </div>
                </div>
              </div>

              <div>
                <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2">
                  {selectedMessage.subject}
                </h2>
                {selectedMessage.studentId && (
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                    Regarding: {selectedMessage.studentId.name}
                  </p>
                )}
              </div>

              <div className="space-y-4 max-h-96 overflow-y-auto">
                {/* Original Message */}
                <div className="flex space-x-3">
                  <div className="w-8 h-8 bg-gradient-to-br from-blue-400 to-purple-500 rounded-full flex items-center justify-center text-white text-sm font-bold flex-shrink-0">
                    {selectedMessage.senderId.name.charAt(0)}
                  </div>
                  <div className="flex-1">
                    <div className="bg-gray-100 dark:bg-gray-700 rounded-lg p-4">
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-medium text-gray-900 dark:text-white">
                          {selectedMessage.senderId.name}
                        </span>
                        <span className="text-xs text-gray-500 dark:text-gray-400 flex items-center">
                          <Clock className="w-3 h-3 mr-1" />
                          {formatDate(selectedMessage.createdAt)}
                        </span>
                      </div>
                      <p className="text-gray-700 dark:text-gray-300 whitespace-pre-wrap">
                        {selectedMessage.content}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Replies */}
                {selectedMessage.replies && selectedMessage.replies.map((reply: any, index: number) => (
                  <div key={index} className="flex space-x-3">
                    <div className="w-8 h-8 bg-gradient-to-br from-green-400 to-blue-500 rounded-full flex items-center justify-center text-white text-sm font-bold flex-shrink-0">
                      {reply.senderId.name.charAt(0)}
                    </div>
                    <div className="flex-1">
                      <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4">
                        <div className="flex items-center justify-between mb-2">
                          <span className="font-medium text-gray-900 dark:text-white">
                            {reply.senderId.name}
                          </span>
                          <span className="text-xs text-gray-500 dark:text-gray-400 flex items-center">
                            <Clock className="w-3 h-3 mr-1" />
                            {formatDate(reply.createdAt)}
                          </span>
                        </div>
                        <p className="text-gray-700 dark:text-gray-300 whitespace-pre-wrap">
                          {reply.content}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Reply Form */}
              <form onSubmit={handleReply} className="border-t border-gray-200 dark:border-gray-700 pt-4">
                <div className="flex space-x-3">
                  <textarea
                    value={replyContent}
                    onChange={(e) => setReplyContent(e.target.value)}
                    placeholder="Type your reply..."
                    className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white resize-none"
                    rows={3}
                  />
                  <Button type="submit" disabled={!replyContent.trim()}>
                    <Send className="w-4 h-4" />
                  </Button>
                </div>
              </form>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center h-96 text-gray-500 dark:text-gray-400">
              <MessageCircle className="w-16 h-16 mb-4" />
              <p>Select a conversation to view messages</p>
            </div>
          )}
        </Card>
      </div>

      {/* New Message Modal */}
      {showNewMessage && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="min-h-screen flex items-center justify-center p-4">
            <Card className="max-w-2xl w-full p-6 my-8">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4">
                New Message
              </h2>
              <form onSubmit={handleSendMessage} className="space-y-4">
              {user?.role === 'parent' && (
                <>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Select Child
                    </label>
                    <select
                      value={newMessageForm.studentId}
                      onChange={(e) => {
                        setNewMessageForm({ ...newMessageForm, studentId: e.target.value });
                        if (e.target.value) {
                          loadTeachersForChild(e.target.value);
                        }
                      }}
                      className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                      required
                    >
                      <option value="">Select a child</option>
                      {children.map((child) => (
                        <option key={child._id} value={child._id}>
                          {child.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Select Teacher
                    </label>
                    <select
                      value={newMessageForm.receiverId}
                      onChange={(e) => setNewMessageForm({ ...newMessageForm, receiverId: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                      required
                      disabled={!newMessageForm.studentId}
                    >
                      <option value="">
                        {!newMessageForm.studentId 
                          ? 'Select a child first' 
                          : teachers.length === 0 
                            ? 'Loading teachers...' 
                            : 'Select a teacher'}
                      </option>
                      {teachers.map((teacher) => (
                        <option key={teacher._id} value={teacher._id}>
                          {teacher.name} {teacher.courses && teacher.courses.length > 0 ? `- ${teacher.courses.map((c: any) => c.title).join(', ')}` : ''}
                        </option>
                      ))}
                    </select>
                    {newMessageForm.studentId && teachers.length === 0 && (
                      <p className="mt-2 text-sm text-yellow-600 dark:text-yellow-400">
                        No teachers found. Make sure your child is enrolled in courses.
                      </p>
                    )}
                  </div>
                </>
              )}
              
              {user?.role === 'student' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Select Teacher
                  </label>
                  <select
                    value={newMessageForm.receiverId}
                    onChange={(e) => setNewMessageForm({ ...newMessageForm, receiverId: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                    required
                  >
                    <option value="">Select a teacher</option>
                    {teachers.map((teacher) => (
                      <option key={teacher._id} value={teacher._id}>
                        {teacher.name} {teacher.courses && teacher.courses.length > 0 ? `- ${teacher.courses.map((c: any) => c.title).join(', ')}` : ''}
                      </option>
                    ))}
                  </select>
                  {teachers.length === 0 && (
                    <p className="mt-2 text-sm text-yellow-600 dark:text-yellow-400">
                      No teachers found. Make sure you're enrolled in courses.
                    </p>
                  )}
                </div>
              )}
              
              {user?.role === 'teacher' && (
                <>
                  {newMessageForm.receiverId && (location.state as any)?.receiverName ? (
                    <div className="p-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
                      <p className="text-sm text-blue-800 dark:text-blue-200">
                        <strong>Sending to:</strong> {(location.state as any)?.receiverName || 'Student'}
                        {(location.state as any)?.courseTitle && (
                          <span className="block mt-1">
                            <strong>Course:</strong> {(location.state as any).courseTitle}
                          </span>
                        )}
                      </p>
                    </div>
                  ) : (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Select Student
                      </label>
                      <select
                        value={newMessageForm.receiverId}
                        onChange={(e) => setNewMessageForm({ ...newMessageForm, receiverId: e.target.value })}
                        className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                        required
                      >
                        <option value="">Select a student</option>
                        {students.map((student) => (
                          <option key={student._id} value={student._id}>
                            {student.name} {student.studentCode ? `(${student.studentCode})` : ''}
                          </option>
                        ))}
                      </select>
                      {students.length === 0 && (
                        <p className="mt-2 text-sm text-yellow-600 dark:text-yellow-400">
                          No students found. Students need to enroll in your courses first.
                        </p>
                      )}
                    </div>
                  )}
                </>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Subject
                </label>
                <input
                  type="text"
                  value={newMessageForm.subject}
                  onChange={(e) => setNewMessageForm({ ...newMessageForm, subject: e.target.value })}
                  placeholder="Message subject"
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Message
                </label>
                <textarea
                  value={newMessageForm.content}
                  onChange={(e) => setNewMessageForm({ ...newMessageForm, content: e.target.value })}
                  placeholder="Type your message..."
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white resize-none"
                  rows={6}
                  required
                />
              </div>

              <div className="flex space-x-3">
                <Button type="submit" className="flex-1">
                  Send Message
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setShowNewMessage(false);
                    setNewMessageForm({ receiverId: '', subject: '', content: '', studentId: '' });
                  }}
                >
                  Cancel
                </Button>
              </div>
            </form>
          </Card>
          </div>
        </div>
      )}
    </div>
  );
}
