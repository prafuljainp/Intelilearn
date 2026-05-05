import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Card from '../../components/UI/Card';
import Button from '../../components/UI/Button';
import * as API from '../../api/APICalls';
import { toast } from 'react-hot-toast';
import { UserPlus, Info } from 'lucide-react';

export default function LinkChild() {
  const navigate = useNavigate();
  const [studentCode, setStudentCode] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLinkChild = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!studentCode.trim()) {
      toast.error('Please enter a student code');
      return;
    }

    setLoading(true);
    try {
      const response = await API.linkChild(studentCode.trim());
      toast.success(`Successfully linked to ${response.child.name}!`);
      navigate('/dashboard');
    } catch (error: any) {
      toast.error(error?.response?.data?.error || 'Failed to link child');
    } finally {
      setLoading(false);
    }
  };

  const handleSkip = () => {
    navigate('/dashboard');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800 flex items-center justify-center p-6">
      <Card className="max-w-md w-full p-8">
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-blue-100 dark:bg-blue-900 rounded-full mb-4">
            <UserPlus className="w-8 h-8 text-blue-600 dark:text-blue-400" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
            Link Your Child
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            Enter your child's student code to monitor their progress
          </p>
        </div>

        <div className="mb-6 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
          <div className="flex items-start space-x-2">
            <Info className="w-5 h-5 text-blue-600 dark:text-blue-400 flex-shrink-0 mt-0.5" />
            <div className="text-sm text-blue-800 dark:text-blue-200">
              <p className="font-medium mb-1">How to find the student code:</p>
              <ul className="list-disc list-inside space-y-1 text-blue-700 dark:text-blue-300">
                <li>Ask your child to log in to their account</li>
                <li>Go to their Profile page</li>
                <li>The student code is displayed at the top</li>
              </ul>
            </div>
          </div>
        </div>

        <form onSubmit={handleLinkChild} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Student Code
            </label>
            <input
              type="text"
              value={studentCode}
              onChange={(e) => setStudentCode(e.target.value)}
              placeholder="Enter student code (e.g., STU12345)"
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
              disabled={loading}
            />
          </div>

          <div className="flex space-x-3">
            <Button
              type="submit"
              className="flex-1"
              disabled={loading}
            >
              {loading ? 'Linking...' : 'Link Child'}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={handleSkip}
              disabled={loading}
            >
              Skip for Now
            </Button>
          </div>
        </form>

        <p className="mt-4 text-xs text-center text-gray-500 dark:text-gray-400">
          You can link multiple children from your dashboard later
        </p>
      </Card>
    </div>
  );
}
