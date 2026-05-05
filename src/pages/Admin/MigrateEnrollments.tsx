import React, { useState } from 'react';
import Card from '../../components/UI/Card';
import Button from '../../components/UI/Button';
import * as API from '../../api/APICalls';
import { toast } from 'react-hot-toast';
import { Database, CheckCircle, AlertCircle } from 'lucide-react';

export default function MigrateEnrollments() {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);

  const handleMigrate = async () => {
    if (!confirm('This will fix all student enrollments. Continue?')) {
      return;
    }

    setLoading(true);
    setResult(null);

    try {
      const response = await API.migrateEnrollments();
      setResult(response);
      toast.success('Migration completed successfully!');
    } catch (error: any) {
      toast.error(error?.response?.data?.error || 'Migration failed');
      setResult({ error: error?.response?.data?.error || 'Migration failed' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6 max-w-2xl mx-auto">
      <Card className="p-6">
        <div className="flex items-center mb-6">
          <Database className="w-8 h-8 text-blue-500 mr-3" />
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
              Fix Student Enrollments
            </h1>
            <p className="text-gray-600 dark:text-gray-400">
              Run this once to fix existing student enrollments
            </p>
          </div>
        </div>

        <div className="mb-6 p-4 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg">
          <div className="flex items-start space-x-2">
            <AlertCircle className="w-5 h-5 text-yellow-600 dark:text-yellow-400 flex-shrink-0 mt-0.5" />
            <div className="text-sm text-yellow-800 dark:text-yellow-200">
              <p className="font-medium mb-1">What this does:</p>
              <ul className="list-disc list-inside space-y-1">
                <li>Scans all courses for enrolled students</li>
                <li>Updates student profiles with correct enrolledCourses data</li>
                <li>Fixes the bug where enrollments weren't saved properly</li>
                <li>Safe to run multiple times (skips already correct data)</li>
              </ul>
            </div>
          </div>
        </div>

        <Button
          onClick={handleMigrate}
          disabled={loading}
          className="w-full mb-4"
        >
          {loading ? 'Running Migration...' : 'Run Migration'}
        </Button>

        {result && (
          <div className={`p-4 rounded-lg ${
            result.error 
              ? 'bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800'
              : 'bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800'
          }`}>
            <div className="flex items-start space-x-2">
              {result.error ? (
                <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
              ) : (
                <CheckCircle className="w-5 h-5 text-green-600 dark:text-green-400 flex-shrink-0 mt-0.5" />
              )}
              <div className="flex-1">
                <p className={`font-medium ${
                  result.error 
                    ? 'text-red-800 dark:text-red-200'
                    : 'text-green-800 dark:text-green-200'
                }`}>
                  {result.error ? 'Migration Failed' : 'Migration Successful'}
                </p>
                {!result.error && (
                  <div className="mt-2 text-sm text-green-700 dark:text-green-300">
                    <p><strong>Fixed:</strong> {result.fixed} enrollments</p>
                    <p><strong>Skipped:</strong> {result.skipped} (already correct)</p>
                    <p className="mt-2">{result.details}</p>
                  </div>
                )}
                {result.error && (
                  <p className="mt-1 text-sm text-red-700 dark:text-red-300">
                    {result.error}
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        <div className="mt-6 p-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
          <p className="text-sm text-blue-800 dark:text-blue-200">
            <strong>After running:</strong> Students should refresh their dashboard to see updated enrollment data.
          </p>
        </div>
      </Card>
    </div>
  );
}
